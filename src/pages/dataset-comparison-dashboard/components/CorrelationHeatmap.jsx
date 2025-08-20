import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const CorrelationHeatmap = ({ selectedDatasets, datasets }) => {
  const [clusteringMethod, setClusteringMethod] = useState('ward');
  const [showDendrogram, setShowDendrogram] = useState(true);
  const [selectedCell, setSelectedCell] = useState(null);

  // Generate mock correlation data
  const correlationData = useMemo(() => {
    const filteredDatasets = datasets?.filter(d => selectedDatasets?.includes(d?.id));
    const samples = [];
    
    filteredDatasets?.forEach(dataset => {
      for (let i = 1; i <= Math.min(dataset?.samples, 8); i++) {
        samples?.push({
          id: `${dataset?.id}_S${i}`,
          name: `${dataset?.name}_S${i}`,
          dataset: dataset?.name,
          batch: dataset?.batch,
          type: dataset?.type
        });
      }
    });

    const correlations = samples?.map((sample1, i) => 
      samples?.map((sample2, j) => {
        if (i === j) return 1;
        const sameBatch = sample1?.batch === sample2?.batch;
        const sameDataset = sample1?.dataset === sample2?.dataset;
        let baseCorr = 0.3 + Math.random() * 0.4;
        if (sameBatch) baseCorr += 0.2;
        if (sameDataset) baseCorr += 0.1;
        return Math.min(0.95, baseCorr);
      })
    );

    return { samples, correlations };
  }, [selectedDatasets, datasets]);

  const getCorrelationColor = (value) => {
    if (value >= 0.8) return 'bg-red-600';
    if (value >= 0.6) return 'bg-red-400';
    if (value >= 0.4) return 'bg-yellow-400';
    if (value >= 0.2) return 'bg-blue-400';
    return 'bg-blue-600';
  };

  const getBatchColor = (batch) => {
    const colors = {
      'Batch_A': 'bg-emerald-500',
      'Batch_B': 'bg-blue-500',
      'Batch_C': 'bg-purple-500',
      'Batch_D': 'bg-orange-500'
    };
    return colors?.[batch] || 'bg-gray-500';
  };

  if (selectedDatasets?.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg p-8">
        <div className="text-center">
          <Icon name="Database" size={48} className="text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-text-primary mb-2">No Datasets Selected</h3>
          <p className="text-text-secondary">Select datasets to view correlation heatmap</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Icon name="Grid3x3" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Sample Correlation Heatmap</h3>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant={showDendrogram ? "default" : "outline"}
            size="sm"
            iconName="GitBranch"
            onClick={() => setShowDendrogram(!showDendrogram)}
          >
            Dendrogram
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
          >
            Export
          </Button>
        </div>
      </div>
      <div className="flex space-x-4">
        {showDendrogram && (
          <div className="w-24 flex flex-col justify-end">
            <div className="h-64 bg-muted rounded border flex items-center justify-center">
              <Icon name="GitBranch" size={24} className="text-text-secondary rotate-90" />
            </div>
          </div>
        )}

        <div className="flex-1">
          <div className="flex mb-2">
            <div className={`${showDendrogram ? 'w-24' : 'w-0'}`}></div>
            <div className="flex-1 flex">
              {correlationData?.samples?.map((sample, index) => (
                <div key={sample?.id} className="flex-1 min-w-0">
                  <div className="h-4 flex flex-col">
                    <div className={`h-2 ${getBatchColor(sample?.batch)} rounded-t`} title={`Batch: ${sample?.batch}`}></div>
                    <div className={`h-2 ${sample?.type === 'RNA-seq' ? 'bg-cyan-500' : 'bg-pink-500'} rounded-b`} title={`Type: ${sample?.type}`}></div>
                  </div>
                  <div className="text-xs text-text-secondary mt-1 truncate transform -rotate-45 origin-left">
                    {sample?.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex">
            <div className="flex flex-col">
              {correlationData?.samples?.map((sample, rowIndex) => (
                <div key={sample?.id} className="h-8 flex items-center">
                  <div className="w-20 text-xs text-text-secondary truncate pr-2 text-right">
                    {sample?.name}
                  </div>
                  <div className="w-4 h-6 flex">
                    <div className={`w-2 ${getBatchColor(sample?.batch)} rounded-l`}></div>
                    <div className={`w-2 ${sample?.type === 'RNA-seq' ? 'bg-cyan-500' : 'bg-pink-500'} rounded-r`}></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${correlationData?.samples?.length}, 1fr)` }}>
              {correlationData?.correlations?.map((row, rowIndex) =>
                row?.map((value, colIndex) => (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`h-8 border border-white cursor-pointer ${getCorrelationColor(value)} hover:ring-2 hover:ring-primary`}
                    title={`${correlationData?.samples?.[rowIndex]?.name} vs ${correlationData?.samples?.[colIndex]?.name}: ${value?.toFixed(3)}`}
                    onClick={() => setSelectedCell({ row: rowIndex, col: colIndex, value })}
                  />
                ))
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-text-secondary">Correlation:</span>
                <div className="flex items-center space-x-1">
                  <div className="w-4 h-4 bg-blue-600 rounded"></div>
                  <span className="text-xs">0.0</span>
                  <div className="w-4 h-4 bg-blue-400 rounded"></div>
                  <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                  <div className="w-4 h-4 bg-red-400 rounded"></div>
                  <div className="w-4 h-4 bg-red-600 rounded"></div>
                  <span className="text-xs">1.0</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-text-secondary">Batch:</span>
                <div className="flex space-x-1">
                  <div className="w-4 h-4 bg-emerald-500 rounded" title="Batch A"></div>
                  <div className="w-4 h-4 bg-blue-500 rounded" title="Batch B"></div>
                  <div className="w-4 h-4 bg-purple-500 rounded" title="Batch C"></div>
                  <div className="w-4 h-4 bg-orange-500 rounded" title="Batch D"></div>
                </div>
              </div>
            </div>
            {selectedCell && (
              <div className="text-sm text-text-primary">
                Selected: {selectedCell?.value?.toFixed(3)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CorrelationHeatmap;