#!/bin/bash

# CachexiaDB Data Import Script - CORRIGIDO
# Imports all RNA-seq and microarray data with corrected structure

set -e

echo "🚀 CachexiaDB Data Import - CORRIGIDO"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if database is accessible
print_status "Checking database connectivity..."
python3 -c "
import psycopg2
from database.db_config import DB_CONFIG

try:
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()
    cursor.execute('SELECT COUNT(*) FROM cachexia.studies')
    count = cursor.fetchone()[0]
    print(f'Database accessible. Current studies: {count}')
    cursor.close()
    conn.close()
except Exception as e:
    print(f'Database connection failed: {e}')
    exit(1)
"

if [ $? -ne 0 ]; then
    print_error "Database connection failed"
    exit 1
fi

# Check if data directories exist
RNA_SEQ_DIR="RNA-seq_data"
MICROARRAY_DIR="Microarray_data"

if [ ! -d "$RNA_SEQ_DIR" ]; then
    print_error "RNA-seq data directory not found: $RNA_SEQ_DIR"
    exit 1
fi

if [ ! -d "$MICROARRAY_DIR" ]; then
    print_error "Microarray data directory not found: $MICROARRAY_DIR"
    exit 1
fi

print_status "Found data directories:"
echo "  RNA-seq: $RNA_SEQ_DIR"
echo "  Microarray: $MICROARRAY_DIR"

# Import RNA-seq data
print_status "Importing RNA-seq data..."
python3 database/data_import_scripts/import_rnaseq_data_corrected.py \
    --host localhost \
    --port 5432 \
    --database cachexiadb \
    --user cachexia_user \
    --password cachexia_password_2024 \
    --data-dir "$RNA_SEQ_DIR"

if [ $? -eq 0 ]; then
    print_success "RNA-seq data import completed"
else
    print_error "RNA-seq data import failed"
    exit 1
fi

# Import microarray data
print_status "Importing microarray data..."
python3 database/data_import_scripts/import_microarray_data_corrected.py \
    --host localhost \
    --port 5432 \
    --database cachexiadb \
    --user cachexia_user \
    --password cachexia_password_2024 \
    --data-dir "$MICROARRAY_DIR"

if [ $? -eq 0 ]; then
    print_success "Microarray data import completed"
else
    print_error "Microarray data import failed"
    exit 1
fi

# Verify import
print_status "Verifying data import..."
python3 -c "
import psycopg2
from database.db_config import DB_CONFIG

try:
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()
    
    # Get study count
    cursor.execute('SELECT COUNT(*) FROM cachexia.studies')
    study_count = cursor.fetchone()[0]
    
    # Get gene count
    cursor.execute('SELECT COUNT(*) FROM cachexia.genes')
    gene_count = cursor.fetchone()[0]
    
    # Get sample count
    cursor.execute('SELECT COUNT(*) FROM cachexia.samples')
    sample_count = cursor.fetchone()[0]
    
    # Get expression data count
    cursor.execute('SELECT COUNT(*) FROM cachexia.expression_data')
    expression_count = cursor.fetchone()[0]
    
    # Get data types summary
    cursor.execute('''
        SELECT data_type, COUNT(*) as count, COUNT(DISTINCT gene_id) as genes
        FROM cachexia.expression_data 
        GROUP BY data_type
        ORDER BY data_type
    ''')
    data_types = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    print(f'\\n📊 Import Summary:')
    print(f'  Studies: {study_count}')
    print(f'  Genes: {gene_count}')
    print(f'  Samples: {sample_count}')
    print(f'  Expression Records: {expression_count}')
    print(f'\\n📈 Data Types:')
    for dt in data_types:
        print(f'  {dt[0]}: {dt[1]} records, {dt[2]} genes')
    
    print(f'\\n✅ Data import verification completed')
    
except Exception as e:
    print(f'Verification failed: {e}')
    exit(1)
"

if [ $? -eq 0 ]; then
    print_success "Data import verification completed"
else
    print_error "Data import verification failed"
    exit 1
fi

print_success "🎉 All data imported successfully!"
print_status "You can now start the backend API and frontend application"
print_status "Backend: cd database/backend_api && npm start"
print_status "Frontend: npm start"
