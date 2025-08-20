#!/usr/bin/env python3
"""
Microarray Data Import Script for CachexiaDB - CORRIGIDO
Imports microarray expression and differential expression data into PostgreSQL
CORREÇÃO: Reconhece estudos corretamente (DE + SMF do mesmo estudo)
"""

import os
import sys
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
import argparse
import logging
from pathlib import Path
import re
from typing import Dict, List, Tuple, Optional

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('import_microarray_corrected.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class MicroarrayDataImporterCorrected:
    def __init__(self, db_config: Dict[str, str]):
        """Initialize the importer with database configuration"""
        self.db_config = db_config
        self.conn = None
        self.cursor = None
        
    def connect_db(self):
        """Connect to PostgreSQL database"""
        try:
            self.conn = psycopg2.connect(**self.db_config)
            self.cursor = self.conn.cursor()
            logger.info("Successfully connected to PostgreSQL database")
        except Exception as e:
            logger.error(f"Failed to connect to database: {e}")
            raise
    
    def disconnect_db(self):
        """Disconnect from database"""
        if self.cursor:
            self.cursor.close()
        if self.conn:
            self.conn.close()
        logger.info("Disconnected from database")
    
    def parse_study_info(self, filename: str) -> Dict[str, str]:
        """Parse study information from filename - CORRIGIDO"""
        # CORREÇÃO: Extract study base name without DE/SMF
        # Example: 001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens.txt
        # Should become: 001_MUSCLE_18832_Stephens_2010_HomoSapiens
        
        # Extract study base name (remove DE/SMF)
        study_base = re.sub(r'_(DE|SMF)_', '_', filename)
        study_base = study_base.replace('.txt', '')
        
        # Extract individual components
        pattern = r'(\d+)_(\w+)_(\d+)_(\w+)_(\d+)_(\w+)'
        match = re.match(pattern, study_base)
        
        if match:
            study_code, tissue, accession, author, year, organism = match.groups()
            
            # Map organism names
            organism_map = {
                'HomoSapiens': 'Homo sapiens',
                'MusMusculus': 'Mus musculus'
            }
            
            # Determine data type
            data_type = None
            if '_DE_' in filename:
                data_type = 'DE'
            elif '_SMF_' in filename:
                data_type = 'SMF'
            
            return {
                'study_code': study_code,
                'study_base': study_base,
                'data_type': data_type,
                'tissue': tissue,
                'accession': accession,
                'author': author,
                'year': year,
                'organism': organism_map.get(organism, organism),
                'study_name': study_base,
                'filename': filename
            }
        else:
            # Fallback for different naming patterns
            return {
                'study_base': study_base,
                'data_type': 'unknown',
                'tissue': 'unknown',
                'organism': 'unknown',
                'study_name': study_base
            }
    
    def get_or_create_study(self, study_info: Dict[str, str]) -> int:
        """Get existing study or create new one - CORRIGIDO"""
        try:
            # Check if study already exists
            self.cursor.execute(
                "SELECT study_id FROM cachexia.studies WHERE study_name = %s",
                (study_info['study_name'],)
            )
            existing = self.cursor.fetchone()
            
            if existing:
                logger.info(f"Study {study_info['study_name']} already exists")
                return existing[0]
            
            # Insert new study
            self.cursor.execute("""
                INSERT INTO cachexia.studies 
                (study_name, study_code, source_name, technology, organism, tissue, year)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING study_id
            """, (
                study_info['study_name'],
                study_info.get('study_code', 'unknown'),
                f"{study_info.get('author', 'Unknown')} {study_info.get('year', 'Unknown')}",
                'Microarray',
                study_info['organism'],
                study_info['tissue'],
                int(study_info['year']) if study_info['year'].isdigit() else None
            ))
            
            study_id = self.cursor.fetchone()[0]
            self.conn.commit()
            logger.info(f"Created study {study_info['study_name']} with ID {study_id}")
            return study_id
            
        except Exception as e:
            logger.error(f"Failed to get/create study: {e}")
            self.conn.rollback()
            raise
    
    def parse_smf_metadata(self, file_path: str) -> Tuple[Dict[str, Dict], int]:
        """Parse SMF file metadata and return sample info and data start line"""
        sample_info = {}
        data_start_line = 0
        
        try:
            with open(file_path, 'r') as f:
                lines = f.readlines()
                
            for i, line in enumerate(lines):
                line = line.strip()
                if line.startswith('!'):
                    if line.startswith('!Sample_title'):
                        # Parse sample titles
                        parts = line.split('\t')
                        for j, title in enumerate(parts[1:], 1):
                            if j not in sample_info:
                                sample_info[j] = {}
                            sample_info[j]['title'] = title.replace('"', '').strip()
                    elif line.startswith('!Sample_geo_accession'):
                        # Parse GEO accessions
                        parts = line.split('\t')
                        for j, acc in enumerate(parts[1:], 1):
                            if j not in sample_info:
                                sample_info[j] = {}
                            sample_info[j]['accession'] = acc.replace('"', '').strip()
                    elif line.startswith('!Sample_source_name_ch1'):
                        # Parse source names
                        parts = line.split('\t')
                        for j, source in enumerate(parts[1:], 1):
                            if j not in sample_info:
                                sample_info[j] = {}
                            sample_info[j]['source'] = source.replace('"', '').strip()
                    elif line.startswith('!series_matrix_table_begin'):
                        # Found the start of data section
                        data_start_line = i + 1  # Start reading from next line
                        break
                else:
                    # If we find a line that doesn't start with !, it might be data
                    # But we should continue until we find !series_matrix_table_begin
                    continue
            
            logger.info(f"Parsed metadata for {len(sample_info)} samples")
            logger.info(f"Data starts at line {data_start_line}")
            return sample_info, data_start_line
            
        except Exception as e:
            logger.error(f"Failed to parse SMF metadata: {e}")
            raise
    
    def insert_genes(self, gene_data: pd.DataFrame) -> Dict[str, int]:
        """Insert genes and return mapping of gene_symbol to gene_id"""
        gene_mapping = {}
        
        try:
            # Extract unique genes - try different possible gene column names
            possible_gene_columns = ['ID_REF', 'Gene.symbol', 'ID_001', 'gene', 'name']
            gene_column = None
            
            for col in possible_gene_columns:
                if col in gene_data.columns:
                    gene_column = col
                    break
            
            if not gene_column:
                logger.error(f"No gene column found in data. Available columns: {list(gene_data.columns)}")
                raise ValueError("No gene column found in data")
            
            logger.info(f"Using gene column: {gene_column}")
            
            unique_genes = gene_data[gene_column].dropna().unique()
            
            for gene_symbol in unique_genes:
                if pd.isna(gene_symbol) or gene_symbol == 'NA':
                    continue
                
                # Check if gene already exists
                self.cursor.execute(
                    "SELECT gene_id FROM cachexia.genes WHERE gene_symbol = %s",
                    (gene_symbol,)
                )
                existing = self.cursor.fetchone()
                
                if existing:
                    gene_mapping[gene_symbol] = existing[0]
                else:
                    # Insert new gene
                    self.cursor.execute("""
                        INSERT INTO cachexia.genes (gene_symbol, ensembl_id)
                        VALUES (%s, %s)
                        RETURNING gene_id
                    """, (gene_symbol, gene_symbol if gene_symbol.startswith('ENS') else None))
                    
                    gene_id = self.cursor.fetchone()[0]
                    gene_mapping[gene_symbol] = gene_id
            
            self.conn.commit()
            logger.info(f"Processed {len(gene_mapping)} genes")
            return gene_mapping
            
        except Exception as e:
            logger.error(f"Failed to insert genes: {e}")
            self.conn.rollback()
            raise
    
    def insert_samples(self, sample_columns: List[str], study_id: int, sample_info: Dict = None) -> Dict[str, int]:
        """Insert samples and return mapping of sample_name to sample_id"""
        sample_mapping = {}
        
        try:
            for i, sample_name in enumerate(sample_columns, 1):
                if sample_name in ['Gene.symbol', 'ID_001', 'gene', 'name']:
                    continue
                
                # Get sample info from metadata if available
                sample_metadata = sample_info.get(i, {}) if sample_info else {}
                
                # Parse sample information
                condition = sample_metadata.get('source', 'unknown')
                if condition == 'unknown':
                    # Try to parse from sample name
                    parts = sample_name.split('_')
                    condition = parts[0] if len(parts) > 0 else 'unknown'
                
                # Check if sample already exists
                self.cursor.execute("""
                    SELECT sample_id FROM cachexia.samples 
                    WHERE study_id = %s AND sample_name = %s
                """, (study_id, sample_name))
                existing = self.cursor.fetchone()
                
                if existing:
                    sample_mapping[sample_name] = existing[0]
                else:
                    # Insert new sample
                    self.cursor.execute("""
                        INSERT INTO cachexia.samples 
                        (study_id, sample_name, condition, tissue)
                        VALUES (%s, %s, %s, %s)
                        RETURNING sample_id
                    """, (study_id, sample_name, condition, 'muscle'))
                    
                    sample_id = self.cursor.fetchone()[0]
                    sample_mapping[sample_name] = sample_id
            
            self.conn.commit()
            logger.info(f"Processed {len(sample_mapping)} samples")
            return sample_mapping
            
        except Exception as e:
            logger.error(f"Failed to insert samples: {e}")
            self.conn.rollback()
            raise
    
    def import_expression_data(self, file_path: str, study_id: int, data_type: str):
        """Import microarray expression data - CORRIGIDO"""
        try:
            logger.info(f"Importing {data_type} expression data from {file_path}")
            
            # Parse metadata if it's an SMF file
            sample_info = None
            data_start_line = 0
            
            if 'SMF' in os.path.basename(file_path):
                sample_info, data_start_line = self.parse_smf_metadata(file_path)
                # Read data starting from the data line (including header)
                data = pd.read_csv(file_path, sep='\t', skiprows=data_start_line, header=0)
            else:
                data = pd.read_csv(file_path, sep='\t')
            
            logger.info(f"Loaded {len(data)} rows and {len(data.columns)} columns")
            logger.info(f"Available columns: {list(data.columns)}")
            logger.info(f"First few rows: {data.head(3).to_dict()}")
            
            # Insert genes
            gene_mapping = self.insert_genes(data)
            
            # Get sample columns (exclude gene columns)
            gene_columns = ['Gene.symbol', 'ID_001', 'gene', 'name', 'ID_REF']
            sample_columns = [col for col in data.columns if col not in gene_columns]
            
            # Insert samples
            sample_mapping = self.insert_samples(sample_columns, study_id, sample_info)
            
            # Prepare expression data for bulk insert
            expression_data = []
            # Try different possible gene column names for microarray data
            possible_gene_columns = ['ID_REF', 'Gene.symbol', 'ID_001', 'gene', 'name']
            gene_column = None
            
            for col in possible_gene_columns:
                if col in data.columns:
                    gene_column = col
                    break
            
            if not gene_column:
                logger.error(f"No gene column found in data. Available columns: {list(data.columns)}")
                raise ValueError("No gene column found in data")
            
            for _, row in data.iterrows():
                gene_symbol = row[gene_column]
                if pd.isna(gene_symbol) or gene_symbol == 'NA':
                    continue
                
                gene_id = gene_mapping.get(gene_symbol)
                if not gene_id:
                    continue
                
                for sample_name in sample_columns:
                    sample_id = sample_mapping.get(sample_name)
                    if not sample_id:
                        continue
                    
                    expression_value = row[sample_name]
                    if pd.isna(expression_value) or expression_value == 'NA':
                        continue
                    
                    try:
                        intensity = float(expression_value)
                        
                        # Insert into unified expression_data table
                        expression_data.append((
                            study_id, sample_id, gene_id, data_type,
                            intensity, None, None, None,  # normalized_count, raw_count, tpm, fpkm
                            None, None, None, None, None, None, False,  # DE fields
                            None  # comparison
                        ))
                        
                    except (ValueError, TypeError):
                        continue
            
            # Bulk insert expression data
            if expression_data:
                execute_values(
                    self.cursor,
                    """
                    INSERT INTO cachexia.expression_data 
                    (study_id, sample_id, gene_id, data_type, normalized_count,
                     raw_count, tpm, fpkm, log2_fold_change, p_value, adjusted_p_value,
                     base_mean, lfc_se, statistic, significance, comparison)
                    VALUES %s
                    ON CONFLICT (study_id, sample_id, gene_id, data_type) 
                    DO UPDATE SET normalized_count = EXCLUDED.normalized_count
                    """,
                    expression_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(expression_data)} {data_type} expression records")
            else:
                logger.warning(f"No {data_type} expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import {data_type} expression data: {e}")
            self.conn.rollback()
            raise
    
    def import_differential_expression(self, file_path: str, study_id: int):
        """Import differential expression data - CORRIGIDO"""
        try:
            logger.info(f"Importing microarray differential expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} differential expression records")
            
            # Insert genes
            gene_mapping = self.insert_genes(data)
            
            # Prepare DE data for bulk insert
            de_data = []
            gene_column = 'Gene.symbol' if 'Gene.symbol' in data.columns else 'gene'
            
            # Determine comparison name from filename
            study_info = self.parse_study_info(os.path.basename(file_path))
            comparison = f"{study_info['tissue']}_Cachexia_vs_Control"
            
            # Auto-detect column names for different microarray studies
            logfc_columns = [col for col in data.columns if 'logFC' in col]
            pvalue_columns = [col for col in data.columns if 'P.Value' in col]
            padj_columns = [col for col in data.columns if 'adj.P.Val' in col]
            base_mean_columns = [col for col in data.columns if 'AveExpr' in col or 'baseMean' in col or 'base_mean' in col]
            
            if not logfc_columns or not pvalue_columns or not padj_columns:
                logger.error(f"Missing required columns in {file_path}")
                logger.error(f"Available columns: {list(data.columns)}")
                raise ValueError("Missing required DE columns")
            
            # Use the first matching column for each type
            logfc_col = logfc_columns[0]
            pvalue_col = pvalue_columns[0]
            padj_col = padj_columns[0]
            base_mean_col = base_mean_columns[0] if base_mean_columns else None
            
            logger.info(f"Using columns: {logfc_col}, {pvalue_col}, {padj_col}, base_mean: {base_mean_col}")
            
            for _, row in data.iterrows():
                gene_symbol = row[gene_column]
                if pd.isna(gene_symbol) or gene_symbol == 'NA':
                    continue
                
                gene_id = gene_mapping.get(gene_symbol)
                if not gene_id:
                    continue
                
                # Extract DE values using detected column names
                log2fc = row.get(logfc_col, None)
                pvalue = row.get(pvalue_col, None)
                padj = row.get(padj_col, None)
                base_mean = row.get(base_mean_col, None) if base_mean_col else None
                
                # Convert to appropriate types
                try:
                    log2fc = float(log2fc) if not pd.isna(log2fc) else None
                    pvalue = float(pvalue) if not pd.isna(pvalue) else None
                    padj = float(padj) if not pd.isna(padj) else None
                    base_mean = float(base_mean) if not pd.isna(base_mean) else None
                    
                    # Determine significance
                    significance = (padj is not None and padj < 0.05 and 
                                  log2fc is not None and abs(log2fc) > 1)
                    
                    # Insert into unified expression_data table
                    de_data.append((
                        study_id, None, gene_id, 'DE',  # study_id, sample_id, gene_id, data_type
                        None, None, None, None,  # normalized_count, raw_count, tpm, fpkm
                        log2fc, pvalue, padj, base_mean, None, None, significance,  # DE fields + base_mean
                        comparison  # comparison
                    ))
                    
                except (ValueError, TypeError):
                    continue
            
            # Bulk insert DE data
            if de_data:
                execute_values(
                    self.cursor,
                    """
                    INSERT INTO cachexia.expression_data 
                    (study_id, sample_id, gene_id, data_type, normalized_count,
                     raw_count, tpm, fpkm, log2_fold_change, p_value, adjusted_p_value,
                     base_mean, lfc_se, statistic, significance, comparison)
                    VALUES %s
                    ON CONFLICT (study_id, sample_id, gene_id, data_type) 
                    DO UPDATE SET 
                        log2_fold_change = EXCLUDED.log2_fold_change,
                        p_value = EXCLUDED.p_value,
                        adjusted_p_value = EXCLUDED.adjusted_p_value,
                        significance = EXCLUDED.significance,
                        comparison = EXCLUDED.comparison
                    """,
                    de_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(de_data)} microarray differential expression records")
            else:
                logger.warning(f"No microarray differential expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import microarray differential expression data: {e}")
            self.conn.rollback()
            raise
    
    def import_study_files(self, study_files: List[str]):
        """Import all files for a study - CORRIGIDO"""
        try:
            if not study_files:
                return
            
            # Parse study info from first file
            study_info = self.parse_study_info(os.path.basename(study_files[0]))
            study_id = self.get_or_create_study(study_info)
            
            logger.info(f"Processing study: {study_info['study_name']}")
            
            # Import each file for this study
            for file_path in study_files:
                try:
                    file_info = self.parse_study_info(os.path.basename(file_path))
                    data_type = file_info['data_type']
                    
                    if data_type == 'SMF':
                        self.import_expression_data(file_path, study_id, 'SMF')
                    elif data_type == 'DE':
                        self.import_differential_expression(file_path, study_id)
                    else:
                        logger.warning(f"Unknown data type: {data_type}")
                        
                except Exception as e:
                    logger.error(f"Failed to process {file_path}: {e}")
                    continue
            
            logger.info(f"Completed import for study: {study_info['study_name']}")
            
        except Exception as e:
            logger.error(f"Failed to import study files: {e}")
            raise
    
    def group_files_by_study(self, data_dir: str) -> Dict[str, List[str]]:
        """Group files by study - CORRIGIDO"""
        study_groups = {}
        
        # Find all microarray data files
        microarray_files = list(Path(data_dir).glob('*.txt'))
        
        for file_path in microarray_files:
            study_info = self.parse_study_info(file_path.name)
            study_base = study_info['study_base']
            
            if study_base not in study_groups:
                study_groups[study_base] = []
            
            study_groups[study_base].append(str(file_path))
        
        logger.info(f"Grouped {len(microarray_files)} files into {len(study_groups)} studies")
        return study_groups
    
    def import_all_data(self, data_dir: str):
        """Import all microarray data grouped by study - CORRIGIDO"""
        try:
            # Group files by study
            study_groups = self.group_files_by_study(data_dir)
            
            # Import each study
            for study_name, study_files in study_groups.items():
                try:
                    logger.info(f"Processing study: {study_name}")
                    self.import_study_files(study_files)
                except Exception as e:
                    logger.error(f"Failed to import study {study_name}: {e}")
                    continue
            
            logger.info("Microarray data import completed")
            
        except Exception as e:
            logger.error(f"Import failed: {e}")
            raise

def main():
    parser = argparse.ArgumentParser(description='Import microarray data into CachexiaDB - CORRIGIDO')
    parser.add_argument('--host', default='localhost', help='Database host')
    parser.add_argument('--port', default='5432', help='Database port')
    parser.add_argument('--database', default='cachexiadb', help='Database name')
    parser.add_argument('--user', default='cachexia_user', help='Database user')
    parser.add_argument('--password', help='Database password')
    parser.add_argument('--data-dir', required=True, help='Directory containing microarray data files')
    
    args = parser.parse_args()
    
    # Database configuration
    db_config = {
        'host': args.host,
        'port': args.port,
        'database': args.database,
        'user': args.user,
        'password': args.password
    }
    
    # Initialize importer
    importer = MicroarrayDataImporterCorrected(db_config)
    
    try:
        # Connect to database
        importer.connect_db()
        
        # Import all data grouped by study
        importer.import_all_data(args.data_dir)
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        sys.exit(1)
    finally:
        importer.disconnect_db()

if __name__ == '__main__':
    main()
