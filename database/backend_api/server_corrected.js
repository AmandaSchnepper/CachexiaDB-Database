const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'cachexiadb',
  user: process.env.DB_USER || 'cachexia_user',
  password: process.env.DB_PASSWORD || 'cachexia_password_2024',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Create database pool
const pool = new Pool(dbConfig);

// Test database connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    
    res.json({
      status: 'healthy',
      timestamp: result.rows[0].now,
      database: 'connected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      database: 'disconnected'
    });
  }
});

// Database info endpoint - CORRIGIDO
app.get('/api/info', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Get database statistics using new schema
    const stats = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM cachexia.studies) as study_count,
        (SELECT COUNT(*) FROM cachexia.genes) as gene_count,
        (SELECT COUNT(*) FROM cachexia.samples) as sample_count,
        (SELECT COUNT(*) FROM cachexia.expression_data WHERE data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')) as expression_count,
        (SELECT COUNT(*) FROM cachexia.expression_data WHERE data_type = 'DE') as de_count
    `);
    
    client.release();
    
    res.json({
      database_name: dbConfig.database,
      host: dbConfig.host,
      port: dbConfig.port,
      statistics: stats.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Studies endpoints - CORRIGIDO
app.get('/api/studies', async (req, res) => {
  try {
    const { technology, organism, tissue, limit = 100, offset = 0 } = req.query;
    
    let query = 'SELECT * FROM cachexia.studies WHERE 1=1';
    const params = [];
    let paramCount = 0;
    
    if (technology) {
      paramCount++;
      query += ` AND technology = $${paramCount}`;
      params.push(technology);
    }
    
    if (organism) {
      paramCount++;
      query += ` AND organism = $${paramCount}`;
      params.push(organism);
    }
    
    if (tissue) {
      paramCount++;
      query += ` AND tissue = $${paramCount}`;
      params.push(tissue);
    }
    
    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/studies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const client = await pool.connect();
    const result = await client.query(
      'SELECT * FROM cachexia.studies WHERE study_id = $1',
      [id]
    );
    client.release();
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Study not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/studies/:id/summary', async (req, res) => {
  try {
    const { id } = req.params;
    
    const client = await pool.connect();
    
    // Get study info
    const studyResult = await client.query(
      'SELECT * FROM cachexia.studies WHERE study_id = $1',
      [id]
    );
    
    if (studyResult.rows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Study not found' });
    }
    
    const study = studyResult.rows[0];
    
    // Get sample count
    const sampleCountResult = await client.query(
      'SELECT COUNT(*) as count FROM cachexia.samples WHERE study_id = $1',
      [id]
    );
    
    // Get gene count for expression data
    const expressionGeneCountResult = await client.query(`
      SELECT COUNT(DISTINCT gene_id) as count 
      FROM cachexia.expression_data 
      WHERE study_id = $1 AND data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')
    `, [id]);
    
    // Get gene count for DE data
    const deGeneCountResult = await client.query(`
      SELECT COUNT(DISTINCT gene_id) as count 
      FROM cachexia.expression_data 
      WHERE study_id = $1 AND data_type = 'DE'
    `, [id]);
    
    // Get condition distribution
    const conditionResult = await client.query(`
      SELECT condition, COUNT(*) as count 
      FROM cachexia.samples 
      WHERE study_id = $1 
      GROUP BY condition
    `, [id]);
    
    // Get data types available
    const dataTypesResult = await client.query(`
      SELECT DISTINCT data_type, COUNT(*) as count
      FROM cachexia.expression_data 
      WHERE study_id = $1
      GROUP BY data_type
    `, [id]);
    
    client.release();
    
    res.json({
      study,
      summary: {
        sample_count: parseInt(sampleCountResult.rows[0].count),
        expression_genes: parseInt(expressionGeneCountResult.rows[0].count),
        de_genes: parseInt(deGeneCountResult.rows[0].count),
        conditions: conditionResult.rows,
        data_types: dataTypesResult.rows
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Genes endpoints
app.get('/api/genes', async (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;
    
    const client = await pool.connect();
    const result = await client.query(
      'SELECT * FROM cachexia.genes ORDER BY gene_symbol LIMIT $1 OFFSET $2',
      [parseInt(limit), parseInt(offset)]
    );
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/genes/search', async (req, res) => {
  try {
    const { q, limit = 50 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Query parameter "q" is required' });
    }
    
    const client = await pool.connect();
    const result = await client.query(
      `SELECT * FROM cachexia.genes 
       WHERE gene_symbol ILIKE $1 OR gene_name ILIKE $1 OR ensembl_id ILIKE $1
       ORDER BY gene_symbol 
       LIMIT $2`,
      [`%${q}%`, parseInt(limit)]
    );
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Expression data endpoints - CORRIGIDO
app.get('/api/expression', async (req, res) => {
  try {
    const { study_id, gene_id, sample_id, data_type, limit = 1000 } = req.query;
    
    let query = `
      SELECT 
        ed.*,
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        st.study_name
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      LEFT JOIN cachexia.samples s ON ed.sample_id = s.sample_id
      JOIN cachexia.studies st ON ed.study_id = st.study_id
      WHERE ed.data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')
    `;
    const params = [];
    let paramCount = 0;
    
    if (study_id) {
      paramCount++;
      query += ` AND ed.study_id = $${paramCount}`;
      params.push(study_id);
    }
    
    if (gene_id) {
      paramCount++;
      query += ` AND ed.gene_id = $${paramCount}`;
      params.push(gene_id);
    }
    
    if (sample_id) {
      paramCount++;
      query += ` AND ed.sample_id = $${paramCount}`;
      params.push(sample_id);
    }
    
    if (data_type) {
      paramCount++;
      query += ` AND ed.data_type = $${paramCount}`;
      params.push(data_type);
    }
    
    query += ` ORDER BY g.gene_symbol LIMIT $${paramCount + 1}`;
    params.push(parseInt(limit));
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/expression/gene', async (req, res) => {
  try {
    const { gene, study_id } = req.query;
    
    if (!gene) {
      return res.status(400).json({ error: 'Gene parameter is required' });
    }
    
    let query = `
      SELECT 
        ed.*,
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        st.study_name
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      LEFT JOIN cachexia.samples s ON ed.sample_id = s.sample_id
      JOIN cachexia.studies st ON ed.study_id = st.study_id
      WHERE g.gene_symbol = $1 AND ed.data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')
    `;
    const params = [gene];
    
    if (study_id) {
      query += ` AND ed.study_id = $2`;
      params.push(study_id);
    }
    
    query += ` ORDER BY st.study_name, s.sample_name`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Differential expression endpoints - CORRIGIDO - BACKEND PROCESSING
app.get('/api/differential-expression', async (req, res) => {
  try {
    const { study_id, comparison, significance } = req.query;
    
    let query = `
      SELECT 
        ed.expression_id,
        ed.study_id,
        ed.sample_id,
        ed.gene_id,
        ed.data_type,
        ed.normalized_count,
        ed.raw_count,
        ed.tpm,
        ed.fpkm,
        ed.log2_fold_change,
        ed.p_value,
        ed.adjusted_p_value,
        ed.base_mean,
        ed.lfc_se,
        ed.statistic,
        ed.significance,
        ed.comparison,
        ed.created_at,
        g.gene_symbol,
        g.gene_name,
        st.study_name
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      JOIN cachexia.studies st ON ed.study_id = st.study_id
      WHERE ed.data_type = 'DE'
        AND ed.log2_fold_change IS NOT NULL 
        AND ed.log2_fold_change::text != 'NA'
        AND ed.log2_fold_change::text != ''
        AND ed.p_value IS NOT NULL 
        AND ed.p_value::text != 'NA'
        AND ed.p_value::text != ''
        AND ed.adjusted_p_value IS NOT NULL 
        AND ed.adjusted_p_value::text != 'NA'
        AND ed.adjusted_p_value::text != ''
        AND g.gene_symbol IS NOT NULL
        AND g.gene_symbol != ''
        AND g.gene_symbol != 'NA'
    `;
    const params = [];
    let paramCount = 0;
    
    if (study_id) {
      paramCount++;
      query += ` AND ed.study_id = $${paramCount}`;
      params.push(study_id);
    }
    
    if (comparison) {
      paramCount++;
      query += ` AND ed.comparison = $${paramCount}`;
      params.push(comparison);
    }
    
    if (significance === 'true') {
      query += ` AND ed.significance = true`;
    }
    
    query += ` ORDER BY g.gene_symbol, ed.adjusted_p_value ASC`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    console.log(`🔍 Backend: Query retornou ${result.rows.length} registros brutos`);
    
    // PROCESSAMENTO NO BACKEND - Limpeza e deduplicação
    const geneMap = new Map(); // Para remover duplicatas por gene_symbol
    
    for (const gene of result.rows) {
      const geneSymbol = gene.gene_symbol;
      
      // Pular genes sem símbolo válido
      if (!geneSymbol || geneSymbol === 'NA' || geneSymbol === '') {
        continue;
      }
      
      // Verificar se já existe um gene com este símbolo
      if (geneMap.has(geneSymbol)) {
        const existingGene = geneMap.get(geneSymbol);
        
        // Manter o gene com menor p-value ajustado (mais significativo)
        if (gene.adjusted_p_value < existingGene.adjusted_p_value) {
          geneMap.set(geneSymbol, gene);
        }
      } else {
        geneMap.set(geneSymbol, gene);
      }
    }
    
    console.log(`🔍 Backend: Após deduplicação: ${geneMap.size} genes únicos`);
    
    // Converter para array e processar dados
    const processedData = Array.from(geneMap.values())
      .filter(gene => {
        // Filtros adicionais para garantir qualidade dos dados
        const log2FC = parseFloat(gene.log2_fold_change);
        const pValue = parseFloat(gene.p_value);
        const adjustedPValue = parseFloat(gene.adjusted_p_value);
        
        return !isNaN(log2FC) && 
               !isNaN(pValue) && 
               !isNaN(adjustedPValue) &&
               isFinite(log2FC) && 
               isFinite(pValue) && 
               isFinite(adjustedPValue) &&
               pValue > 0 && 
               pValue <= 1 &&
               adjustedPValue > 0 && 
               adjustedPValue <= 1;
      })
      .map(gene => ({
        expressionId: gene.expression_id,
        studyId: gene.study_id,
        sampleId: gene.sample_id,
        geneId: gene.gene_id,
        dataType: gene.data_type,
        normalizedCount: gene.normalized_count,
        rawCount: gene.raw_count,
        tpm: gene.tpm,
        fpkm: gene.fpkm,
        log2FoldChange: parseFloat(gene.log2_fold_change),
        pValue: parseFloat(gene.p_value),
        adjustedPValue: parseFloat(gene.adjusted_p_value),
        lfcSe: gene.lfc_se,
        statistic: gene.statistic,
        significance: gene.significance,
        comparison: gene.comparison,
        createdAt: gene.created_at,
        geneSymbol: gene.gene_symbol,
        geneName: gene.gene_name,
        studyName: gene.study_name
      }));
    
    console.log(`🔍 Backend: Dados finais processados: ${processedData.length} genes`);
    console.log(`🔍 Backend: Primeiros 3 genes:`, processedData.slice(0, 3));
    
    res.json(processedData);
  } catch (error) {
    console.error('❌ Backend Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get total count of genes for pagination
app.get('/api/differential-expression/count', async (req, res) => {
  try {
    const { study_id, comparison, significance } = req.query;
    
    let query = `
      SELECT COUNT(DISTINCT g.gene_symbol) as total_genes
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      WHERE ed.data_type = 'DE'
        AND ed.log2_fold_change IS NOT NULL 
        AND ed.log2_fold_change::text != 'NA'
        AND ed.p_value IS NOT NULL 
        AND ed.p_value::text != 'NA'
        AND ed.adjusted_p_value IS NOT NULL 
        AND ed.adjusted_p_value::text != 'NA'
    `;
    const params = [];
    let paramCount = 0;
    
    if (study_id) {
      paramCount++;
      query += ` AND ed.study_id = $${paramCount}`;
      params.push(study_id);
    }
    
    if (comparison) {
      paramCount++;
      query += ` AND ed.comparison = $${paramCount}`;
      params.push(comparison);
    }
    
    if (significance === 'true') {
      query += ` AND ed.significance = true`;
    }
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json({ total_genes: parseInt(result.rows[0].total_genes) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/differential-expression/genes', async (req, res) => {
  try {
    const { study_id, comparison, significance, limit = 100 } = req.query;
    
    let query = `
      SELECT DISTINCT ON (g.gene_symbol)
        ed.expression_id,
        ed.study_id,
        ed.sample_id,
        ed.gene_id,
        ed.data_type,
        ed.normalized_count,
        ed.raw_count,
        ed.tpm,
        ed.fpkm,
        ed.log2_fold_change,
        ed.p_value,
        ed.adjusted_p_value,
        ed.base_mean,
        ed.lfc_se,
        ed.statistic,
        ed.significance,
        ed.comparison,
        ed.created_at,
        g.gene_symbol,
        g.gene_name,
        st.study_name
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      JOIN cachexia.studies st ON ed.study_id = st.study_id
      WHERE ed.data_type = 'DE'
        AND ed.log2_fold_change IS NOT NULL 
        AND ed.log2_fold_change::text != 'NA'
        AND ed.p_value IS NOT NULL 
        AND ed.p_value::text != 'NA'
        AND ed.adjusted_p_value IS NOT NULL 
        AND ed.adjusted_p_value::text != 'NA'
    `;
    const params = [];
    let paramCount = 0;
    
    if (study_id) {
      paramCount++;
      query += ` AND ed.study_id = $${paramCount}`;
      params.push(study_id);
    }
    
    if (comparison) {
      paramCount++;
      query += ` AND ed.comparison = $${paramCount}`;
      params.push(comparison);
    }
    
    if (significance === 'true') {
      query += ` AND ed.significance = true`;
    }
    
    query += ` ORDER BY g.gene_symbol, ed.adjusted_p_value ASC LIMIT $${paramCount + 1}`;
    params.push(parseInt(limit));
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    // PROCESSAMENTO NO BACKEND - Dados já formatados para o frontend
    const processedData = result.rows.map(gene => ({
      expressionId: gene.expression_id,
      studyId: gene.study_id,
      sampleId: gene.sample_id,
      geneId: gene.gene_id,
      dataType: gene.data_type,
      normalizedCount: gene.normalized_count,
      rawCount: gene.raw_count,
      tpm: gene.tpm,
      fpkm: gene.fpkm,
      log2FoldChange: parseFloat(gene.log2_fold_change),
      pValue: parseFloat(gene.p_value),
      adjustedPValue: parseFloat(gene.adjusted_p_value),
      lfcSe: gene.lfc_se,
      statistic: gene.statistic,
      significance: gene.significance,
      comparison: gene.comparison,
      createdAt: gene.created_at,
      geneSymbol: gene.gene_symbol,
      geneName: gene.gene_name,
      studyName: gene.study_name
    }));
    
    res.json(processedData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Samples endpoints
app.get('/api/samples', async (req, res) => {
  try {
    const { study_id, condition, cell_type, limit = 100 } = req.query;
    
    let query = `
      SELECT 
        s.*,
        st.study_name,
        st.technology
      FROM cachexia.samples s
      JOIN cachexia.studies st ON s.study_id = st.study_id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (study_id) {
      paramCount++;
      query += ` AND s.study_id = $${paramCount}`;
      params.push(study_id);
    }
    
    if (condition) {
      paramCount++;
      query += ` AND s.condition = $${paramCount}`;
      params.push(condition);
    }
    
    if (cell_type) {
      paramCount++;
      query += ` AND s.cell_type = $${paramCount}`;
      params.push(cell_type);
    }
    
    query += ` ORDER BY s.sample_name LIMIT $${paramCount + 1}`;
    params.push(parseInt(limit));
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Expression statistics endpoint - CORRIGIDO
app.get('/api/expression/stats', async (req, res) => {
  try {
    const { study_id, gene } = req.query;
    
    if (!study_id) {
      return res.status(400).json({ error: 'Study ID is required' });
    }
    
    let query = `
      SELECT 
        g.gene_symbol,
        s.condition,
        ed.data_type,
        COUNT(*) as sample_count,
        AVG(ed.normalized_count) as mean_expression,
        STDDEV(ed.normalized_count) as std_expression,
        MIN(ed.normalized_count) as min_expression,
        MAX(ed.normalized_count) as max_expression
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      JOIN cachexia.samples s ON ed.sample_id = s.sample_id
      WHERE ed.study_id = $1 AND ed.data_type IN ('RLOG', 'SMF', 'TPM', 'FPKM')
    `;
    const params = [study_id];
    
    if (gene) {
      query += ` AND g.gene_symbol = $2`;
      params.push(gene);
    }
    
    query += ` GROUP BY g.gene_symbol, s.condition, ed.data_type ORDER BY g.gene_symbol, s.condition`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Study data types endpoint - NOVO
app.get('/api/studies/:id/data-types', async (req, res) => {
  try {
    const { id } = req.params;
    
    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT 
        data_type,
        COUNT(*) as record_count,
        COUNT(DISTINCT gene_id) as gene_count
      FROM cachexia.expression_data 
      WHERE study_id = $1
      GROUP BY data_type
      ORDER BY data_type
    `, [id]);
    
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Available filters endpoint - CORRIGIDO
app.get('/api/filters', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Get unique technologies
    const technologies = await client.query(
      'SELECT DISTINCT technology FROM cachexia.studies ORDER BY technology'
    );
    
    // Get unique organisms
    const organisms = await client.query(
      'SELECT DISTINCT organism FROM cachexia.studies ORDER BY organism'
    );
    
    // Get unique tissues
    const tissues = await client.query(
      'SELECT DISTINCT tissue FROM cachexia.studies WHERE tissue IS NOT NULL ORDER BY tissue'
    );
    
    // Get unique conditions
    const conditions = await client.query(
      'SELECT DISTINCT condition FROM cachexia.samples WHERE condition IS NOT NULL ORDER BY condition'
    );
    
    // Get unique data types
    const dataTypes = await client.query(
      'SELECT DISTINCT data_type FROM cachexia.expression_data ORDER BY data_type'
    );
    
    client.release();
    
    res.json({
      technologies: technologies.rows.map(r => r.technology),
      organisms: organisms.rows.map(r => r.organism),
      tissues: tissues.rows.map(r => r.tissue),
      conditions: conditions.rows.map(r => r.condition),
      data_types: dataTypes.rows.map(r => r.data_type)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export endpoint - CORRIGIDO
app.get('/api/export', async (req, res) => {
  try {
    const { study_id, format = 'json', data_type } = req.query;
    
    if (!study_id) {
      return res.status(400).json({ error: 'Study ID is required' });
    }
    
    const client = await pool.connect();
    
    let query = `
      SELECT 
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        ed.normalized_count,
        ed.data_type,
        st.study_name
      FROM cachexia.expression_data ed
      JOIN cachexia.genes g ON ed.gene_id = g.gene_id
      LEFT JOIN cachexia.samples s ON ed.sample_id = s.sample_id
      JOIN cachexia.studies st ON ed.study_id = st.study_id
      WHERE ed.study_id = $1
    `;
    
    const params = [study_id];
    
    if (data_type) {
      query += ` AND ed.data_type = $2`;
      params.push(data_type);
    }
    
    query += ` ORDER BY g.gene_symbol, s.sample_name`;
    
    const result = await client.query(query, params);
    client.release();
    
    if (format === 'csv') {
      const csv = result.rows.map(row => 
        `${row.gene_symbol},${row.gene_name},${row.sample_name || 'N/A'},${row.condition || 'N/A'},${row.normalized_count || 'N/A'},${row.data_type},${row.study_name}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=study_${study_id}.csv`);
      res.send(`gene_symbol,gene_name,sample_name,condition,normalized_count,data_type,study_name\n${csv}`);
    } else {
      res.json(result.rows);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`CachexiaDB API server (CORRIGIDO) running on port ${PORT}`);
  console.log(`Database: ${dbConfig.database} on ${dbConfig.host}:${dbConfig.port}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  pool.end();
  process.exit(0);
});

module.exports = app;
