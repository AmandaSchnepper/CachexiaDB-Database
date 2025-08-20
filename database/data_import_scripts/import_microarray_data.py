#!/usr/bin/env python3
"""
Microarray Data Import Script for CachexiaDB
Imports microarray expression and differential expression data into PostgreSQL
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
        logging.FileHandler('import_microarray.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class MicroarrayDataImporter:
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
    
    def parse_dataset_info(self, filename: str) -> Dict[str, str]:
        """Parse dataset information from filename"""
        # Example: 001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens.txt
        pattern = r'(\d+)_(DE|SMF)_(\w+)_(\d+)_(\w+)_(\d+)_(\w+)'
        match = re.match(pattern, filename)
        
        if match:
            dataset_num, data_type, tissue, accession, author, year, organism = match.groups()
            
            # Map organism names
            organism_map = {
                'HomoSapiens': 'Homo sapiens',
                'MusMusculus': 'Mus musculus'
            }
            
            return {
                'dataset_num': dataset_num,
                'data_type': data_type,
                'tissue': tissue,
                'accession': accession,
                'author': author,
                'year': year,
                'organism': organism_map.get(organism, organism),
                'dataset_name': f"{dataset_num}_{data_type}_{tissue}_{accession}_{author}_{year}_{organism}"
            }
        else:
            # Fallback for different naming patterns
            return {
                'dataset_name': filename.replace('.txt', ''),
                'data_type': 'unknown',
                'tissue': 'unknown',
                'organism': 'unknown'
            }
    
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
                else:
                    # Found data start
                    data_start_line = i
                    break
            
            logger.info(f"Parsed metadata for {len(sample_info)} samples")
            return sample_info, data_start_line
            
        except Exception as e:
            logger.error(f"Failed to parse SMF metadata: {e}")
            raise
    
    def insert_dataset(self, dataset_info: Dict[str, str], file_path: str) -> int:
        """Insert dataset metadata and return dataset_id"""
        try:
            # Check if dataset already exists
            self.cursor.execute(
                "SELECT dataset_id FROM cachexia.datasets WHERE dataset_name = %s",
                (dataset_info['dataset_name'],)
            )
            existing = self.cursor.fetchone()
            
            if existing:
                logger.info(f"Dataset {dataset_info['dataset_name']} already exists")
                return existing[0]
            
            # Insert new dataset
            self.cursor.execute("""
                INSERT INTO cachexia.datasets 
                (dataset_name, source_name, technology, organism, tissue, year, file_path)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING dataset_id
            """, (
                dataset_info['dataset_name'],
                f"{dataset_info['author']} {dataset_info['year']}",
                'Microarray',
                dataset_info['organism'],
                dataset_info['tissue'],
                int(dataset_info['year']) if dataset_info['year'].isdigit() else None,
                file_path
            ))
            
            dataset_id = self.cursor.fetchone()[0]
            self.conn.commit()
            logger.info(f"Inserted dataset {dataset_info['dataset_name']} with ID {dataset_id}")
            return dataset_id
            
        except Exception as e:
            logger.error(f"Failed to insert dataset: {e}")
            self.conn.rollback()
            raise
    
    def insert_genes(self, gene_data: pd.DataFrame, dataset_id: int) -> Dict[str, int]:
        """Insert genes and return mapping of gene_symbol to gene_id"""
        gene_mapping = {}
        
        try:
            # Extract unique genes
            if 'Gene.symbol' in gene_data.columns:
                gene_column = 'Gene.symbol'
            elif 'gene' in gene_data.columns:
                gene_column = 'gene'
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
    
    def insert_samples(self, sample_columns: List[str], dataset_id: int, sample_info: Dict = None) -> Dict[str, int]:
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
                    WHERE dataset_id = %s AND sample_name = %s
                """, (dataset_id, sample_name))
                existing = self.cursor.fetchone()
                
                if existing:
                    sample_mapping[sample_name] = existing[0]
                else:
                    # Insert new sample
                    self.cursor.execute("""
                        INSERT INTO cachexia.samples 
                        (dataset_id, sample_name, condition, tissue)
                        VALUES (%s, %s, %s, %s)
                        RETURNING sample_id
                    """, (dataset_id, sample_name, condition, 'muscle'))
                    
                    sample_id = self.cursor.fetchone()[0]
                    sample_mapping[sample_name] = sample_id
            
            self.conn.commit()
            logger.info(f"Processed {len(sample_mapping)} samples")
            return sample_mapping
            
        except Exception as e:
            logger.error(f"Failed to insert samples: {e}")
            self.conn.rollback()
            raise
    
    def import_expression_data(self, file_path: str, dataset_id: int):
        """Import microarray expression data"""
        try:
            logger.info(f"Importing microarray expression data from {file_path}")
            
            # Parse metadata if it's an SMF file
            sample_info = None
            data_start_line = 0
            
            if 'SMF' in os.path.basename(file_path):
                sample_info, data_start_line = self.parse_smf_metadata(file_path)
                # Read data starting from the data line
                data = pd.read_csv(file_path, sep='\t', skiprows=data_start_line)
            else:
                data = pd.read_csv(file_path, sep='\t')
            
            logger.info(f"Loaded {len(data)} rows and {len(data.columns)} columns")
            
            # Insert genes
            gene_mapping = self.insert_genes(data, dataset_id)
            
            # Get sample columns (exclude gene columns)
            gene_columns = ['Gene.symbol', 'ID_001', 'gene', 'name']
            sample_columns = [col for col in data.columns if col not in gene_columns]
            
            # Insert samples
            sample_mapping = self.insert_samples(sample_columns, dataset_id, sample_info)
            
            # Prepare expression data for bulk insert
            expression_data = []
            gene_column = 'Gene.symbol' if 'Gene.symbol' in data.columns else 'gene'
            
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
                        expression_data.append((
                            dataset_id, sample_id, gene_id, intensity, intensity
                        ))
                    except (ValueError, TypeError):
                        continue
            
            # Bulk insert expression data
            if expression_data:
                execute_values(
                    self.cursor,
                    """
                    INSERT INTO cachexia.microarray_expression 
                    (dataset_id, sample_id, gene_id, intensity, normalized_intensity)
                    VALUES %s
                    ON CONFLICT (dataset_id, sample_id, gene_id) 
                    DO UPDATE SET 
                        intensity = EXCLUDED.intensity,
                        normalized_intensity = EXCLUDED.normalized_intensity
                    """,
                    expression_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(expression_data)} microarray expression records")
            else:
                logger.warning("No expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import expression data: {e}")
            self.conn.rollback()
            raise
    
    def import_differential_expression(self, file_path: str, dataset_id: int):
        """Import differential expression data"""
        try:
            logger.info(f"Importing microarray differential expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} differential expression records")
            
            # Insert genes
            gene_mapping = self.insert_genes(data, dataset_id)
            
            # Prepare DE data for bulk insert
            de_data = []
            gene_column = 'Gene.symbol' if 'Gene.symbol' in data.columns else 'gene'
            
            # Determine comparison name from filename
            dataset_info = self.parse_dataset_info(os.path.basename(file_path))
            comparison = f"{dataset_info['tissue']}_Cachexia_vs_Control"
            
            for _, row in data.iterrows():
                gene_symbol = row[gene_column]
                if pd.isna(gene_symbol) or gene_symbol == 'NA':
                    continue
                
                gene_id = gene_mapping.get(gene_symbol)
                if not gene_id:
                    continue
                
                # Extract DE values
                log2fc = row.get('logFC_GSE18832', None)
                pvalue = row.get('P.Value_GSE18832', None)
                padj = row.get('adj.P.Val_GSE18832', None)
                
                # Convert to appropriate types
                try:
                    log2fc = float(log2fc) if not pd.isna(log2fc) else None
                    pvalue = float(pvalue) if not pd.isna(pvalue) else None
                    padj = float(padj) if not pd.isna(padj) else None
                    
                    # Determine significance
                    significance = (padj is not None and padj < 0.05 and 
                                  log2fc is not None and abs(log2fc) > 1)
                    
                    de_data.append((
                        dataset_id, gene_id, comparison, log2fc, pvalue, padj,
                        None, None, None, significance
                    ))
                    
                except (ValueError, TypeError):
                    continue
            
            # Bulk insert DE data
            if de_data:
                execute_values(
                    self.cursor,
                    """
                    INSERT INTO cachexia.differential_expression 
                    (dataset_id, gene_id, comparison, log2_fold_change, p_value, 
                     adjusted_p_value, base_mean, lfc_se, statistic, significance)
                    VALUES %s
                    ON CONFLICT (dataset_id, gene_id, comparison) 
                    DO UPDATE SET 
                        log2_fold_change = EXCLUDED.log2_fold_change,
                        p_value = EXCLUDED.p_value,
                        adjusted_p_value = EXCLUDED.adjusted_p_value,
                        significance = EXCLUDED.significance
                    """,
                    de_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(de_data)} microarray differential expression records")
            else:
                logger.warning("No differential expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import differential expression data: {e}")
            self.conn.rollback()
            raise
    
    def import_dataset(self, file_path: str):
        """Import a complete dataset (both expression and DE data)"""
        try:
            dataset_info = self.parse_dataset_info(os.path.basename(file_path))
            dataset_id = self.insert_dataset(dataset_info, file_path)
            
            if dataset_info['data_type'] == 'SMF':
                self.import_expression_data(file_path, dataset_id)
            elif dataset_info['data_type'] == 'DE':
                self.import_differential_expression(file_path, dataset_id)
            else:
                logger.warning(f"Unknown data type: {dataset_info['data_type']}")
                
        except Exception as e:
            logger.error(f"Failed to import dataset {file_path}: {e}")
            raise

def main():
    parser = argparse.ArgumentParser(description='Import microarray data into CachexiaDB')
    parser.add_argument('--host', default='localhost', help='Database host')
    parser.add_argument('--port', default='5432', help='Database port')
    parser.add_argument('--database', default='cachexiadb', help='Database name')
    parser.add_argument('--user', default='postgres', help='Database user')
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
    importer = MicroarrayDataImporter(db_config)
    
    try:
        # Connect to database
        importer.connect_db()
        
        # Find all microarray data files
        data_dir = Path(args.data_dir)
        microarray_files = list(data_dir.glob('*.txt'))
        
        logger.info(f"Found {len(microarray_files)} microarray data files")
        
        # Import each file
        for file_path in microarray_files:
            try:
                logger.info(f"Processing {file_path}")
                importer.import_dataset(str(file_path))
            except Exception as e:
                logger.error(f"Failed to process {file_path}: {e}")
                continue
        
        logger.info("Microarray data import completed")
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        sys.exit(1)
    finally:
        importer.disconnect_db()

if __name__ == '__main__':
    main()
