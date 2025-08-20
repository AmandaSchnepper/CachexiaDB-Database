/**
 * Database Service for CachexiaDB Frontend - CORRIGIDO
 * Connects to the Node.js/Express backend API
 * CORREÇÃO: Trabalha com estudos unificados (DE + RLOG/SMF do mesmo estudo)
 */

import axios from 'axios';

// API base URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// In-memory cache for performance
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

class DatabaseService {
  constructor() {
    this.cache = cache;
    this.cacheTTL = CACHE_TTL;
  }

  // Cache management
  _getCacheKey(endpoint, params = {}) {
    return `${endpoint}?${JSON.stringify(params)}`;
  }

  _getFromCache(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      return cached.data;
    }
    return null;
  }

  _setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  _clearCache() {
    this.cache.clear();
  }

  // Health check
  async healthCheck() {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }

  // Database info
  async getDatabaseInfo() {
    const cacheKey = this._getCacheKey('info');
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/info');
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get database info:', error);
      throw error;
    }
  }

  // ============================================================================
  // STUDIES ENDPOINTS - CORRIGIDOS
  // ============================================================================

  // Get all studies with filters
  async getStudies(filters = {}) {
    const cacheKey = this._getCacheKey('studies', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/studies', { params: filters });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get studies:', error);
      throw error;
    }
  }

  // Get study by ID
  async getStudy(studyId) {
    const cacheKey = this._getCacheKey(`studies/${studyId}`);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get(`/studies/${studyId}`);
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get study:', error);
      throw error;
    }
  }

  // Get study summary with statistics
  async getStudySummary(studyId) {
    const cacheKey = this._getCacheKey(`studies/${studyId}/summary`);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get(`/studies/${studyId}/summary`);
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get study summary:', error);
      throw error;
    }
  }

  // Get study data types
  async getStudyDataTypes(studyId) {
    const cacheKey = this._getCacheKey(`studies/${studyId}/data-types`);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get(`/studies/${studyId}/data-types`);
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get study data types:', error);
      throw error;
    }
  }

  // ============================================================================
  // GENES ENDPOINTS
  // ============================================================================

  // Get genes with pagination
  async getGenes(limit = 100, offset = 0) {
    const cacheKey = this._getCacheKey('genes', { limit, offset });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/genes', { params: { limit, offset } });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get genes:', error);
      throw error;
    }
  }

  // Search genes
  async searchGenes(query, limit = 50) {
    const cacheKey = this._getCacheKey('genes/search', { q: query, limit });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/genes/search', { params: { q: query, limit } });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to search genes:', error);
      throw error;
    }
  }

  // ============================================================================
  // EXPRESSION DATA ENDPOINTS - CORRIGIDOS
  // ============================================================================

  // Get expression data with filters
  async getExpressionData(filters = {}) {
    const cacheKey = this._getCacheKey('expression', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/expression', { params: filters });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get expression data:', error);
      throw error;
    }
  }

  // Get expression data for a specific gene
  async getGeneExpression(gene, studyId = null) {
    const cacheKey = this._getCacheKey('expression/gene', { gene, study_id: studyId });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/expression/gene', { 
        params: { gene, study_id: studyId } 
      });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get gene expression:', error);
      throw error;
    }
  }

  // Get expression statistics for a study
  async getExpressionStats(studyId, gene = null) {
    const cacheKey = this._getCacheKey('expression/stats', { study_id: studyId, gene });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/expression/stats', { 
        params: { study_id: studyId, gene } 
      });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get expression stats:', error);
      throw error;
    }
  }

  // ============================================================================
  // DIFFERENTIAL EXPRESSION ENDPOINTS - CORRIGIDOS
  // ============================================================================

  // Get differential expression data
  async getDifferentialExpression(filters = {}) {
    const cacheKey = this._getCacheKey('differential-expression', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/differential-expression', { params: filters });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get differential expression:', error);
      throw error;
      throw error;
    }
  }

  // Get significant genes for a study
  async getSignificantGenes(studyId, comparison = null, significance = true) {
    const cacheKey = this._getCacheKey('differential-expression/genes', { 
      study_id: studyId, comparison, significance 
    });
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/differential-expression/genes', { 
        params: { study_id: studyId, comparison, significance } 
      });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get significant genes:', error);
      throw error;
    }
  }

  // ============================================================================
  // SAMPLES ENDPOINTS
  // ============================================================================

  // Get samples with filters
  async getSamples(filters = {}) {
    const cacheKey = this._getCacheKey('samples', filters);
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/samples', { params: filters });
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get samples:', error);
      throw error;
    }
  }

  // ============================================================================
  // UTILITY ENDPOINTS
  // ============================================================================

  // Get available filters
  async getAvailableFilters() {
    const cacheKey = this._getCacheKey('filters');
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await api.get('/filters');
      this._setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get filters:', error);
      throw error;
    }
  }

  // Export data
  async exportData(studyId, format = 'json', dataType = null) {
    try {
      const response = await api.get('/export', { 
        params: { study_id: studyId, format, data_type: dataType },
        responseType: format === 'csv' ? 'blob' : 'json'
      });
      
      if (format === 'csv') {
        // Handle CSV download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `study_${studyId}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        return { success: true, message: 'CSV downloaded successfully' };
      }
      
      return response.data;
    } catch (error) {
      console.error('Failed to export data:', error);
      throw error;
    }
  }

  // ============================================================================
  // CONVENIENCE METHODS FOR FRONTEND COMPONENTS - CORRIGIDOS
  // ============================================================================

  // Get complete study data for visualization
  async getCompleteStudyData(studyId) {
    try {
      const [study, summary, dataTypes] = await Promise.all([
        this.getStudy(studyId),
        this.getStudySummary(studyId),
        this.getStudyDataTypes(studyId)
      ]);

      return {
        study,
        summary,
        dataTypes,
        hasExpressionData: dataTypes.some(dt => ['RLOG', 'SMF', 'TPM', 'FPKM'].includes(dt.data_type)),
        hasDifferentialExpression: dataTypes.some(dt => dt.data_type === 'DE')
      };
    } catch (error) {
      console.error('Failed to get complete study data:', error);
      throw error;
    }
  }

  // Get expression data for plotting (grouped by condition)
  async getExpressionDataForPlotting(studyId, gene = null) {
    try {
      const stats = await this.getExpressionStats(studyId, gene);
      
      // Group by gene and condition for plotting
      const groupedData = {};
      
      stats.forEach(stat => {
        if (!groupedData[stat.gene_symbol]) {
          groupedData[stat.gene_symbol] = {};
        }
        
        if (!groupedData[stat.gene_symbol][stat.condition]) {
          groupedData[stat.gene_symbol][stat.condition] = [];
        }
        
        groupedData[stat.gene_symbol][stat.condition].push({
          data_type: stat.data_type,
          mean_expression: stat.mean_expression,
          std_expression: stat.std_expression,
          sample_count: stat.sample_count
        });
      });
      
      return groupedData;
    } catch (error) {
      console.error('Failed to get expression data for plotting:', error);
      throw error;
    }
  }

  // Get differential expression data for volcano plot
  async getDifferentialExpressionForPlotting(studyId, comparison = null) {
    try {
      const deData = await this.getDifferentialExpression({ 
        study_id: studyId, 
        comparison 
      });
      
      // Prepare data for volcano plot
      return deData.map(gene => ({
        gene_symbol: gene.gene_symbol,
        gene_name: gene.gene_name,
        log2_fold_change: gene.log2_fold_change,
        p_value: gene.p_value,
        adjusted_p_value: gene.adjusted_p_value,
        significance: gene.significance,
        base_mean: gene.base_mean
      }));
    } catch (error) {
      console.error('Failed to get differential expression for plotting:', error);
      throw error;
    }
  }

  // Get studies by technology (for RNA-seq vs Microarray tabs)
  async getStudiesByTechnology(technology) {
    try {
      const studies = await this.getStudies({ technology });
      return studies;
    } catch (error) {
      console.error(`Failed to get ${technology} studies:`, error);
      throw error;
    }
  }

  // Get RNA-seq studies
  async getRNASeqStudies() {
    return this.getStudiesByTechnology('RNA-seq');
  }

  // Get Microarray studies
  async getMicroarrayStudies() {
    return this.getStudiesByTechnology('Microarray');
  }

  // ============================================================================
  // CACHE MANAGEMENT
  // ============================================================================

  // Clear all cache
  clearCache() {
    this._clearCache();
  }

  // Clear specific cache entries
  clearStudyCache(studyId) {
    const patterns = [
      `studies/${studyId}`,
      `studies/${studyId}/summary`,
      `studies/${studyId}/data-types`,
      'expression',
      'differential-expression'
    ];
    
    patterns.forEach(pattern => {
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key);
        }
      }
    });
  }

  // ============================================================================
  // ERROR HANDLING
  // ============================================================================

  // Handle API errors
  _handleError(error) {
    if (error.response) {
      // Server responded with error status
      console.error('API Error:', error.response.data);
      throw new Error(error.response.data.error || 'API request failed');
    } else if (error.request) {
      // Request made but no response
      console.error('Network Error:', error.request);
      throw new Error('Network error - no response from server');
    } else {
      // Something else happened
      console.error('Error:', error.message);
      throw error;
    }
  }
}

// Create and export singleton instance
const databaseService = new DatabaseService();

export default databaseService;
