// Database Service for CachexiaDB
// Connects React frontend to PostgreSQL database

import axios from 'axios';

// Database configuration
const DB_CONFIG = {
  host: process.env.REACT_APP_DB_HOST || 'localhost',
  port: process.env.REACT_APP_DB_PORT || '5432',
  database: process.env.REACT_APP_DB_NAME || 'cachexiadb',
  user: process.env.REACT_APP_DB_USER || 'cachexia_user',
  password: process.env.REACT_APP_DB_PASSWORD || 'cachexia_password_2024'
};

// API base URL (you'll need to create a backend API server)
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor for authentication
apiClient.interceptors.request.use(
  (config) => {
    // Add any authentication headers here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error);
    if (error.response?.status === 401) {
      // Handle unauthorized access
      console.error('Unauthorized access to database');
    }
    return Promise.reject(error);
  }
);

class DatabaseService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  // Cache management
  _getCacheKey(method, params) {
    return `${method}_${JSON.stringify(params)}`;
  }

  _getFromCache(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  _setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  _clearCache() {
    this.cache.clear();
  }

  // Dataset operations
  async getDatasets(filters = {}) {
    const cacheKey = this._getCacheKey('getDatasets', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/datasets', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching datasets:', error);
      throw error;
    }
  }

  async getDatasetById(datasetId) {
    const cacheKey = this._getCacheKey('getDatasetById', { datasetId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get(`/datasets/${datasetId}`);
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching dataset:', error);
      throw error;
    }
  }

  // Gene operations
  async getGenes(filters = {}) {
    const cacheKey = this._getCacheKey('getGenes', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/genes', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching genes:', error);
      throw error;
    }
  }

  async searchGenes(query, limit = 50) {
    const cacheKey = this._getCacheKey('searchGenes', { query, limit });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/genes/search', {
        params: { q: query, limit }
      });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error searching genes:', error);
      throw error;
    }
  }

  // Expression data operations
  async getExpressionData(filters = {}) {
    const cacheKey = this._getCacheKey('getExpressionData', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/expression', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching expression data:', error);
      throw error;
    }
  }

  async getGeneExpression(geneSymbol, datasetId = null) {
    const cacheKey = this._getCacheKey('getGeneExpression', { geneSymbol, datasetId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { gene: geneSymbol };
      if (datasetId) params.dataset_id = datasetId;
      
      const response = await apiClient.get('/expression/gene', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching gene expression:', error);
      throw error;
    }
  }

  async getSampleExpression(sampleId, datasetId = null) {
    const cacheKey = this._getCacheKey('getSampleExpression', { sampleId, datasetId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { sample_id: sampleId };
      if (datasetId) params.dataset_id = datasetId;
      
      const response = await apiClient.get('/expression/sample', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching sample expression:', error);
      throw error;
    }
  }

  // Differential expression operations
  async getDifferentialExpression(filters = {}) {
    const cacheKey = this._getCacheKey('getDifferentialExpression', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/differential-expression', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching differential expression:', error);
      throw error;
    }
  }

  async getDEGs(datasetId, comparison = null, significance = true) {
    const cacheKey = this._getCacheKey('getDEGs', { datasetId, comparison, significance });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { dataset_id: datasetId, significance };
      if (comparison) params.comparison = comparison;
      
      const response = await apiClient.get('/differential-expression/genes', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching DEGs:', error);
      throw error;
    }
  }

  // Sample operations
  async getSamples(filters = {}) {
    const cacheKey = this._getCacheKey('getSamples', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/samples', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching samples:', error);
      throw error;
    }
  }

  // Statistics and analytics
  async getExpressionStats(datasetId, geneSymbol = null) {
    const cacheKey = this._getCacheKey('getExpressionStats', { datasetId, geneSymbol });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { dataset_id: datasetId };
      if (geneSymbol) params.gene = geneSymbol;
      
      const response = await apiClient.get('/expression/stats', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching expression stats:', error);
      throw error;
    }
  }

  async getDatasetSummary(datasetId) {
    const cacheKey = this._getCacheKey('getDatasetSummary', { datasetId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get(`/datasets/${datasetId}/summary`);
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching dataset summary:', error);
      throw error;
    }
  }

  // Pathway enrichment
  async getPathwayEnrichment(datasetId, comparison = null) {
    const cacheKey = this._getCacheKey('getPathwayEnrichment', { datasetId, comparison });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { dataset_id: datasetId };
      if (comparison) params.comparison = comparison;
      
      const response = await apiClient.get('/pathway-enrichment', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching pathway enrichment:', error);
      throw error;
    }
  }

  // Single-cell specific operations
  async getSCExpression(filters = {}) {
    const cacheKey = this._getCacheKey('getSCExpression', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/sc-expression', { params: filters });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching single-cell expression:', error);
      throw error;
    }
  }

  async getCellTypes(datasetId) {
    const cacheKey = this._getCacheKey('getCellTypes', { datasetId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiClient.get('/sc-expression/cell-types', {
        params: { dataset_id: datasetId }
      });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching cell types:', error);
      throw error;
    }
  }

  async getUMAPCoordinates(datasetId, cellType = null) {
    const cacheKey = this._getCacheKey('getUMAPCoordinates', { datasetId, cellType });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const params = { dataset_id: datasetId };
      if (cellType) params.cell_type = cellType;
      
      const response = await apiClient.get('/sc-expression/umap', { params });
      const data = response.data;
      this._setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.error('Error fetching UMAP coordinates:', error);
      throw error;
    }
  }

  // Utility methods
  async getDatabaseInfo() {
    try {
      const response = await apiClient.get('/info');
      return response.data;
    } catch (error) {
      console.error('Error fetching database info:', error);
      throw error;
    }
  }

  async getAvailableFilters() {
    try {
      const response = await apiClient.get('/filters');
      return response.data;
    } catch (error) {
      console.error('Error fetching available filters:', error);
      throw error;
    }
  }

  // Export functionality
  async exportData(filters = {}, format = 'json') {
    try {
      const response = await apiClient.get('/export', {
        params: { ...filters, format },
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }

  // Clear cache
  clearCache() {
    this._clearCache();
  }

  // Health check
  async healthCheck() {
    try {
      const response = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      console.error('Database health check failed:', error);
      return { status: 'error', message: error.message };
    }
  }
}

// Create singleton instance
const databaseService = new DatabaseService();

// Export the service
export default databaseService;

// Export individual methods for convenience
export const {
  getDatasets,
  getDatasetById,
  getGenes,
  searchGenes,
  getExpressionData,
  getGeneExpression,
  getSampleExpression,
  getDifferentialExpression,
  getDEGs,
  getSamples,
  getExpressionStats,
  getDatasetSummary,
  getPathwayEnrichment,
  getSCExpression,
  getCellTypes,
  getUMAPCoordinates,
  getDatabaseInfo,
  getAvailableFilters,
  exportData,
  clearCache,
  healthCheck
} = databaseService;
