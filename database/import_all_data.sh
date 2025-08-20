#!/bin/bash

# CachexiaDB Data Import Script
# Imports all RNA-seq and microarray data into PostgreSQL database

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DB_PASSWORD="cachexia_password_2024"
RNA_SEQ_DIR="RNA-seq_data"
MICROARRAY_DIR="Microarray_data"

# Function to print colored output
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

# Function to check if database is accessible
check_database() {
    print_status "Checking database connection..."
    
    if PGPASSWORD=$DB_PASSWORD psql -h localhost -U cachexia_user -d cachexiadb -c "SELECT 1;" &> /dev/null; then
        print_success "Database connection successful"
    else
        print_error "Cannot connect to database. Please ensure PostgreSQL is running and configured."
        exit 1
    fi
}

# Function to check if data directories exist
check_data_directories() {
    print_status "Checking data directories..."
    
    if [ ! -d "$RNA_SEQ_DIR" ]; then
        print_error "RNA-seq data directory not found: $RNA_SEQ_DIR"
        exit 1
    fi
    
    if [ ! -d "$MICROARRAY_DIR" ]; then
        print_error "Microarray data directory not found: $MICROARRAY_DIR"
        exit 1
    fi
    
    print_success "Data directories found"
}

# Function to count data files
count_data_files() {
    local rnaseq_count=$(find "$RNA_SEQ_DIR" -name "*.tsv" -o -name "*.txt" | wc -l)
    local microarray_count=$(find "$MICROARRAY_DIR" -name "*.txt" | wc -l)
    
    print_status "Found $rnaseq_count RNA-seq files and $microarray_count microarray files"
    
    if [ $rnaseq_count -eq 0 ] && [ $microarray_count -eq 0 ]; then
        print_error "No data files found in directories"
        exit 1
    fi
}

# Function to import RNA-seq data
import_rnaseq_data() {
    print_status "Importing RNA-seq data..."
    
    if [ -d "$RNA_SEQ_DIR" ] && [ "$(ls -A $RNA_SEQ_DIR)" ]; then
        python database/data_import_scripts/import_rnaseq_data.py \
            --data-dir "$RNA_SEQ_DIR" \
            --password "$DB_PASSWORD"
        
        if [ $? -eq 0 ]; then
            print_success "RNA-seq data import completed"
        else
            print_error "RNA-seq data import failed"
            return 1
        fi
    else
        print_warning "No RNA-seq data files found"
    fi
}

# Function to import microarray data
import_microarray_data() {
    print_status "Importing microarray data..."
    
    if [ -d "$MICROARRAY_DIR" ] && [ "$(ls -A $MICROARRAY_DIR)" ]; then
        python database/data_import_scripts/import_microarray_data.py \
            --data-dir "$MICROARRAY_DIR" \
            --password "$DB_PASSWORD"
        
        if [ $? -eq 0 ]; then
            print_success "Microarray data import completed"
        else
            print_error "Microarray data import failed"
            return 1
        fi
    else
        print_warning "No microarray data files found"
    fi
}

# Function to verify import
verify_import() {
    print_status "Verifying data import..."
    
    # Check database statistics
    local stats=$(PGPASSWORD=$DB_PASSWORD psql -h localhost -U cachexia_user -d cachexiadb -t -c "
        SELECT 
            (SELECT COUNT(*) FROM cachexia.datasets) as datasets,
            (SELECT COUNT(*) FROM cachexia.genes) as genes,
            (SELECT COUNT(*) FROM cachexia.samples) as samples,
            (SELECT COUNT(*) FROM cachexia.rna_expression) as rna_expressions,
            (SELECT COUNT(*) FROM cachexia.microarray_expression) as microarray_expressions,
            (SELECT COUNT(*) FROM cachexia.differential_expression) as de_results;
    ")
    
    echo "$stats" | while IFS='|' read -r datasets genes samples rna_expressions microarray_expressions de_results; do
        print_success "Import verification:"
        echo "  - Datasets: $datasets"
        echo "  - Genes: $genes"
        echo "  - Samples: $samples"
        echo "  - RNA-seq expressions: $rna_expressions"
        echo "  - Microarray expressions: $microarray_expressions"
        echo "  - Differential expression results: $de_results"
    done
}

# Function to display import summary
display_summary() {
    echo
    print_success "CachexiaDB data import completed successfully!"
    echo
    echo "Next Steps:"
    echo "1. Start the backend API server:"
    echo "   cd database/backend_api && npm start"
    echo
    echo "2. Start the frontend application:"
    echo "   npm start"
    echo
    echo "3. Access the application at: http://localhost:3000"
    echo
    echo "4. Connect to database with DBeaver:"
    echo "   Host: localhost"
    echo "   Port: 5432"
    echo "   Database: cachexiadb"
    echo "   Username: cachexia_user"
    echo "   Password: $DB_PASSWORD"
    echo
}

# Main function
main() {
    echo "=========================================="
    echo "CachexiaDB Data Import"
    echo "=========================================="
    echo
    
    # Check prerequisites
    check_database
    check_data_directories
    count_data_files
    
    # Import data
    import_rnaseq_data
    import_microarray_data
    
    # Verify import
    verify_import
    
    # Display summary
    display_summary
}

# Check if script is run as root
if [ "$EUID" -eq 0 ]; then
    print_error "Please do not run this script as root. Use a regular user account."
    exit 1
fi

# Run main function
main
