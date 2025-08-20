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
  max: 20, // Maximum number of clients in the pool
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

// Database info endpoint
app.get('/api/info', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Get database statistics
    const stats = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM cachexia.datasets) as dataset_count,
        (SELECT COUNT(*) FROM cachexia.genes) as gene_count,
        (SELECT COUNT(*) FROM cachexia.samples) as sample_count,
        (SELECT COUNT(*) FROM cachexia.rna_expression) as rna_expression_count,
        (SELECT COUNT(*) FROM cachexia.microarray_expression) as microarray_expression_count,
        (SELECT COUNT(*) FROM cachexia.differential_expression) as de_count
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

// Datasets endpoints
app.get('/api/datasets', async (req, res) => {
  try {
    const { technology, organism, tissue, limit = 100, offset = 0 } = req.query;
    
    let query = 'SELECT * FROM cachexia.datasets WHERE 1=1';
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

app.get('/api/datasets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const client = await pool.connect();
    const result = await client.query(
      'SELECT * FROM cachexia.datasets WHERE dataset_id = $1',
      [id]
    );
    client.release();
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dataset not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/datasets/:id/summary', async (req, res) => {
  try {
    const { id } = req.params;
    
    const client = await pool.connect();
    
    // Get dataset info
    const datasetResult = await client.query(
      'SELECT * FROM cachexia.datasets WHERE dataset_id = $1',
      [id]
    );
    
    if (datasetResult.rows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Dataset not found' });
    }
    
    const dataset = datasetResult.rows[0];
    
    // Get sample count
    const sampleCountResult = await client.query(
      'SELECT COUNT(*) as count FROM cachexia.samples WHERE dataset_id = $1',
      [id]
    );
    
    // Get gene count
    const geneCountResult = await client.query(`
      SELECT COUNT(DISTINCT gene_id) as count 
      FROM cachexia.rna_expression 
      WHERE dataset_id = $1
    `, [id]);
    
    // Get condition distribution
    const conditionResult = await client.query(`
      SELECT condition, COUNT(*) as count 
      FROM cachexia.samples 
      WHERE dataset_id = $1 
      GROUP BY condition
    `, [id]);
    
    client.release();
    
    res.json({
      dataset,
      summary: {
        sample_count: parseInt(sampleCountResult.rows[0].count),
        gene_count: parseInt(geneCountResult.rows[0].count),
        conditions: conditionResult.rows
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

// Expression data endpoints
app.get('/api/expression', async (req, res) => {
  try {
    const { dataset_id, gene_id, sample_id, limit = 1000 } = req.query;
    
    let query = `
      SELECT 
        re.*,
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        d.dataset_name
      FROM cachexia.rna_expression re
      JOIN cachexia.genes g ON re.gene_id = g.gene_id
      JOIN cachexia.samples s ON re.sample_id = s.sample_id
      JOIN cachexia.datasets d ON re.dataset_id = d.dataset_id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (dataset_id) {
      paramCount++;
      query += ` AND re.dataset_id = $${paramCount}`;
      params.push(dataset_id);
    }
    
    if (gene_id) {
      paramCount++;
      query += ` AND re.gene_id = $${paramCount}`;
      params.push(gene_id);
    }
    
    if (sample_id) {
      paramCount++;
      query += ` AND re.sample_id = $${paramCount}`;
      params.push(sample_id);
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
    const { gene, dataset_id } = req.query;
    
    if (!gene) {
      return res.status(400).json({ error: 'Gene parameter is required' });
    }
    
    let query = `
      SELECT 
        re.*,
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        d.dataset_name
      FROM cachexia.rna_expression re
      JOIN cachexia.genes g ON re.gene_id = g.gene_id
      JOIN cachexia.samples s ON re.sample_id = s.sample_id
      JOIN cachexia.datasets d ON re.dataset_id = d.dataset_id
      WHERE g.gene_symbol = $1
    `;
    const params = [gene];
    
    if (dataset_id) {
      query += ` AND re.dataset_id = $2`;
      params.push(dataset_id);
    }
    
    query += ` ORDER BY s.sample_name`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Differential expression endpoints
app.get('/api/differential-expression', async (req, res) => {
  try {
    const { dataset_id, comparison, significance, limit = 1000 } = req.query;
    
    let query = `
      SELECT 
        de.*,
        g.gene_symbol,
        g.gene_name,
        d.dataset_name
      FROM cachexia.differential_expression de
      JOIN cachexia.genes g ON de.gene_id = g.gene_id
      JOIN cachexia.datasets d ON de.dataset_id = d.dataset_id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (dataset_id) {
      paramCount++;
      query += ` AND de.dataset_id = $${paramCount}`;
      params.push(dataset_id);
    }
    
    if (comparison) {
      paramCount++;
      query += ` AND de.comparison = $${paramCount}`;
      params.push(comparison);
    }
    
    if (significance === 'true') {
      query += ` AND de.significance = true`;
    }
    
    query += ` ORDER BY de.adjusted_p_value ASC LIMIT $${paramCount + 1}`;
    params.push(parseInt(limit));
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/differential-expression/genes', async (req, res) => {
  try {
    const { dataset_id, comparison, significance = 'true' } = req.query;
    
    if (!dataset_id) {
      return res.status(400).json({ error: 'Dataset ID is required' });
    }
    
    let query = `
      SELECT 
        de.*,
        g.gene_symbol,
        g.gene_name
      FROM cachexia.differential_expression de
      JOIN cachexia.genes g ON de.gene_id = g.gene_id
      WHERE de.dataset_id = $1
    `;
    const params = [dataset_id];
    
    if (comparison) {
      query += ` AND de.comparison = $2`;
      params.push(comparison);
    }
    
    if (significance === 'true') {
      query += ` AND de.significance = true`;
    }
    
    query += ` ORDER BY de.adjusted_p_value ASC`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Samples endpoints
app.get('/api/samples', async (req, res) => {
  try {
    const { dataset_id, condition, cell_type, limit = 100 } = req.query;
    
    let query = `
      SELECT 
        s.*,
        d.dataset_name,
        d.technology
      FROM cachexia.samples s
      JOIN cachexia.datasets d ON s.dataset_id = d.dataset_id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (dataset_id) {
      paramCount++;
      query += ` AND s.dataset_id = $${paramCount}`;
      params.push(dataset_id);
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

// Expression statistics endpoint
app.get('/api/expression/stats', async (req, res) => {
  try {
    const { dataset_id, gene } = req.query;
    
    if (!dataset_id) {
      return res.status(400).json({ error: 'Dataset ID is required' });
    }
    
    let query = `
      SELECT 
        g.gene_symbol,
        s.condition,
        COUNT(*) as sample_count,
        AVG(re.normalized_count) as mean_expression,
        STDDEV(re.normalized_count) as std_expression,
        MIN(re.normalized_count) as min_expression,
        MAX(re.normalized_count) as max_expression
      FROM cachexia.rna_expression re
      JOIN cachexia.genes g ON re.gene_id = g.gene_id
      JOIN cachexia.samples s ON re.sample_id = s.sample_id
      WHERE re.dataset_id = $1
    `;
    const params = [dataset_id];
    
    if (gene) {
      query += ` AND g.gene_symbol = $2`;
      params.push(gene);
    }
    
    query += ` GROUP BY g.gene_symbol, s.condition ORDER BY g.gene_symbol, s.condition`;
    
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Available filters endpoint
app.get('/api/filters', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Get unique technologies
    const technologies = await client.query(
      'SELECT DISTINCT technology FROM cachexia.datasets ORDER BY technology'
    );
    
    // Get unique organisms
    const organisms = await client.query(
      'SELECT DISTINCT organism FROM cachexia.datasets ORDER BY organism'
    );
    
    // Get unique tissues
    const tissues = await client.query(
      'SELECT DISTINCT tissue FROM cachexia.datasets WHERE tissue IS NOT NULL ORDER BY tissue'
    );
    
    // Get unique conditions
    const conditions = await client.query(
      'SELECT DISTINCT condition FROM cachexia.samples WHERE condition IS NOT NULL ORDER BY condition'
    );
    
    client.release();
    
    res.json({
      technologies: technologies.rows.map(r => r.technology),
      organisms: organisms.rows.map(r => r.organism),
      tissues: tissues.rows.map(r => r.tissue),
      conditions: conditions.rows.map(r => r.condition)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export endpoint
app.get('/api/export', async (req, res) => {
  try {
    const { dataset_id, format = 'json' } = req.query;
    
    if (!dataset_id) {
      return res.status(400).json({ error: 'Dataset ID is required' });
    }
    
    const client = await pool.connect();
    
    const query = `
      SELECT 
        g.gene_symbol,
        g.gene_name,
        s.sample_name,
        s.condition,
        re.normalized_count,
        d.dataset_name
      FROM cachexia.rna_expression re
      JOIN cachexia.genes g ON re.gene_id = g.gene_id
      JOIN cachexia.samples s ON re.sample_id = s.sample_id
      JOIN cachexia.datasets d ON re.dataset_id = d.dataset_id
      WHERE re.dataset_id = $1
      ORDER BY g.gene_symbol, s.sample_name
    `;
    
    const result = await client.query(query, [dataset_id]);
    client.release();
    
    if (format === 'csv') {
      const csv = result.rows.map(row => 
        `${row.gene_symbol},${row.gene_name},${row.sample_name},${row.condition},${row.normalized_count},${row.dataset_name}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=dataset_${dataset_id}.csv`);
      res.send(`gene_symbol,gene_name,sample_name,condition,normalized_count,dataset_name\n${csv}`);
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
  console.log(`CachexiaDB API server running on port ${PORT}`);
  console.log(`Database: ${dbConfig.database} on ${dbConfig.host}:${dbConfig.port}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  pool.end();
  process.exit(0);
});

module.exports = app;
