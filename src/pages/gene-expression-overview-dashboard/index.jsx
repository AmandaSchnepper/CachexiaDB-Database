import React, { useState, useEffect } from 'react';
import Header from '../../components/ui/Header';
import MetricCard from './components/MetricCard';
import DatasetSelector from './components/DatasetSelector';
import GeneSearchBar from './components/GeneSearchBar';
import ExpressionControls from './components/ExpressionControls';
import ExpressionHeatmap from './components/ExpressionHeatmap';
import GeneListSidebar from './components/GeneListSidebar';
import DifferentialExpressionTable from './components/DifferentialExpressionTable';
import databaseService from '../../utils/dataService';

const GeneExpressionOverviewDashboard = () => {
  // State management
  const [selectedStudies, setSelectedStudies] = useState([]);
  const [selectedGenes, setSelectedGenes] = useState([]);
  const [expressionThreshold, setExpressionThreshold] = useState(2.0);
  const [pValueCutoff, setPValueCutoff] = useState(0.05);
  const [fdrCutoff, setFdrCutoff] = useState(0.1);
  const [showOnlySignificant, setShowOnlySignificant] = useState(false);
  const [clusteringMethod, setClusteringMethod] = useState('hierarchical');
  const [isLoading, setIsLoading] = useState(false);
  const [studies, setStudies] = useState([]);
  const [expressionData, setExpressionData] = useState(null);
  const [deData, setDeData] = useState(null);
  const [error, setError] = useState(null);

  // Load studies on component mount
  useEffect(() => {
    const loadStudies = async () => {
      try {
        const allStudies = await databaseService.getStudies();
        setStudies(allStudies);
        if (allStudies.length > 0) {
          setSelectedStudies([allStudies[0].study_id]);
        }
      } catch (error) {
        console.error('Error loading studies:', error);
        setError('Failed to load studies');
      }
    };
    
    loadStudies();
  }, []);

  // Load data when selected studies change
  useEffect(() => {
    if (selectedStudies.length === 0) return;
    
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Load expression data for selected studies
        const expData = await databaseService.getExpressionData({
          studyIds: selectedStudies,
          dataTypes: ['RLOG', 'SMF']
        });
        setExpressionData(expData);
        
        // Load differential expression data
        const diffExpData = await databaseService.getDifferentialExpression({
          studyIds: selectedStudies
        });
        setDeData(diffExpData);
      } catch (error) {
        console.error('Error loading data:', error);
        setError(`Failed to load study data: ${error.message}`);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [selectedStudies]);

  // Calculate KPI data from real data
  const kpiData = [
    {
      title: 'Total Studies',
      value: studies.length.toString(),
      change: '',
      changeType: 'neutral',
      icon: 'Database',
      description: 'Available studies in the database'
    },
    {
      title: 'Total Genes',
      value: expressionData?.totalGenes?.toLocaleString() || '0',
      change: '',
      changeType: 'neutral',
      icon: 'Dna',
      description: 'Unique genes across all studies'
    },
    {
      title: 'Differentially Expressed',
      value: deData?.filter(g => g.p_value <= pValueCutoff)?.length?.toLocaleString() || '0',
      change: '',
      changeType: 'neutral',
      icon: 'TrendingUp',
      description: `Genes with p-value ≤ ${pValueCutoff}`
    },
    {
      title: 'Active Studies',
      value: selectedStudies.length.toString(),
      change: '',
      changeType: 'neutral',
      icon: 'Microscope',
      description: 'Currently selected studies for analysis'
    }
  ];

  // Handle data refresh
  const handleDataRefresh = async () => {
    setIsLoading(true);
    try {
      // Reload current data
      const expData = await databaseService.getExpressionData({
        studyIds: selectedStudies,
        dataTypes: ['RLOG', 'SMF']
      });
      setExpressionData(expData);
      
      const diffExpData = await databaseService.getDifferentialExpression({
        studyIds: selectedStudies
      });
      setDeData(diffExpData);
    } catch (error) {
      console.error('Error refreshing data:', error);
      setError(`Failed to refresh data: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle study selection
  const handleStudySelection = (studyIds) => {
    setSelectedStudies(studyIds);
  };

  // Handle gene selection from various components
  const handleGeneSelect = (gene) => {
    if (Array.isArray(gene)) {
      setSelectedGenes(gene);
    } else {
      const exists = selectedGenes?.find(g => g?.symbol === gene?.symbol);
      if (!exists) {
        setSelectedGenes(prev => [...prev, gene]);
      }
    }
  };

  // Handle adding genes to comparison set
  const handleAddToComparison = (geneSymbols) => {
    const newGenes = geneSymbols?.map(symbol => ({
      symbol,
      name: `${symbol} Gene`,
      type: 'Selected'
    }));
    setSelectedGenes(prev => {
      const existing = prev?.map(g => g?.symbol);
      const filtered = newGenes?.filter(g => !existing?.includes(g?.symbol));
      return [...prev, ...filtered];
    });
  };

  // Error display
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <p className="mt-2 text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">
            Gene Expression Overview Dashboard
          </h1>
          <p className="text-gray-600">
            Comprehensive analysis of gene expression across multiple studies and conditions
          </p>
        </div>

        {/* KPI Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {kpiData.map((kpi, index) => (
            <MetricCard
              key={index}
              title={kpi.title}
              value={kpi.value}
              change={kpi.change}
              changeType={kpi.changeType}
              icon={kpi.icon}
              description={kpi.description}
            />
          ))}
        </div>

        {/* Dataset Selection */}
        <div className="mb-6">
          <DatasetSelector
            studies={studies}
            selectedStudies={selectedStudies}
            onStudySelection={handleStudySelection}
            isLoading={isLoading}
          />
        </div>

        {/* Gene Search and Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
            <GeneSearchBar
              onGeneSearch={handleAddToComparison}
              placeholder="Search for genes (e.g., ACTB, GAPDH, TP53)"
            />
          </div>
          <div>
            <ExpressionControls
              expressionThreshold={expressionThreshold}
              pValueCutoff={pValueCutoff}
              fdrCutoff={fdrCutoff}
              showOnlySignificant={showOnlySignificant}
              clusteringMethod={clusteringMethod}
              onExpressionThresholdChange={setExpressionThreshold}
              onPValueCutoffChange={setPValueCutoff}
              onFdrCutoffChange={setFdrCutoff}
              onShowOnlySignificantChange={setShowOnlySignificant}
              onClusteringMethodChange={setClusteringMethod}
              onRefresh={handleDataRefresh}
              isLoading={isLoading}
            />
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Gene List */}
          <div className="lg:col-span-1">
            <GeneListSidebar
              genes={selectedGenes}
              onGeneSelect={handleGeneSelect}
              onGeneRemove={(geneSymbol) => {
                setSelectedGenes(prev => prev.filter(g => g.symbol !== geneSymbol));
              }}
            />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            {/* Expression Heatmap */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Expression Heatmap</h3>
              <ExpressionHeatmap
                data={expressionData}
                selectedGenes={selectedGenes}
                onGeneSelect={handleGeneSelect}
                clusteringMethod={clusteringMethod}
                expressionThreshold={expressionThreshold}
              />
            </div>

            {/* Differential Expression Table */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Differential Expression Analysis</h3>
              <DifferentialExpressionTable
                data={deData}
                pValueCutoff={pValueCutoff}
                fdrCutoff={fdrCutoff}
                showOnlySignificant={showOnlySignificant}
                onGeneSelect={handleGeneSelect}
                selectedGenes={selectedGenes}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneExpressionOverviewDashboard;