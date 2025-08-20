-- CachexiaDB PostgreSQL Schema - CORRIGIDO
-- Database for storing normalized gene expression data from RNA-seq and scRNA-seq datasets
-- CORREÇÃO: Relaciona dados DE e RLOG/SMF do mesmo estudo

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
-- CORE TABLES - CORRIGIDAS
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

-- STUDIES table - CORRIGIDO: stores study metadata (not individual datasets)
CREATE TABLE IF NOT EXISTS cachexia.studies (
    study_id SERIAL PRIMARY KEY,
    study_name VARCHAR(100) NOT NULL, -- Base name without DE/RLOG/SMF
    study_code VARCHAR(50) NOT NULL, -- e.g., "01", "002"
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
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_name)
);

-- Create index for study lookups
CREATE INDEX IF NOT EXISTS idx_studies_technology ON cachexia.studies(technology);
CREATE INDEX IF NOT EXISTS idx_studies_organism ON cachexia.studies(organism);
CREATE INDEX IF NOT EXISTS idx_studies_tissue ON cachexia.studies(tissue);
CREATE INDEX IF NOT EXISTS idx_studies_code ON cachexia.studies(study_code);

-- Samples table - stores sample metadata per study
CREATE TABLE IF NOT EXISTS cachexia.samples (
    sample_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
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
    UNIQUE(study_id, sample_name)
);

-- Create indexes for sample queries
CREATE INDEX IF NOT EXISTS idx_samples_study ON cachexia.samples(study_id);
CREATE INDEX IF NOT EXISTS idx_samples_condition ON cachexia.samples(condition);
CREATE INDEX IF NOT EXISTS idx_samples_cell_type ON cachexia.samples(cell_type);
CREATE INDEX IF NOT EXISTS idx_samples_tissue ON cachexia.samples(tissue);

-- ============================================================================
-- EXPRESSION DATA TABLES - CORRIGIDAS
-- ============================================================================

-- UNIFIED expression table - CORRIGIDO: stores both DE and normalized expression
CREATE TABLE IF NOT EXISTS cachexia.expression_data (
    expression_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    data_type VARCHAR(20) NOT NULL CHECK (data_type IN ('DE', 'RLOG', 'SMF', 'TPM', 'FPKM')),
    
    -- Normalized expression values (for RLOG, SMF, TPM, FPKM)
    normalized_count DECIMAL(15,6),
    raw_count INTEGER,
    tpm DECIMAL(15,6),
    fpkm DECIMAL(15,6),
    
    -- Differential expression values (for DE)
    log2_fold_change DECIMAL(10,6),
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    base_mean DECIMAL(15,6),
    lfc_se DECIMAL(10,6),
    statistic DECIMAL(10,6),
    significance BOOLEAN DEFAULT FALSE,
    
    -- Comparison info for DE data
    comparison VARCHAR(200),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_id, sample_id, gene_id, data_type)
);

-- Create indexes for expression queries
CREATE INDEX IF NOT EXISTS idx_expression_study ON cachexia.expression_data(study_id);
CREATE INDEX IF NOT EXISTS idx_expression_sample ON cachexia.expression_data(sample_id);
CREATE INDEX IF NOT EXISTS idx_expression_gene ON cachexia.expression_data(gene_id);
CREATE INDEX IF NOT EXISTS idx_expression_type ON cachexia.expression_data(data_type);
CREATE INDEX IF NOT EXISTS idx_expression_composite ON cachexia.expression_data(study_id, gene_id, data_type);

-- ============================================================================
-- LEGACY TABLES (for backward compatibility)
-- ============================================================================

-- Keep old tables for migration purposes
CREATE TABLE IF NOT EXISTS cachexia.rna_expression (
    expression_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    normalized_count DECIMAL(15,6) NOT NULL,
    raw_count INTEGER,
    tpm DECIMAL(15,6),
    fpkm DECIMAL(15,6),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_id, sample_id, gene_id)
);

CREATE TABLE IF NOT EXISTS cachexia.microarray_expression (
    expression_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    intensity DECIMAL(15,6) NOT NULL,
    normalized_intensity DECIMAL(15,6),
    probe_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_id, sample_id, gene_id)
);

CREATE TABLE IF NOT EXISTS cachexia.differential_expression (
    de_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id) ON DELETE CASCADE,
    comparison VARCHAR(200) NOT NULL,
    log2_fold_change DECIMAL(10,6),
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    base_mean DECIMAL(15,6),
    lfc_se DECIMAL(10,6),
    statistic DECIMAL(10,6),
    significance BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_id, gene_id, comparison)
);

-- ============================================================================
-- SINGLE-CELL SPECIFIC TABLES
-- ============================================================================

-- Single-cell expression table
CREATE TABLE IF NOT EXISTS cachexia.sc_expression (
    expression_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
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
    UNIQUE(study_id, cell_id, gene_id)
);

-- Create indexes for scRNA-seq queries
CREATE INDEX IF NOT EXISTS idx_sc_expression_study ON cachexia.sc_expression(study_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_cell ON cachexia.sc_expression(cell_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_gene ON cachexia.sc_expression(gene_id);
CREATE INDEX IF NOT EXISTS idx_sc_expression_cell_type ON cachexia.sc_expression(cell_type);

-- ============================================================================
-- ANALYSIS TABLES
-- ============================================================================

-- Pathway enrichment results
CREATE TABLE IF NOT EXISTS cachexia.pathway_enrichment (
    enrichment_id SERIAL PRIMARY KEY,
    study_id INTEGER NOT NULL REFERENCES cachexia.studies(study_id) ON DELETE CASCADE,
    comparison VARCHAR(200) NOT NULL,
    pathway_id VARCHAR(50) NOT NULL,
    pathway_name VARCHAR(255) NOT NULL,
    pathway_source VARCHAR(50),
    gene_count INTEGER,
    background_count INTEGER,
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    odds_ratio DECIMAL(10,6),
    enrichment_score DECIMAL(10,6),
    genes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for pathway queries
CREATE INDEX IF NOT EXISTS idx_pathway_study ON cachexia.pathway_enrichment(study_id);
CREATE INDEX IF NOT EXISTS idx_pathway_comparison ON cachexia.pathway_enrichment(comparison);
CREATE INDEX IF NOT EXISTS idx_pathway_source ON cachexia.pathway_enrichment(pathway_source);

-- ============================================================================
-- VIEWS FOR COMMON QUERIES - CORRIGIDAS
-- ============================================================================

-- View for study summary with all data types
CREATE OR REPLACE VIEW cachexia.study_summary AS
SELECT 
    s.study_id,
    s.study_name,
    s.technology,
    s.organism,
    s.tissue,
    s.condition,
    s.year,
    COUNT(DISTINCT sm.sample_id) as sample_count,
    COUNT(DISTINCT g.gene_id) as gene_count,
    COUNT(DISTINCT CASE WHEN ed.data_type = 'DE' THEN ed.gene_id END) as de_genes,
    COUNT(DISTINCT CASE WHEN ed.data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM') THEN ed.gene_id END) as expression_genes
FROM cachexia.studies s
LEFT JOIN cachexia.samples sm ON s.study_id = sm.study_id
LEFT JOIN cachexia.expression_data ed ON s.study_id = ed.study_id
LEFT JOIN cachexia.genes g ON ed.gene_id = g.gene_id
GROUP BY s.study_id, s.study_name, s.technology, s.organism, s.tissue, s.condition, s.year;

-- View for gene expression summary by study and condition
CREATE OR REPLACE VIEW cachexia.gene_expression_summary AS
SELECT 
    g.gene_symbol,
    g.gene_name,
    s.study_name,
    s.technology,
    s.organism,
    sm.condition,
    sm.cell_type,
    ed.data_type,
    COUNT(DISTINCT sm.sample_id) as sample_count,
    AVG(ed.normalized_count) as mean_expression,
    STDDEV(ed.normalized_count) as std_expression,
    MIN(ed.normalized_count) as min_expression,
    MAX(ed.normalized_count) as max_expression
FROM cachexia.genes g
JOIN cachexia.expression_data ed ON g.gene_id = ed.gene_id
JOIN cachexia.samples sm ON ed.sample_id = sm.sample_id
JOIN cachexia.studies s ON sm.study_id = s.study_id
WHERE ed.data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')
GROUP BY g.gene_symbol, g.gene_name, s.study_name, s.technology, s.organism, sm.condition, sm.cell_type, ed.data_type;

-- View for differential expression summary by study
CREATE OR REPLACE VIEW cachexia.de_summary AS
SELECT 
    g.gene_symbol,
    g.gene_name,
    s.study_name,
    ed.comparison,
    ed.log2_fold_change,
    ed.p_value,
    ed.adjusted_p_value,
    ed.significance,
    CASE 
        WHEN ed.log2_fold_change > 1 AND ed.adjusted_p_value < 0.05 THEN 'Up-regulated'
        WHEN ed.log2_fold_change < -1 AND ed.adjusted_p_value < 0.05 THEN 'Down-regulated'
        ELSE 'Not significant'
    END as regulation_status
FROM cachexia.expression_data ed
JOIN cachexia.genes g ON ed.gene_id = g.gene_id
JOIN cachexia.studies s ON ed.study_id = s.study_id
WHERE ed.data_type = 'DE';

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

CREATE TRIGGER update_studies_updated_at BEFORE UPDATE ON cachexia.studies
    FOR EACH ROW EXECUTE FUNCTION cachexia.update_updated_at_column();

CREATE TRIGGER update_samples_updated_at BEFORE UPDATE ON cachexia.samples
    FOR EACH ROW EXECUTE FUNCTION cachexia.update_updated_at_column();

-- Function to calculate expression statistics by study
CREATE OR REPLACE FUNCTION cachexia.calculate_study_stats(study_id_param INTEGER)
RETURNS TABLE(
    gene_symbol VARCHAR(50),
    data_type VARCHAR(20),
    mean_expression DECIMAL(15,6),
    std_expression DECIMAL(15,6),
    cv_expression DECIMAL(10,6),
    log2_fold_change DECIMAL(10,6),
    p_value DECIMAL(15,10),
    significance BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        g.gene_symbol,
        ed.data_type,
        AVG(ed.normalized_count) as mean_expression,
        STDDEV(ed.normalized_count) as std_expression,
        CASE 
            WHEN AVG(ed.normalized_count) > 0 
            THEN STDDEV(ed.normalized_count) / AVG(ed.normalized_count)
            ELSE 0 
        END as cv_expression,
        ed.log2_fold_change,
        ed.p_value,
        ed.significance
    FROM cachexia.expression_data ed
    JOIN cachexia.genes g ON ed.gene_id = g.gene_id
    WHERE ed.study_id = study_id_param
    GROUP BY g.gene_symbol, ed.data_type, ed.log2_fold_change, ed.p_value, ed.significance;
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

COMMENT ON SCHEMA cachexia IS 'CachexiaDB schema for gene expression data storage - CORRIGIDO';
COMMENT ON TABLE cachexia.studies IS 'Studies table - CORRIGIDO: contains study metadata (not individual datasets)';
COMMENT ON TABLE cachexia.expression_data IS 'Unified expression data table - CORRIGIDO: stores DE, RLOG, SMF data together';
COMMENT ON TABLE cachexia.genes IS 'Gene information table';
COMMENT ON TABLE cachexia.samples IS 'Sample metadata table';
COMMENT ON TABLE cachexia.sc_expression IS 'Single-cell RNA-seq expression data';
COMMENT ON TABLE cachexia.pathway_enrichment IS 'Pathway enrichment analysis results';
