import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import VolcanoPlot from './components/VolcanoPlot';
import MAPlot from './components/MAPlot';
import GeneRankingPanel from './components/GeneRankingPanel';
import PathwayEnrichment from './components/PathwayEnrichment';
import ControlBar from './components/ControlBar';
import databaseService from '../../utils/dataService';

const DifferentialExpressionAnalysisDashboard = () => {
  const navigate = useNavigate();
  const [studies, setStudies] = useState([]);
  const [selectedStudy, setSelectedStudy] = useState(null);
  const [differentialExpressionData, setDifferentialExpressionData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedGenes, setSelectedGenes] = useState([]);
  const [highlightedGene, setHighlightedGene] = useState(null);
  
  // Filtros otimizados
  const [filters, setFilters] = useState({
    pValueThreshold: 0.05,
    foldChangeThreshold: 1.5,
    significance: false
  });

  // Memoized filtered data para evitar recálculos desnecessários
  const processedData = useMemo(() => {
    if (!differentialExpressionData.length) return [];
    
    // Aplicar filtros de forma otimizada
    return differentialExpressionData.filter(gene => {
      const meetsPValue = gene.pValue <= filters.pValueThreshold;
      const meetsFoldChange = Math.abs(gene.log2FoldChange) >= filters.foldChangeThreshold;
      const meetsSignificance = filters.significance ? gene.significance : true;
      
      return meetsPValue && meetsFoldChange && meetsSignificance;
    });
  }, [differentialExpressionData, filters]);

  // Carregar estudos de forma otimizada
  useEffect(() => {
    const loadStudies = async () => {
      try {
        setLoading(true);
        const [rnaseqStudies, microarrayStudies] = await Promise.all([
          databaseService.getRNASeqStudies(),
          databaseService.getMicroarrayStudies()
        ]);
        
        const allStudies = [...rnaseqStudies, ...microarrayStudies];
        setStudies(allStudies);
        
        if (allStudies.length > 0) {
          setSelectedStudy(allStudies[0]);
        }
      } catch (error) {
        setError('Failed to load studies');
        console.error('Error loading studies:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStudies();
  }, []);

  // Carregar dados de expressão diferencial com otimizações
  useEffect(() => {
    if (!selectedStudy) return;

    const loadDifferentialExpression = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Mostrar indicador de carregamento para datasets grandes
        if (selectedStudy.study_type === 'Microarray') {
          console.log(`Carregando dados de microarray para: ${selectedStudy.study_name}`);
        }
        
        const data = await databaseService.getDifferentialExpression({
          study_id: selectedStudy.study_id
        });
        
        setDifferentialExpressionData(data);
        console.log(`Carregados ${data.length} genes para ${selectedStudy.study_name}`);
        
      } catch (error) {
        setError('Failed to load differential expression data');
        console.error('Error loading differential expression:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDifferentialExpression();
  }, [selectedStudy]);

  // Atualizar dados filtrados quando os filtros mudarem
  useEffect(() => {
    setFilteredData(processedData);
  }, [processedData]);

  // Handlers otimizados com useCallback
  const handleStudyChange = useCallback((study) => {
    setSelectedStudy(study);
    setDifferentialExpressionData([]);
    setFilteredData([]);
    setSelectedGenes([]);
    setHighlightedGene(null);
  }, []);

  const handleFilterChange = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const handleGeneSelect = useCallback((geneSymbol) => {
    setSelectedGenes(prev => {
      if (prev.includes(geneSymbol)) {
        return prev.filter(g => g !== geneSymbol);
      } else {
        return [...prev, geneSymbol];
      }
    });
  }, []);

  const handleGeneHighlight = useCallback((geneSymbol) => {
    setHighlightedGene(geneSymbol);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedGenes([]);
    setHighlightedGene(null);
  }, []);

  // Renderização condicional para melhor performance
  if (loading && !differentialExpressionData.length) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-text-secondary">Carregando estudos...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <Icon name="AlertCircle" size={48} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-red-800 mb-2">Erro ao Carregar Dados</h2>
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Tentar Novamente</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button 
                variant="ghost" 
                size="sm" 
                iconName="ArrowLeft" 
                onClick={() => navigate('/')}
              />
              <Icon name="TrendingUp" size={24} className="text-primary" />
              <h1 className="text-2xl font-bold text-text-primary">
                Differential Expression Analysis Dashboard
              </h1>
            </div>
            
            {selectedStudy && (
              <div className="text-right">
                <p className="text-sm text-text-secondary">Estudo Selecionado</p>
                <p className="font-medium text-text-primary">{selectedStudy.study_name}</p>
                <p className="text-xs text-text-tertiary">
                  {selectedStudy.study_type} • {differentialExpressionData.length.toLocaleString()} genes
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Control Bar */}
        <ControlBar
          studies={studies}
          selectedStudy={selectedStudy}
          onStudyChange={handleStudyChange}
          filters={filters}
          onFilterChange={handleFilterChange}
          loading={loading}
          dataCount={differentialExpressionData.length}
          filteredCount={filteredData.length}
        />

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Left Column - Volcano Plot */}
          <div className="lg:col-span-2">
            <VolcanoPlot
              data={filteredData}
              pValueThreshold={filters.pValueThreshold}
              foldChangeThreshold={filters.foldChangeThreshold}
              selectedGenes={selectedGenes}
              onGeneSelect={handleGeneSelect}
              onGeneHighlight={handleGeneHighlight}
            />
          </div>

          {/* Right Column - Gene Ranking & Controls */}
          <div className="space-y-6">
            <GeneRankingPanel
              data={filteredData}
              selectedGenes={selectedGenes}
              onGeneSelect={handleGeneSelect}
              onClearSelection={handleClearSelection}
              loading={loading}
            />
            
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-text-primary">Ações Rápidas</h3>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  iconName="RotateCcw"
                  onClick={handleClearSelection}
                >
                  Limpar Seleção
                </Button>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Genes Selecionados:</span>
                  <span className="font-medium text-text-primary">{selectedGenes.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Total Filtrado:</span>
                  <span className="font-medium text-text-primary">{filteredData.length.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Total do Estudo:</span>
                  <span className="font-medium text-text-primary">{differentialExpressionData.length.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Plots */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <MAPlot data={filteredData} />
          <PathwayEnrichment data={filteredData} />
        </div>
      </div>
    </div>
  );
};

export default DifferentialExpressionAnalysisDashboard;