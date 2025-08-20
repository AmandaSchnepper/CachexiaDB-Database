-- CachexiaDB PostgreSQL Schema
-- Database for storing normalized gene expression data from RNA-seq and scRNA-seq datasets

-- Create database (run as superuser)
-- CREATE DATABASE cachexiadb;

-- Connect to the database
-- \c cachexiadb;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create schemas for better organization
CREATE SCHEMA IF NOT EXISTS public;
CREATE SCHEMA IF NOT EXISTS cachexia;

-- Set search path
SET search_path TO cachexia, public;

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Genes table - stores gene information
CREATE TABLE IF NOT EXISTS cachexia.genes (
    gene_id SERIAL PRIMARY KEY,
    gene_symbol VARCHAR(50) NOT NULL,
    gene_name VARCHAR(255),
    ensembl_id VARCHAR(50),
    entrez_id VARCHAR(20),
    chromosome VARCHAR(10),
    start_position BIGINT,
    end_position BIGINT,
    strand CHAR(1),
    biotype VARCHAR(50),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(gene_symbol, ensembl_id)
);

-- Create index for faster gene lookups
CREATE INDEX IF NOT EXISTS idx_genes_symbol ON cachexia.genes(gene_symbol);
CREATE INDEX IF NOT EXISTS idx_genes_ensembl ON cachexia.genes(ensembl_id);
CREATE INDEX IF NOT EXISTS idx_genes_entrez ON cachexia.genes(entrez_id);

-- Datasets table - stores dataset metadata
CREATE TABLE IF NOT EXISTS cachexia.datasets (
    dataset_id SERIAL PRIMARY KEY,
    dataset_name VARCHAR(100) NOT NULL,
    source_name VARCHAR(255),
    technology VARCHAR(50) NOT NULL CHECK (technology IN ('RNA-seq', 'Microarray', 'scRNA-seq')),
    organism VARCHAR(50) NOT NULL,
    tissue VARCHAR(100),
    condition VARCHAR(100),
    treatment VARCHAR(100),
    publication_doi VARCHAR(100),
    publication_title TEXT,
    authors TEXT,
    year INTEGER,
    geo_accession VARCHAR(50),
    sra_accession VARCHAR(50),
    description TEXT,
    notes TEXT,
    file_path VARCHAR(500),
    sample_count INTEGER,
    gene_count INTEGER,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_name)
);

-- Create index for dataset lookups
CREATE INDEX IF NOT EXISTS idx_datasets_technology ON cachexia.datasets(technology);
CREATE INDEX IF NOT EXISTS idx_datasets_organism ON cachexia.datasets(organism);
CREATE INDEX IF NOT EXISTS idx_datasets_tissue ON cachexia.datasets(tissue);

-- Samples table - stores sample metadata
CREATE TABLE IF NOT EXISTS cachexia.samples (
    sample_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    sample_name VARCHAR(100) NOT NULL,
    condition VARCHAR(100),
    treatment VARCHAR(100),
    tissue VARCHAR(100),
    cell_type VARCHAR(100),
    age INTEGER,
    sex VARCHAR(10),
    batch VARCHAR(50),
    replicate VARCHAR(20),
    time_point VARCHAR(50),
    donor_id VARCHAR(50),
    sample_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_id, sample_name)
);

-- Create indexes for sample queries
CREATE INDEX IF NOT EXISTS idx_samples_dataset ON cachexia.samples(dataset_id);
CREATE INDEX IF NOT EXISTS idx_samples_condition ON cachexia.samples(condition);
CREATE INDEX IF NOT EXISTS idx_samples_cell_type ON cachexia.samples(cell_type);
CREATE INDEX IF NOT EXISTS idx_samples_tissue ON cachexia.samples(tissue);

-- ============================================================================
-- EXPRESSION DATA TABLES
-- ============================================================================

-- RNA-seq expression table - stores normalized expression values
CREATE TABLE IF NOT EXISTS cachexia.rna_expression (
    expression_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    normalized_count DECIMAL(15,6) NOT NULL,
    raw_count INTEGER,
    tpm DECIMAL(15,6),
    fpkm DECIMAL(15,6),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_id, sample_id, gene_id)
);

-- Create indexes for expression queries
CREATE INDEX IF NOT EXISTS idx_rna_expression_dataset ON cachexia.rna_expression(dataset_id);
CREATE INDEX IF NOT EXISTS idx_rna_expression_sample ON cachexia.rna_expression(sample_id);
CREATE INDEX IF NOT EXISTS idx_rna_expression_gene ON cachexia.rna_expression(gene_id);
CREATE INDEX IF NOT EXISTS idx_rna_expression_composite ON cachexia.rna_expression(dataset_id, gene_id);

-- Single-cell expression table - stores per-cell expression values
CREATE TABLE IF NOT EXISTS cachexia.sc_expression (
    expression_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    cell_id VARCHAR(100) NOT NULL,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    normalized_count DECIMAL(15,6) NOT NULL,
    raw_count INTEGER,
    cell_type VARCHAR(100),
    condition VARCHAR(100),
    cluster VARCHAR(50),
    umap_x DECIMAL(10,6),
    umap_y DECIMAL(10,6),
    tsne_x DECIMAL(10,6),
    tsne_y DECIMAL(10,6),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_id, cell_id, gene_id)
);

-- Create indexes for scRNA-seq queries
CREATE INDEX IF NOT EXISTS idx_sc_expression_dataset ON cachexia.sc_expression(dataset_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_cell ON cachexia.sc_expression(cell_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_gene ON cachexia.sc_expression(gene_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_cell_type ON cachexia.sc_expression(cell_type);

-- ============================================================================
-- DIFFERENTIAL EXPRESSION TABLES
-- ============================================================================

-- Differential expression results table
CREATE TABLE IF NOT EXISTS cachexia.differential_expression (
    de_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    comparison VARCHAR(200) NOT NULL, -- e.g., "Cachexia_vs_Control"
    log2_fold_change DECIMAL(10,6),
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    base_mean DECIMAL(15,6),
    lfc_se DECIMAL(10,6),
    statistic DECIMAL(10,6),
    significance BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_id, gene_id, comparison)
);

-- Create indexes for DE queries
CREATE INDEX IF NOT EXISTS idx_de_dataset ON cachexia.differential_expression(dataset_id);
CREATE INDEX IF NOT EXISTS idx_de_gene ON cachexia.differential_expression(gene_id);
CREATE INDEX IF NOT EXISTS idx_de_comparison ON cachexia.differential_expression(comparison);
CREATE INDEX IF NOT EXISTS idx_de_significance ON cachexia.differential_expression(significance);

-- ============================================================================
-- MICROARRAY SPECIFIC TABLES
-- ============================================================================

-- Microarray expression table
CREATE TABLE IF NOT EXISTS cachexia.microarray_expression (
    expression_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    intensity DECIMAL(15,6) NOT NULL,
    normalized_intensity DECIMAL(15,6),
    probe_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dataset_id, sample_id, gene_id)
);

-- Create indexes for microarray queries
CREATE INDEX IF NOT EXISTS idx_microarray_dataset ON cachexia.microarray_expression(dataset_id);
CREATE INDEX IF NOT EXISTS idx_microarray_sample ON cachexia.microarray_expression(sample_id);
CREATE INDEX IF NOT EXISTS idx_microarray_gene ON cachexia.microarray_expression(gene_id);

-- ============================================================================
-- ANALYSIS TABLES
-- ============================================================================

-- Pathway enrichment results
CREATE TABLE IF NOT EXISTS cachexia.pathway_enrichment (
    enrichment_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id) ON DELETE CASCADE,
    comparison VARCHAR(200) NOT NULL,
    pathway_id VARCHAR(50) NOT NULL,
    pathway_name VARCHAR(255) NOT NULL,
    pathway_source VARCHAR(50), -- GO, KEGG, Reactome, etc.
    gene_count INTEGER,
    background_count INTEGER,
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    odds_ratio DECIMAL(10,6),
    enrichment_score DECIMAL(10,6),
    genes TEXT, -- comma-separated gene list
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for pathway queries
CREATE INDEX IF NOT EXISTS idx_pathway_dataset ON cachexia.pathway_enrichment(dataset_id);
CREATE INDEX IF NOT EXISTS idx_pathway_comparison ON cachexia.pathway_enrichment(comparison);
CREATE INDEX IF NOT EXISTS idx_pathway_source ON cachexia.pathway_enrichment(pathway_source);

-- ============================================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================================

-- View for gene expression summary
CREATE OR REPLACE VIEW cachexia.gene_expression_summary AS
SELECT 
    g.gene_symbol,
    g.gene_name,
    d.dataset_name,
    d.technology,
    d.organism,
    s.condition,
    s.cell_type,
    COUNT(DISTINCT s.sample_id) as sample_count,
    AVG(re.normalized_count) as mean_expression,
    STDDEV(re.normalized_count) as std_expression,
    MIN(re.normalized_count) as min_expression,
    MAX(re.normalized_count) as max_expression
FROM cachexia.genes g
JOIN cachexia.rna_expression re ON g.gene_id = re.gene_id
JOIN cachexia.samples s ON re.sample_id = s.sample_id
JOIN cachexia.datasets d ON s.dataset_id = d.dataset_id
GROUP BY g.gene_symbol, g.gene_name, d.dataset_name, d.technology, d.organism, s.condition, s.cell_type;

-- View for differential expression summary
CREATE OR REPLACE VIEW cachexia.de_summary AS
SELECT 
    g.gene_symbol,
    g.gene_name,
    d.dataset_name,
    de.comparison,
    de.log2_fold_change,
    de.p_value,
    de.adjusted_p_value,
    de.significance,
    CASE 
        WHEN de.log2_fold_change > 1 AND de.adjusted_p_value < 0.05 THEN 'Up-regulated'
        WHEN de.log2_fold_change < -1 AND de.adjusted_p_value < 0.05 THEN 'Down-regulated'
        ELSE 'Not significant'
    END as regulation_status
FROM cachexia.differential_expression de
JOIN cachexia.genes g ON de.gene_id = g.gene_id
JOIN cachexia.datasets d ON de.dataset_id = d.dataset_id;

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Function to update timestamp
CREATE OR REPLACE FUNCTION cachexia.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_genes_updated_at BEFORE UPDATE ON cachexia.genes
    FOR EACH ROW EXECUTE FUNCTION cachexia.update_updated_at_column();

CREATE TRIGGER update_datasets_updated_at BEFORE UPDATE ON cachexia.datasets
    FOR EACH ROW EXECUTE FUNCTION cachexia.update_updated_at_column();

CREATE TRIGGER update_samples_updated_at BEFORE UPDATE ON cachexia.samples
    FOR EACH ROW EXECUTE FUNCTION cachexia.update_updated_at_column();

-- Function to calculate expression statistics
CREATE OR REPLACE FUNCTION cachexia.calculate_expression_stats(dataset_id_param INTEGER)
RETURNS TABLE(
    gene_symbol VARCHAR(50),
    mean_expression DECIMAL(15,6),
    std_expression DECIMAL(15,6),
    cv_expression DECIMAL(10,6)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        g.gene_symbol,
        AVG(re.normalized_count) as mean_expression,
        STDDEV(re.normalized_count) as std_expression,
        CASE 
            WHEN AVG(re.normalized_count) > 0 
            THEN STDDEV(re.normalized_count) / AVG(re.normalized_count)
            ELSE 0 
        END as cv_expression
    FROM cachexia.rna_expression re
    JOIN cachexia.genes g ON re.gene_id = g.gene_id
    WHERE re.dataset_id = dataset_id_param
    GROUP BY g.gene_symbol;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- GRANTS AND PERMISSIONS
-- ============================================================================

-- Grant permissions for public access (since this is a public database)
GRANT USAGE ON SCHEMA cachexia TO PUBLIC;
GRANT SELECT ON ALL TABLES IN SCHEMA cachexia TO PUBLIC;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA cachexia TO PUBLIC;

-- Grant permissions for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA cachexia GRANT SELECT ON TABLES TO PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA cachexia GRANT SELECT ON SEQUENCES TO PUBLIC;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON SCHEMA cachexia IS 'CachexiaDB schema for gene expression data storage';
COMMENT ON TABLE cachexia.genes IS 'Gene information table';
COMMENT ON TABLE cachexia.datasets IS 'Dataset metadata table';
COMMENT ON TABLE cachexia.samples IS 'Sample metadata table';
COMMENT ON TABLE cachexia.rna_expression IS 'RNA-seq normalized expression data';
COMMENT ON TABLE cachexia.sc_expression IS 'Single-cell RNA-seq expression data';
COMMENT ON TABLE cachexia.differential_expression IS 'Differential expression analysis results';
COMMENT ON TABLE cachexia.microarray_expression IS 'Microarray expression data';
COMMENT ON TABLE cachexia.pathway_enrichment IS 'Pathway enrichment analysis results';
