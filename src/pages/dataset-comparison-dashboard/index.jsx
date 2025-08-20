import React, { useState, useEffect } from 'react';
import Header from '../../components/ui/Header';
import DatasetSelector from './components/DatasetSelector';
import CorrelationHeatmap from './components/CorrelationHeatmap';
import PCAPlot from './components/PCAPlot';
import ExpressionCorrelationScatter from './components/ExpressionCorrelationScatter';
import QualityMetricsDashboard from './components/QualityMetricsDashboard';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';

const DatasetComparisonDashboard = () => {
  const [selectedDatasets, setSelectedDatasets] = useState(['dataset_1', 'dataset_2']);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Mock datasets data
  const availableDatasets = [
    {
      id: 'dataset_1',
      name: 'Cachexia_Study_A',
      type: 'RNA-seq',
      batch: 'Batch_A',
      condition: 'Cachexia',
      samples: 45,
      genes: 18500,
      sequencing_date: '2024-06-15',
      quality_score: 0.87
    },
    {
      id: 'dataset_2',
      name: 'Cachexia_Study_B',
      type: 'scRNA-seq',
      batch: 'Batch_B',
      condition: 'Control',
      samples: 32,
      genes: 16200,
      sequencing_date: '2024-07-02',
      quality_score: 0.92
    },
    {
      id: 'dataset_3',
      name: 'Muscle_Wasting_C',
      type: 'RNA-seq',
      batch: 'Batch_C',
      condition: 'Treatment',
      samples: 28,
      genes: 19100,
      sequencing_date: '2024-07-20',
      quality_score: 0.78
    },
    {
      id: 'dataset_4',
      name: 'Control_Study_D',
      type: 'scRNA-seq',
      batch: 'Batch_D',
      condition: 'Control',
      samples: 38,
      genes: 17800,
      sequencing_date: '2024-08-05',
      quality_score: 0.85
    }
  ];

  const handleDatasetChange = (newSelectedDatasets) => {
    setIsLoading(true);
    setSelectedDatasets(newSelectedDatasets);
    
    // Simulate data loading
    setTimeout(() => {
      setIsLoading(false);
      setLastUpdated(new Date());
    }, 1000);
  };

  const handleRefreshData = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setLastUpdated(new Date());
    }, 1500);
  };

  const handleExportReport = () => {
    console.log('Exporting cross-study validation report...');
  };

  useEffect(() => {
    // Simulate initial data loading
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 800);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-semibold text-text-primary mb-2">
                Dataset Comparison Dashboard
              </h1>
              <p className="text-text-secondary">
                Cross-study validation and batch effect monitoring across RNA-seq and scRNA-seq experiments
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-sm text-text-secondary">
                Last updated: {lastUpdated?.toLocaleTimeString()}
              </div>
              <Button
                variant="outline"
                size="sm"
                iconName="RefreshCw"
                onClick={handleRefreshData}
                loading={isLoading}
              >
                Refresh
              </Button>
              <Button
                variant="default"
                size="sm"
                iconName="Download"
                onClick={handleExportReport}
              >
                Export Report
              </Button>
            </div>
          </div>

          {/* Dataset Selection */}
          <div className="mb-8">
            <DatasetSelector
              selectedDatasets={selectedDatasets}
              onDatasetChange={handleDatasetChange}
              availableDatasets={availableDatasets}
            />
          </div>

          {isLoading && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-card rounded-lg p-6 flex items-center space-x-3">
                <Icon name="Loader2" size={24} className="text-primary animate-spin" />
                <span className="text-text-primary">Loading comparison data...</span>
              </div>
            </div>
          )}

          {/* Main Comparison Grid */}
          <div className="space-y-8 mb-8">
            {/* Correlation Heatmap */}
            <div>
              <CorrelationHeatmap
                selectedDatasets={selectedDatasets}
                datasets={availableDatasets}
              />
            </div>

            {/* PCA Plot */}
            <div>
              <PCAPlot
                selectedDatasets={selectedDatasets}
                datasets={availableDatasets}
              />
            </div>
          </div>

          {/* Expression Correlation Scatter */}
          <div className="mb-8">
            <ExpressionCorrelationScatter
              selectedDatasets={selectedDatasets}
              datasets={availableDatasets}
            />
          </div>

          {/* Quality Metrics Dashboard */}
          <div className="mb-8">
            <QualityMetricsDashboard
              selectedDatasets={selectedDatasets}
              datasets={availableDatasets}
            />
          </div>

          {/* Summary Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Icon name="Database" size={20} className="text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">Active Datasets</h3>
                  <p className="text-sm text-text-secondary">Currently selected</p>
                </div>
              </div>
              <div className="text-3xl font-bold text-text-primary mb-2">
                {selectedDatasets?.length}
              </div>
              <div className="text-sm text-text-secondary">
                of {availableDatasets?.length} available
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Icon name="Users" size={20} className="text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">Total Samples</h3>
                  <p className="text-sm text-text-secondary">Across selected datasets</p>
                </div>
              </div>
              <div className="text-3xl font-bold text-text-primary mb-2">
                {availableDatasets?.filter(d => selectedDatasets?.includes(d?.id))?.reduce((sum, d) => sum + d?.samples, 0)}
              </div>
              <div className="text-sm text-text-secondary">
                samples analyzed
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Icon name="GitBranch" size={20} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">Batch Groups</h3>
                  <p className="text-sm text-text-secondary">Unique batches</p>
                </div>
              </div>
              <div className="text-3xl font-bold text-text-primary mb-2">
                {new Set(availableDatasets
                  .filter(d => selectedDatasets.includes(d.id))
                  .map(d => d.batch))?.size}
              </div>
              <div className="text-sm text-text-secondary">
                batch effects monitored
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Icon name="TrendingUp" size={20} className="text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">Avg Quality</h3>
                  <p className="text-sm text-text-secondary">Dataset quality score</p>
                </div>
              </div>
              <div className="text-3xl font-bold text-text-primary mb-2">
                {selectedDatasets?.length > 0 ? (
                  (availableDatasets?.filter(d => selectedDatasets?.includes(d?.id))?.reduce((sum, d) => sum + d?.quality_score, 0) / selectedDatasets?.length)?.toFixed(2)
                ) : '0.00'}
              </div>
              <div className="text-sm text-text-secondary">
                quality index
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DatasetComparisonDashboard;