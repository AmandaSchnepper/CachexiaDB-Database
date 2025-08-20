#!/bin/bash

# CachexiaDB Database Setup Script - CORRIGIDO
# Sets up PostgreSQL database with corrected schema for unified studies
# CORREÇÃO: Relaciona dados DE e RLOG/SMF do mesmo estudo

set -e

echo "🚀 CachexiaDB Database Setup - CORRIGIDO"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

# Check if PostgreSQL is installed
print_status "Checking PostgreSQL installation..."
if ! command -v psql &> /dev/null; then
    print_error "PostgreSQL is not installed. Please install it first:"
    echo "sudo apt update && sudo apt install -y postgresql postgresql-contrib"
    exit 1
fi

# Check if PostgreSQL service is running
print_status "Checking PostgreSQL service status..."
if ! pg_isready -h localhost -p 5432 &> /dev/null; then
    print_warning "PostgreSQL service is not running. Starting it..."
    sudo systemctl start postgresql
    sleep 3
    
    if ! pg_isready -h localhost -p 5432 &> /dev/null; then
        print_error "Failed to start PostgreSQL service"
        exit 1
    fi
fi

print_success "PostgreSQL is running"

# Database configuration
DB_NAME="cachexiadb"
DB_USER="cachexia_user"
DB_PASSWORD="cachexia_password_2024"
DB_HOST="localhost"
DB_PORT="5432"

print_status "Setting up database: $DB_NAME"

# Create database and user
print_status "Creating database and user..."
sudo -u postgres psql << EOF
-- Create database
CREATE DATABASE $DB_NAME;

-- Create user
CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';

-- Grant privileges on database
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;

-- Exit
\q
EOF

if [ $? -eq 0 ]; then
    print_success "Database and user created successfully"
else
    print_error "Failed to create database and user"
    exit 1
fi

# Apply corrected schema (this will create the cachexia schema)
print_status "Applying corrected schema..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f database/schema_corrected.sql

if [ $? -eq 0 ]; then
    print_success "Schema applied successfully"
else
    print_error "Failed to apply schema"
    exit 1
fi

# Now grant schema privileges after schema is created
print_status "Granting schema privileges..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME << EOF
-- Grant schema privileges
GRANT ALL ON SCHEMA public TO $DB_USER;
GRANT ALL ON SCHEMA cachexia TO $DB_USER;

-- Grant permissions on all tables
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cachexia TO $DB_USER;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA cachexia TO $DB_USER;

-- Grant permissions on future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA cachexia GRANT ALL ON TABLES TO $DB_USER;
ALTER DEFAULT PRIVILEGES IN SCHEMA cachexia GRANT ALL ON SEQUENCES TO $DB_USER;
EOF

if [ $? -eq 0 ]; then
    print_success "Schema privileges granted successfully"
else
    print_warning "Failed to grant some schema privileges"
fi

# Install Python dependencies
print_status "Installing Python dependencies..."
if ! command -v pip3 &> /dev/null; then
    print_warning "pip3 not found, installing..."
    sudo apt update
    sudo apt install -y python3-pip
fi

pip3 install -r database/requirements.txt

if [ $? -eq 0 ]; then
    print_success "Python dependencies installed"
else
    print_warning "Failed to install some Python dependencies"
fi

# Create database configuration file
print_status "Creating database configuration file..."
cat > database/db_config.py << EOF
# Database configuration for import scripts
DB_CONFIG = {
    'host': '$DB_HOST',
    'port': $DB_PORT,
    'database': '$DB_NAME',
    'user': '$DB_USER',
    'password': '$DB_PASSWORD'
}
EOF

print_success "Database configuration file created"

# Make import scripts executable
print_status "Making import scripts executable..."
chmod +x database/data_import_scripts/import_rnaseq_data_corrected.py
chmod +x database/data_import_scripts/import_microarray_data_corrected.py

# Test database connection
print_status "Testing database connection..."
python3 -c "
import psycopg2
from database.db_config import DB_CONFIG

try:
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()
    cursor.execute('SELECT version()')
    version = cursor.fetchone()
    print(f'Connected to PostgreSQL: {version[0]}')
    cursor.close()
    conn.close()
    print('Database connection test successful')
except Exception as e:
    print(f'Database connection test failed: {e}')
    exit(1)
"

if [ $? -eq 0 ]; then
    print_success "Database connection test passed"
else
    print_error "Database connection test failed"
    exit 1
fi

# Create backend API configuration
print_status "Setting up backend API configuration..."
mkdir -p database/backend_api

cat > database/backend_api/.env << EOF
# CachexiaDB Backend API Configuration
PORT=3001
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
EOF

print_success "Backend API configuration created"

# Install Node.js dependencies for backend
print_status "Installing Node.js dependencies for backend..."
cd database/backend_api

if ! command -v npm &> /dev/null; then
    print_warning "npm not found, installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

npm install

if [ $? -eq 0 ]; then
    print_success "Node.js dependencies installed"
else
    print_warning "Failed to install some Node.js dependencies"
fi

cd ../..

# Create import script
print_status "Creating import script..."
cat > database/import_all_data_corrected.sh << 'EOF'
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
RNA_SEQ_DIR="../RNA-seq_data"
MICROARRAY_DIR="../Microarray_data"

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
    cursor.execute('SELECT COUNT(*) FROM cachexia.studies')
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
EOF

chmod +x database/import_all_data_corrected.sh

print_success "Import script created"

# Final summary
echo ""
echo "🎉 CachexiaDB Database Setup - CORRIGIDO - COMPLETED!"
echo "====================================================="
echo ""
echo "📊 Database Information:"
echo "  Name: $DB_NAME"
echo "  User: $DB_USER"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo ""
echo "🔧 Next Steps:"
echo "  1. Import data: ./database/import_all_data_corrected.sh"
echo "  2. Start backend: cd database/backend_api && npm start"
echo "  3. Start frontend: npm start"
echo ""
echo "📁 Files Created:"
echo "  - database/schema_corrected.sql (corrected schema)"
echo "  - database/db_config.py (database configuration)"
echo "  - database/backend_api/.env (backend configuration)"
echo "  - database/import_all_data_corrected.sh (import script)"
echo ""
echo "🔍 Key Corrections Applied:"
echo "  ✅ Unified studies table (not separate datasets)"
echo "  ✅ Unified expression_data table (DE + RLOG/SMF together)"
echo "  ✅ Proper study relationships (DE and normalized data linked)"
echo "  ✅ Corrected import scripts for study recognition"
echo "  ✅ Updated API endpoints for unified structure"
echo ""
print_success "Setup completed successfully!"
