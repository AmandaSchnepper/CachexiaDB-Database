import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const QualityMetricsDashboard = ({ selectedDatasets, datasets }) => {
  const [activeMetric, setActiveMetric] = useState('sequencing_depth');
  const [showAlerts, setShowAlerts] = useState(true);

  const metricOptions = [
    { id: 'sequencing_depth', label: 'Sequencing Depth', icon: 'BarChart3' },
    { id: 'gene_detection', label: 'Gene Detection Rate', icon: 'Target' },
    { id: 'technical_replicates', label: 'Technical Replicates', icon: 'Copy' },
    { id: 'batch_effects', label: 'Batch Effects', icon: 'AlertTriangle' }
  ];

  // Generate mock quality metrics data
  const qualityData = useMemo(() => {
    const filteredDatasets = datasets?.filter(d => selectedDatasets?.includes(d?.id));
    
    return filteredDatasets?.map(dataset => {
      const baseQuality = 0.7 + Math.random() * 0.25;
      
      return {
        id: dataset?.id,
        name: dataset?.name,
        type: dataset?.type,
        batch: dataset?.batch,
        samples: dataset?.samples,
        sequencing_depth: {
          mean: Math.round((15 + Math.random() * 20) * 1000000),
          median: Math.round((12 + Math.random() * 18) * 1000000),
          std: Math.round((3 + Math.random() * 5) * 1000000),
          quality: baseQuality > 0.8 ? 'High' : baseQuality > 0.6 ? 'Medium' : 'Low'
        },
        gene_detection: {
          detected_genes: Math.round(15000 + Math.random() * 5000),
          total_genes: 20000,
          detection_rate: baseQuality * 0.9 + 0.05,
          quality: baseQuality > 0.8 ? 'High' : baseQuality > 0.6 ? 'Medium' : 'Low'
        },
        technical_replicates: {
          correlation: baseQuality * 0.95 + 0.05,
          cv: (1 - baseQuality) * 0.3 + 0.05,
          quality: baseQuality > 0.8 ? 'High' : baseQuality > 0.6 ? 'Medium' : 'Low'
        },
        batch_effects: {
          pca_separation: Math.random() * 0.4 + 0.1,
          batch_correlation: Math.random() * 0.3 + 0.1,
          quality: Math.random() > 0.7 ? 'Low' : Math.random() > 0.4 ? 'Medium' : 'High'
        },
        alerts: Math.random() > 0.7 ? [
          Math.random() > 0.5 ? 'Low sequencing depth detected' : 'Potential batch effect identified',
          Math.random() > 0.5 ? 'High coefficient of variation' : 'Low gene detection rate'
        ]?.slice(0, Math.floor(Math.random() * 2) + 1) : []
      };
    });
  }, [selectedDatasets, datasets]);

  const getQualityColor = (quality) => {
    switch (quality) {
      case 'High': return 'text-green-600 bg-green-50 border-green-200';
      case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'Low': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000)?.toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000)?.toFixed(1)}K`;
    return num?.toString();
  };

  const renderMetricContent = () => {
    if (qualityData?.length === 0) {
      return (
        <div className="text-center py-8">
          <Icon name="Database" size={48} className="text-text-secondary mx-auto mb-4" />
          <p className="text-text-secondary">No datasets selected for quality analysis</p>
        </div>
      );
    }

    switch (activeMetric) {
      case 'sequencing_depth':
        return (
          <div className="space-y-4">
            {qualityData?.map(dataset => (
              <div key={dataset?.id} className="border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-text-primary">{dataset?.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${getQualityColor(dataset?.sequencing_depth?.quality)}`}>
                    {dataset?.sequencing_depth?.quality}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-text-secondary">Mean:</span>
                    <div className="font-medium text-text-primary">{formatNumber(dataset?.sequencing_depth?.mean)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">Median:</span>
                    <div className="font-medium text-text-primary">{formatNumber(dataset?.sequencing_depth?.median)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">Std Dev:</span>
                    <div className="font-medium text-text-primary">{formatNumber(dataset?.sequencing_depth?.std)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'gene_detection':
        return (
          <div className="space-y-4">
            {qualityData?.map(dataset => (
              <div key={dataset?.id} className="border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-text-primary">{dataset?.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${getQualityColor(dataset?.gene_detection?.quality)}`}>
                    {dataset?.gene_detection?.quality}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-text-secondary">Detected:</span>
                    <div className="font-medium text-text-primary">{formatNumber(dataset?.gene_detection?.detected_genes)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">Total:</span>
                    <div className="font-medium text-text-primary">{formatNumber(dataset?.gene_detection?.total_genes)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">Rate:</span>
                    <div className="font-medium text-text-primary">{(dataset?.gene_detection?.detection_rate * 100)?.toFixed(1)}%</div>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full" 
                      style={{ width: `${dataset?.gene_detection?.detection_rate * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'technical_replicates':
        return (
          <div className="space-y-4">
            {qualityData?.map(dataset => (
              <div key={dataset?.id} className="border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-text-primary">{dataset?.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${getQualityColor(dataset?.technical_replicates?.quality)}`}>
                    {dataset?.technical_replicates?.quality}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-text-secondary">Correlation:</span>
                    <div className="font-medium text-text-primary">{dataset?.technical_replicates?.correlation?.toFixed(3)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">CV:</span>
                    <div className="font-medium text-text-primary">{(dataset?.technical_replicates?.cv * 100)?.toFixed(1)}%</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'batch_effects':
        return (
          <div className="space-y-4">
            {qualityData?.map(dataset => (
              <div key={dataset?.id} className="border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-text-primary">{dataset?.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${getQualityColor(dataset?.batch_effects?.quality)}`}>
                    {dataset?.batch_effects?.quality}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-text-secondary">PCA Separation:</span>
                    <div className="font-medium text-text-primary">{dataset?.batch_effects?.pca_separation?.toFixed(3)}</div>
                  </div>
                  <div>
                    <span className="text-text-secondary">Batch Correlation:</span>
                    <div className="font-medium text-text-primary">{dataset?.batch_effects?.batch_correlation?.toFixed(3)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  const totalAlerts = qualityData?.reduce((sum, dataset) => sum + dataset?.alerts?.length, 0);

  if (selectedDatasets?.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg p-8">
        <div className="text-center">
          <Icon name="Activity" size={48} className="text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-text-primary mb-2">No Datasets Selected</h3>
          <p className="text-text-secondary">Select datasets to view quality metrics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Icon name="Activity" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Quality Metrics Dashboard</h3>
        </div>
        <div className="flex items-center space-x-2">
          {totalAlerts > 0 && (
            <Button
              variant={showAlerts ? "destructive" : "outline"}
              size="sm"
              iconName="AlertTriangle"
              onClick={() => setShowAlerts(!showAlerts)}
            >
              {totalAlerts} Alerts
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
          >
            Export Report
          </Button>
        </div>
      </div>
      {showAlerts && totalAlerts > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2 mb-3">
            <Icon name="AlertTriangle" size={16} className="text-red-600" />
            <h4 className="font-medium text-red-800">Quality Alerts</h4>
          </div>
          <div className="space-y-2">
            {qualityData?.map(dataset => 
              dataset?.alerts?.map((alert, index) => (
                <div key={`${dataset?.id}-${index}`} className="text-sm text-red-700">
                  <span className="font-medium">{dataset?.name}:</span> {alert}
                </div>
              ))
            )}
          </div>
        </div>
      )}
      <div className="flex space-x-1 mb-6 bg-muted p-1 rounded-lg">
        {metricOptions?.map(option => (
          <button
            key={option?.id}
            onClick={() => setActiveMetric(option?.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeMetric === option?.id
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-background'
            }`}
          >
            <Icon name={option?.icon} size={16} />
            <span>{option?.label}</span>
          </button>
        ))}
      </div>
      <div className="min-h-96">
        {renderMetricContent()}
      </div>
      <div className="mt-6 pt-4 border-t border-border">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="text-center">
            <div className="text-2xl font-bold text-text-primary">{qualityData?.length}</div>
            <div className="text-text-secondary">Datasets</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-text-primary">
              {qualityData?.reduce((sum, d) => sum + d?.samples, 0)}
            </div>
            <div className="text-text-secondary">Total Samples</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {qualityData?.filter(d => d?.[activeMetric]?.quality === 'High')?.length}
            </div>
            <div className="text-text-secondary">High Quality</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{totalAlerts}</div>
            <div className="text-text-secondary">Active Alerts</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QualityMetricsDashboard;