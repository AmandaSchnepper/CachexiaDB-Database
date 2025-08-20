#!/bin/bash

# CachexiaDB PostgreSQL Database Setup Script
# This script sets up the PostgreSQL database for CachexiaDB

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DB_NAME="cachexiadb"
DB_USER="cachexia_user"
DB_PASSWORD="cachexia_password_2024"
DB_HOST="localhost"
DB_PORT="5432"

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

# Function to check if PostgreSQL is installed
check_postgresql() {
    print_status "Checking PostgreSQL installation..."
    
    if command -v psql &> /dev/null; then
        print_success "PostgreSQL client found"
    else
        print_error "PostgreSQL client not found. Please install PostgreSQL first."
        exit 1
    fi
    
    if command -v pg_ctl &> /dev/null; then
        print_success "PostgreSQL server found"
    else
        print_error "PostgreSQL server not found. Please install PostgreSQL first."
        exit 1
    fi
}

# Function to check if PostgreSQL service is running
check_postgresql_service() {
    print_status "Checking PostgreSQL service status..."
    
    if pg_isready -h $DB_HOST -p $DB_PORT &> /dev/null; then
        print_success "PostgreSQL service is running"
    else
        print_error "PostgreSQL service is not running. Please start PostgreSQL first."
        print_status "You can start PostgreSQL with: sudo systemctl start postgresql"
        exit 1
    fi
}

# Function to create database and user
create_database() {
    print_status "Creating database and user..."
    
    # Connect as postgres superuser to create database and user
    sudo -u postgres psql << EOF
-- Create user
CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';

-- Create database
CREATE DATABASE $DB_NAME OWNER $DB_USER;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;

-- Connect to the database
\c $DB_NAME

-- Grant schema privileges
GRANT CREATE ON SCHEMA public TO $DB_USER;
GRANT USAGE ON SCHEMA public TO $DB_USER;

-- Exit
\q
EOF
    
    print_success "Database and user created successfully"
}

# Function to create schema and tables
create_schema() {
    print_status "Creating database schema and tables..."
    
    # Apply the schema
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f database/schema.sql
    
    print_success "Database schema created successfully"
}

# Function to install Python dependencies
install_python_deps() {
    print_status "Installing Python dependencies..."
    
    # Create requirements file if it doesn't exist
    if [ ! -f "database/requirements.txt" ]; then
        cat > database/requirements.txt << EOF
psycopg2-binary==2.9.9
pandas==2.1.4
numpy==1.24.3
argparse
pathlib
EOF
    fi
    
    # Install dependencies
    pip install -r database/requirements.txt
    
    print_success "Python dependencies installed"
}

# Function to create configuration file
create_config() {
    print_status "Creating database configuration file..."
    
    cat > database/db_config.py << EOF
# Database configuration for CachexiaDB
DB_CONFIG = {
    'host': '$DB_HOST',
    'port': '$DB_PORT',
    'database': '$DB_NAME',
    'user': '$DB_USER',
    'password': '$DB_PASSWORD'
}

# Connection string for applications
DATABASE_URL = f"postgresql://{DB_CONFIG['user']}:{DB_CONFIG['password']}@{DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['database']}"
EOF
    
    print_success "Database configuration file created"
}

# Function to create import scripts
create_import_scripts() {
    print_status "Setting up import scripts..."
    
    # Make import scripts executable
    chmod +x database/data_import_scripts/import_rnaseq_data.py
    chmod +x database/data_import_scripts/import_microarray_data.py
    
    print_success "Import scripts configured"
}

# Function to create a test connection
test_connection() {
    print_status "Testing database connection..."
    
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT version();" &> /dev/null
    
    if [ $? -eq 0 ]; then
        print_success "Database connection test successful"
    else
        print_error "Database connection test failed"
        exit 1
    fi
}

# Function to display setup summary
display_summary() {
    echo
    print_success "CachexiaDB PostgreSQL setup completed successfully!"
    echo
    echo "Database Information:"
    echo "  Database Name: $DB_NAME"
    echo "  Database User: $DB_USER"
    echo "  Database Host: $DB_HOST"
    echo "  Database Port: $DB_PORT"
    echo
    echo "Next Steps:"
    echo "1. Import RNA-seq data:"
    echo "   python database/data_import_scripts/import_rnaseq_data.py --data-dir RNA-seq_data --password $DB_PASSWORD"
    echo
    echo "2. Import microarray data:"
    echo "   python database/data_import_scripts/import_microarray_data.py --data-dir Microarray_data --password $DB_PASSWORD"
    echo
    echo "3. Connect with DBeaver:"
    echo "   Host: $DB_HOST"
    echo "   Port: $DB_PORT"
    echo "   Database: $DB_NAME"
    echo "   Username: $DB_USER"
    echo "   Password: $DB_PASSWORD"
    echo
    echo "4. Start the frontend application:"
    echo "   npm start"
    echo
}

# Main setup function
main() {
    echo "=========================================="
    echo "CachexiaDB PostgreSQL Database Setup"
    echo "=========================================="
    echo
    
    # Check prerequisites
    check_postgresql
    check_postgresql_service
    
    # Create database and user
    create_database
    
    # Create schema and tables
    create_schema
    
    # Install Python dependencies
    install_python_deps
    
    # Create configuration
    create_config
    
    # Setup import scripts
    create_import_scripts
    
    # Test connection
    test_connection
    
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
