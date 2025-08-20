import React, { useState, useEffect, useMemo } from 'react';
import Header from '../../components/ui/Header';
import UMAPVisualization from './components/UMAPVisualization';
import CellMetadataPanel from './components/CellMetadataPanel';
import ViolinPlots from './components/ViolinPlots';
import CellTypeProportions from './components/CellTypeProportions';
import FilterPanel from './components/FilterPanel';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';

const SingleCellAnalysisDashboard = () => {
  // Filter states
  const [selectedCellTypes, setSelectedCellTypes] = useState([]);
  const [selectedCondition, setSelectedCondition] = useState('All');
  const [algorithm, setAlgorithm] = useState('UMAP');
  const [normalization, setNormalization] = useState('LogNormalize');
  
  // Selection states
  const [selectedCells, setSelectedCells] = useState([]);
  const [selectedGene, setSelectedGene] = useState('ACTA1');
  
  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Mock all cells data for metadata panel
  const allCells = React.useMemo(() => {
    const cellTypes = ['Muscle Fiber', 'Satellite Cell', 'Fibroblast', 'Macrophage', 'Endothelial', 'Pericyte'];
    const conditions = ['Control', 'Cachexia'];
    
    return Array.from({ length: 5000 }, (_, i) => {
      const cellType = cellTypes?.[Math.floor(Math.random() * cellTypes?.length)];
      const condition = conditions?.[Math.floor(Math.random() * conditions?.length)];
      
      return {
        id: `cell_${i}`,
        cellType,
        condition,
        cluster: Math.floor(Math.random() * 8) + 1,
        expression: Math.random() * 10,
        genes: Math.floor(Math.random() * 3000) + 1000,
        umis: Math.floor(Math.random() * 8000) + 2000
      };
    });
  }, []);

  // Handle filter reset
  const handleResetFilters = () => {
    setSelectedCellTypes([]);
    setSelectedCondition('All');
    setAlgorithm('UMAP');
    setNormalization('LogNormalize');
    setSelectedCells([]);
  };

  // Handle cell selection from UMAP
  const handleCellSelection = (cells) => {
    setSelectedCells(cells);
  };

  // Handle cell type selection from proportions
  const handleCellTypeSelect = (cellType) => {
    if (selectedCellTypes?.includes(cellType)) {
      setSelectedCellTypes(selectedCellTypes?.filter(ct => ct !== cellType));
    } else {
      setSelectedCellTypes([...selectedCellTypes, cellType]);
    }
  };

  // Handle data export
  const handleExport = () => {
    setIsLoading(true);
    // Simulate export process
    setTimeout(() => {
      setIsLoading(false);
      // Mock download
      const data = {
        selectedCells,
        filters: {
          cellTypes: selectedCellTypes,
          condition: selectedCondition,
          algorithm,
          normalization
        },
        timestamp: new Date()?.toISOString()
      };
      console.log('Exporting data:', data);
    }, 2000);
  };

  // Update timestamp when filters change
  useEffect(() => {
    setLastUpdated(new Date());
  }, [selectedCellTypes, selectedCondition, algorithm, normalization]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto p-6">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-text-primary mb-2">
                  Single Cell Analysis Dashboard
                </h1>
                <p className="text-text-secondary">
                  Explore scRNA-seq data through dimensionality reduction and cell-type specific expression analysis
                </p>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-sm text-text-secondary">Last Updated</p>
                  <p className="text-sm font-medium text-text-primary">
                    {lastUpdated?.toLocaleTimeString()}
                  </p>
                </div>
                <Button
                  variant="default"
                  iconName="Download"
                  iconSize={16}
                  onClick={handleExport}
                  loading={isLoading}
                >
                  Export Analysis
                </Button>
              </div>
            </div>
          </div>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-12 gap-6">
            {/* Filter Panel - Left Sidebar */}
            <div className="col-span-12 lg:col-span-3">
              <FilterPanel
                selectedCellTypes={selectedCellTypes}
                onCellTypesChange={setSelectedCellTypes}
                selectedCondition={selectedCondition}
                onConditionChange={setSelectedCondition}
                algorithm={algorithm}
                onAlgorithmChange={setAlgorithm}
                normalization={normalization}
                onNormalizationChange={setNormalization}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Main Visualization Area */}
            <div className="col-span-12 lg:col-span-9">
              <div className="grid grid-cols-12 gap-6">
                {/* UMAP Visualization */}
                <div className="col-span-12 xl:col-span-8">
                  <UMAPVisualization
                    selectedCellTypes={selectedCellTypes}
                    selectedCondition={selectedCondition}
                    algorithm={algorithm}
                    onCellSelection={handleCellSelection}
                    selectedCells={selectedCells}
                  />
                </div>

                {/* Cell Metadata Panel */}
                <div className="col-span-12 xl:col-span-4">
                  <CellMetadataPanel
                    selectedCells={selectedCells}
                    allCells={allCells}
                    onExport={handleExport}
                  />
                </div>

                {/* Violin Plots - Full Width */}
                <div className="col-span-12">
                  <ViolinPlots
                    selectedCellTypes={selectedCellTypes}
                    selectedCondition={selectedCondition}
                    selectedGene={selectedGene}
                  />
                </div>

                {/* Cell Type Proportions - Full Width */}
                <div className="col-span-12">
                  <CellTypeProportions
                    selectedCondition={selectedCondition}
                    onCellTypeSelect={handleCellTypeSelect}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Analysis Summary */}
          <div className="mt-8 bg-surface border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-text-primary">Analysis Summary</h3>
              <Icon name="Info" size={20} className="text-text-secondary" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="bg-primary/10 rounded-lg p-4 mb-2">
                  <Icon name="Database" size={24} className="text-primary mx-auto" />
                </div>
                <p className="text-2xl font-bold text-text-primary">5,000</p>
                <p className="text-sm text-text-secondary">Total Cells Analyzed</p>
              </div>
              
              <div className="text-center">
                <div className="bg-success/10 rounded-lg p-4 mb-2">
                  <Icon name="Layers" size={24} className="text-success mx-auto" />
                </div>
                <p className="text-2xl font-bold text-text-primary">6</p>
                <p className="text-sm text-text-secondary">Cell Types Identified</p>
              </div>
              
              <div className="text-center">
                <div className="bg-accent/10 rounded-lg p-4 mb-2">
                  <Icon name="TrendingUp" size={24} className="text-accent mx-auto" />
                </div>
                <p className="text-2xl font-bold text-text-primary">2,847</p>
                <p className="text-sm text-text-secondary">Avg Genes per Cell</p>
              </div>
              
              <div className="text-center">
                <div className="bg-warning/10 rounded-lg p-4 mb-2">
                  <Icon name="Activity" size={24} className="text-warning mx-auto" />
                </div>
                <p className="text-2xl font-bold text-text-primary">8</p>
                <p className="text-sm text-text-secondary">Distinct Clusters</p>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-border">
              <p className="text-sm text-text-secondary text-center">
                Analysis performed using {algorithm} dimensionality reduction with {normalization} normalization. 
                {selectedCellTypes?.length > 0 && (
                  <span> Filtered to {selectedCellTypes?.length} cell type{selectedCellTypes?.length > 1 ? 's' : ''}.</span>
                )}
                {selectedCondition !== 'All' && (
                  <span> Showing {selectedCondition} condition only.</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SingleCellAnalysisDashboard;