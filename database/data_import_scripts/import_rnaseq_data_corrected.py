#!/usr/bin/env python3
"""
RNA-seq Data Import Script for CachexiaDB - CORRIGIDO
Imports RNA-seq expression and differential expression data into PostgreSQL
CORREÇÃO: Reconhece estudos corretamente (DE + RLOG do mesmo estudo)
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
        logging.FileHandler('import_rnaseq_corrected.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class RNAseqDataImporterCorrected:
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
        # CORREÇÃO: Extract study base name without DE/RLOG/SMF
        # Example: 01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv
        # Should become: 01_MUSCLE_200123310_Zimmers_2021_MusMusculus
        
        # Extract study base name (remove DE/RLOG/SMF)
        study_base = re.sub(r'_(DE|RLOG|SMF)_', '_', filename)
        study_base = study_base.replace('.tsv', '').replace('.txt', '')
        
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
            elif '_RLOG_' in filename:
                data_type = 'RLOG'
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
                'RNA-seq',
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
    
    def insert_genes(self, gene_data: pd.DataFrame) -> Dict[str, int]:
        """Insert genes and return mapping of gene_symbol to gene_id"""
        gene_mapping = {}
        
        try:
            # Extract unique genes
            if 'gene' in gene_data.columns:
                gene_column = 'gene'
            elif 'Gene.symbol' in gene_data.columns:
                gene_column = 'Gene.symbol'
            else:
                raise ValueError("No gene column found in data")
            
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
    
    def insert_samples(self, sample_columns: List[str], study_id: int) -> Dict[str, int]:
        """Insert samples and return mapping of sample_name to sample_id"""
        sample_mapping = {}
        
        try:
            for sample_name in sample_columns:
                if sample_name in ['gene', 'name', 'Gene.symbol', 'ID_001']:
                    continue
                
                # Parse sample information from column name
                # Example: Control_Sham_muscle_1
                parts = sample_name.split('_')
                condition = parts[0] if len(parts) > 0 else 'unknown'
                tissue = parts[2] if len(parts) > 2 else 'unknown'
                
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
                    """, (study_id, sample_name, condition, tissue))
                    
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
        """Import RNA-seq expression data - CORRIGIDO"""
        try:
            logger.info(f"Importing {data_type} expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} rows and {len(data.columns)} columns")
            
            # Insert genes
            gene_mapping = self.insert_genes(data)
            
            # Get sample columns (exclude gene columns)
            gene_columns = ['gene', 'name', 'Gene.symbol', 'ID_001']
            sample_columns = [col for col in data.columns if col not in gene_columns]
            
            # Insert samples
            sample_mapping = self.insert_samples(sample_columns, study_id)
            
            # Prepare expression data for bulk insert
            expression_data = []
            gene_column = 'gene' if 'gene' in data.columns else 'Gene.symbol'
            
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
                        normalized_count = float(expression_value)
                        
                        # Insert into unified expression_data table
                        expression_data.append((
                            study_id, sample_id, gene_id, data_type,
                            normalized_count, None, None, None,  # normalized_count, raw_count, tpm, fpkm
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
            logger.info(f"Importing differential expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} differential expression records")
            
            # Insert genes
            gene_mapping = self.insert_genes(data)
            
            # Prepare DE data for bulk insert
            de_data = []
            gene_column = 'gene' if 'gene' in data.columns else 'Gene.symbol'
            
            # Determine comparison name from filename
            study_info = self.parse_study_info(os.path.basename(file_path))
            comparison = f"{study_info['tissue']}_Cachexia_vs_Control"
            
            for _, row in data.iterrows():
                gene_symbol = row[gene_column]
                if pd.isna(gene_symbol) or gene_symbol == 'NA':
                    continue
                
                gene_id = gene_mapping.get(gene_symbol)
                if not gene_id:
                    continue
                
                # Extract DE values
                log2fc = row.get('log2FoldChange', row.get('logFC_GSE18832'))
                pvalue = row.get('pvalue', row.get('P.Value_GSE18832'))
                padj = row.get('padj', row.get('adj.P.Val_GSE18832'))
                base_mean = row.get('baseMean', None)
                lfc_se = row.get('lfcSE', None)
                stat = row.get('stat', None)
                
                # Convert to appropriate types
                try:
                    log2fc = float(log2fc) if not pd.isna(log2fc) else None
                    pvalue = float(pvalue) if not pd.isna(pvalue) else None
                    padj = float(padj) if not pd.isna(padj) else None
                    base_mean = float(base_mean) if not pd.isna(base_mean) else None
                    lfc_se = float(lfc_se) if not pd.isna(lfc_se) else None
                    stat = float(stat) if not pd.isna(stat) else None
                    
                    # Determine significance
                    significance = (padj is not None and padj < 0.05 and 
                                  log2fc is not None and abs(log2fc) > 1)
                    
                    # Insert into unified expression_data table
                    de_data.append((
                        study_id, None, gene_id, 'DE',  # study_id, sample_id, gene_id, data_type
                        None, None, None, None,  # normalized_count, raw_count, tpm, fpkm
                        log2fc, pvalue, padj, base_mean, lfc_se, stat, significance,  # DE fields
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
                        base_mean = EXCLUDED.base_mean,
                        lfc_se = EXCLUDED.lfc_se,
                        statistic = EXCLUDED.statistic,
                        significance = EXCLUDED.significance,
                        comparison = EXCLUDED.comparison
                    """,
                    de_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(de_data)} differential expression records")
            else:
                logger.warning("No differential expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import differential expression data: {e}")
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
                    
                    if data_type == 'RLOG':
                        self.import_expression_data(file_path, study_id, 'RLOG')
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
        
        # Find all RNA-seq data files
        rnaseq_files = list(Path(data_dir).glob('*.tsv')) + list(Path(data_dir).glob('*.txt'))
        
        for file_path in rnaseq_files:
            study_info = self.parse_study_info(file_path.name)
            study_base = study_info['study_base']
            
            if study_base not in study_groups:
                study_groups[study_base] = []
            
            study_groups[study_base].append(str(file_path))
        
        logger.info(f"Grouped {len(rnaseq_files)} files into {len(study_groups)} studies")
        return study_groups
    
    def import_all_data(self, data_dir: str):
        """Import all RNA-seq data grouped by study - CORRIGIDO"""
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
            
            logger.info("RNA-seq data import completed")
            
        except Exception as e:
            logger.error(f"Import failed: {e}")
            raise

def main():
    parser = argparse.ArgumentParser(description='Import RNA-seq data into CachexiaDB - CORRIGIDO')
    parser.add_argument('--host', default='localhost', help='Database host')
    parser.add_argument('--port', default='5432', help='Database port')
    parser.add_argument('--database', default='cachexiadb', help='Database name')
    parser.add_argument('--user', default='cachexia_user', help='Database user')
    parser.add_argument('--password', help='Database password')
    parser.add_argument('--data-dir', required=True, help='Directory containing RNA-seq data files')
    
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
    importer = RNAseqDataImporterCorrected(db_config)
    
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
