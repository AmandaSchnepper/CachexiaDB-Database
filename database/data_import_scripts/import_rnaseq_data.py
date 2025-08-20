#!/usr/bin/env python3
"""
RNA-seq Data Import Script for CachexiaDB
Imports RNA-seq expression and differential expression data into PostgreSQL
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
        logging.FileHandler('import_rnaseq.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class RNAseqDataImporter:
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
        # Example: 01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv
        pattern = r'(\d+)_(DE|RLOG)_(\w+)_(\d+)_(\w+)_(\d+)_(\w+)'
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
                'dataset_name': filename.replace('.tsv', '').replace('.txt', ''),
                'data_type': 'unknown',
                'tissue': 'unknown',
                'organism': 'unknown'
            }
    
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
                'RNA-seq',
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
    
    def insert_samples(self, sample_columns: List[str], dataset_id: int) -> Dict[str, int]:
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
                    """, (dataset_id, sample_name, condition, tissue))
                    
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
        """Import RNA-seq expression data"""
        try:
            logger.info(f"Importing expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} rows and {len(data.columns)} columns")
            
            # Insert genes
            gene_mapping = self.insert_genes(data, dataset_id)
            
            # Get sample columns (exclude gene columns)
            gene_columns = ['gene', 'name', 'Gene.symbol', 'ID_001']
            sample_columns = [col for col in data.columns if col not in gene_columns]
            
            # Insert samples
            sample_mapping = self.insert_samples(sample_columns, dataset_id)
            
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
                        expression_data.append((
                            dataset_id, sample_id, gene_id, normalized_count
                        ))
                    except (ValueError, TypeError):
                        continue
            
            # Bulk insert expression data
            if expression_data:
                execute_values(
                    self.cursor,
                    """
                    INSERT INTO cachexia.rna_expression 
                    (dataset_id, sample_id, gene_id, normalized_count)
                    VALUES %s
                    ON CONFLICT (dataset_id, sample_id, gene_id) 
                    DO UPDATE SET normalized_count = EXCLUDED.normalized_count
                    """,
                    expression_data
                )
                
                self.conn.commit()
                logger.info(f"Inserted {len(expression_data)} expression records")
            else:
                logger.warning("No expression data to insert")
                
        except Exception as e:
            logger.error(f"Failed to import expression data: {e}")
            self.conn.rollback()
            raise
    
    def import_differential_expression(self, file_path: str, dataset_id: int):
        """Import differential expression data"""
        try:
            logger.info(f"Importing differential expression data from {file_path}")
            
            # Read data
            data = pd.read_csv(file_path, sep='\t')
            logger.info(f"Loaded {len(data)} differential expression records")
            
            # Insert genes
            gene_mapping = self.insert_genes(data, dataset_id)
            
            # Prepare DE data for bulk insert
            de_data = []
            gene_column = 'gene' if 'gene' in data.columns else 'Gene.symbol'
            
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
                    
                    de_data.append((
                        dataset_id, gene_id, comparison, log2fc, pvalue, padj,
                        base_mean, lfc_se, stat, significance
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
                        base_mean = EXCLUDED.base_mean,
                        lfc_se = EXCLUDED.lfc_se,
                        statistic = EXCLUDED.statistic,
                        significance = EXCLUDED.significance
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
    
    def import_dataset(self, file_path: str):
        """Import a complete dataset (both expression and DE data)"""
        try:
            dataset_info = self.parse_dataset_info(os.path.basename(file_path))
            dataset_id = self.insert_dataset(dataset_info, file_path)
            
            if dataset_info['data_type'] == 'RLOG':
                self.import_expression_data(file_path, dataset_id)
            elif dataset_info['data_type'] == 'DE':
                self.import_differential_expression(file_path, dataset_id)
            else:
                logger.warning(f"Unknown data type: {dataset_info['data_type']}")
                
        except Exception as e:
            logger.error(f"Failed to import dataset {file_path}: {e}")
            raise

def main():
    parser = argparse.ArgumentParser(description='Import RNA-seq data into CachexiaDB')
    parser.add_argument('--host', default='localhost', help='Database host')
    parser.add_argument('--port', default='5432', help='Database port')
    parser.add_argument('--database', default='cachexiadb', help='Database name')
    parser.add_argument('--user', default='postgres', help='Database user')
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
    importer = RNAseqDataImporter(db_config)
    
    try:
        # Connect to database
        importer.connect_db()
        
        # Find all RNA-seq data files
        data_dir = Path(args.data_dir)
        rnaseq_files = list(data_dir.glob('*.tsv')) + list(data_dir.glob('*.txt'))
        
        logger.info(f"Found {len(rnaseq_files)} RNA-seq data files")
        
        # Import each file
        for file_path in rnaseq_files:
            try:
                logger.info(f"Processing {file_path}")
                importer.import_dataset(str(file_path))
            except Exception as e:
                logger.error(f"Failed to process {file_path}: {e}")
                continue
        
        logger.info("RNA-seq data import completed")
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        sys.exit(1)
    finally:
        importer.disconnect_db()

if __name__ == '__main__':
    main()
