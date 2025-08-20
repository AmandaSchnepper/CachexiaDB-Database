import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const PCAPlot = ({ selectedDatasets, datasets }) => {
  const [colorBy, setColorBy] = useState('dataset');
  const [showConfidenceEllipses, setShowConfidenceEllipses] = useState(true);
  const [selectedPoints, setSelectedPoints] = useState([]);
  const [pcComponents, setPcComponents] = useState({ x: 'PC1', y: 'PC2' });

  const colorByOptions = [
    { value: 'dataset', label: 'Dataset' },
    { value: 'batch', label: 'Batch' },
    { value: 'type', label: 'Experiment Type' },
    { value: 'condition', label: 'Condition' }
  ];

  const pcOptions = [
    { value: 'PC1', label: 'PC1 (45.2%)' },
    { value: 'PC2', label: 'PC2 (23.8%)' },
    { value: 'PC3', label: 'PC3 (12.4%)' },
    { value: 'PC4', label: 'PC4 (8.1%)' }
  ];

  // Generate mock PCA data
  const pcaData = useMemo(() => {
    const filteredDatasets = datasets?.filter(d => selectedDatasets?.includes(d?.id));
    const points = [];
    
    filteredDatasets?.forEach((dataset, datasetIndex) => {
      const centerX = (datasetIndex % 2) * 40 - 20;
      const centerY = Math.floor(datasetIndex / 2) * 30 - 15;
      
      for (let i = 1; i <= Math.min(dataset?.samples, 12); i++) {
        const angle = (i / dataset?.samples) * 2 * Math.PI;
        const radius = 5 + Math.random() * 8;
        
        points?.push({
          id: `${dataset?.id}_S${i}`,
          name: `${dataset?.name}_S${i}`,
          dataset: dataset?.name,
          batch: dataset?.batch,
          type: dataset?.type,
          condition: dataset?.condition,
          pc1: centerX + Math.cos(angle) * radius + (Math.random() - 0.5) * 4,
          pc2: centerY + Math.sin(angle) * radius + (Math.random() - 0.5) * 4,
          pc3: (Math.random() - 0.5) * 30,
          pc4: (Math.random() - 0.5) * 25,
          isOutlier: Math.random() < 0.05
        });
      }
    });

    return points;
  }, [selectedDatasets, datasets]);

  const getPointColor = (point) => {
    switch (colorBy) {
      case 'dataset':
        const datasetColors = {
          'Cachexia_Study_A': '#ef4444',
          'Cachexia_Study_B': '#3b82f6',
          'Muscle_Wasting_C': '#10b981',
          'Control_Study_D': '#f59e0b'
        };
        return datasetColors?.[point?.dataset] || '#6b7280';
      case 'batch':
        const batchColors = {
          'Batch_A': '#10b981',
          'Batch_B': '#3b82f6',
          'Batch_C': '#8b5cf6',
          'Batch_D': '#f59e0b'
        };
        return batchColors?.[point?.batch] || '#6b7280';
      case 'type':
        return point?.type === 'RNA-seq' ? '#06b6d4' : '#ec4899';
      case 'condition':
        const conditionColors = {
          'Cachexia': '#ef4444',
          'Control': '#10b981',
          'Treatment': '#f59e0b'
        };
        return conditionColors?.[point?.condition] || '#6b7280';
      default:
        return '#6b7280';
    }
  };

  const handlePointClick = (point) => {
    setSelectedPoints(prev => 
      prev?.includes(point?.id) 
        ? prev?.filter(id => id !== point?.id)
        : [...prev, point?.id]
    );
  };

  if (selectedDatasets?.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg p-8">
        <div className="text-center">
          <Icon name="Scatter3D" size={48} className="text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-text-primary mb-2">No Datasets Selected</h3>
          <p className="text-text-secondary">Select datasets to view PCA plot</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Icon name="Scatter3D" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">PCA Analysis</h3>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant={showConfidenceEllipses ? "default" : "outline"}
            size="sm"
            iconName="Circle"
            onClick={() => setShowConfidenceEllipses(!showConfidenceEllipses)}
          >
            Ellipses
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
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <Select
          label="Color By"
          options={colorByOptions}
          value={colorBy}
          onChange={setColorBy}
        />
        <Select
          label="X-Axis"
          options={pcOptions}
          value={pcComponents?.x}
          onChange={(value) => setPcComponents(prev => ({ ...prev, x: value }))}
        />
        <Select
          label="Y-Axis"
          options={pcOptions}
          value={pcComponents?.y}
          onChange={(value) => setPcComponents(prev => ({ ...prev, y: value }))}
        />
        <div className="flex items-end">
          <Button
            variant="outline"
            size="sm"
            iconName="RotateCcw"
            onClick={() => setSelectedPoints([])}
            fullWidth
          >
            Clear Selection
          </Button>
        </div>
      </div>
      <div className="relative">
        <svg width="100%" height="400" viewBox="-50 -50 100 100" className="border border-border rounded bg-background">
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect x="-50" y="-50" width="100" height="100" fill="url(#grid)" />
          
          {/* Axes */}
          <line x1="-50" y1="0" x2="50" y2="0" stroke="#64748b" strokeWidth="1" />
          <line x1="0" y1="-50" x2="0" y2="50" stroke="#64748b" strokeWidth="1" />
          
          {/* Axis labels */}
          <text x="45" y="-2" fontSize="3" fill="#64748b" textAnchor="end">{pcComponents?.x}</text>
          <text x="2" y="-45" fontSize="3" fill="#64748b">{pcComponents?.y}</text>
          
          {/* Confidence ellipses */}
          {showConfidenceEllipses && (
            <g>
              {Array.from(new Set(pcaData.map(p => p[colorBy])))?.map((group, index) => {
                const groupPoints = pcaData?.filter(p => p?.[colorBy] === group);
                const centerX = groupPoints?.reduce((sum, p) => sum + p?.pc1, 0) / groupPoints?.length;
                const centerY = groupPoints?.reduce((sum, p) => sum + p?.pc2, 0) / groupPoints?.length;
                const color = getPointColor(groupPoints?.[0]);
                
                return (
                  <ellipse
                    key={group}
                    cx={centerX}
                    cy={-centerY}
                    rx="12"
                    ry="8"
                    fill={color}
                    fillOpacity="0.1"
                    stroke={color}
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                  />
                );
              })}
            </g>
          )}
          
          {/* Data points */}
          {pcaData?.map((point) => (
            <circle
              key={point?.id}
              cx={point?.pc1}
              cy={-point?.pc2}
              r={selectedPoints?.includes(point?.id) ? "2" : point?.isOutlier ? "1.5" : "1"}
              fill={getPointColor(point)}
              stroke={selectedPoints?.includes(point?.id) ? "#000" : point?.isOutlier ? "#ef4444" : "none"}
              strokeWidth={selectedPoints?.includes(point?.id) ? "0.5" : point?.isOutlier ? "0.3" : "0"}
              className="cursor-pointer hover:r-2 transition-all"
              onClick={() => handlePointClick(point)}
            >
              <title>{`${point?.name}\n${colorBy}: ${point?.[colorBy]}\nPC1: ${point?.pc1?.toFixed(2)}\nPC2: ${point?.pc2?.toFixed(2)}`}</title>
            </circle>
          ))}
        </svg>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="text-sm text-text-secondary">
            {pcaData?.length} samples • {selectedPoints?.length} selected
          </div>
          {pcaData?.filter(p => p?.isOutlier)?.length > 0 && (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500 border border-red-600"></div>
              <span className="text-sm text-text-secondary">
                {pcaData?.filter(p => p?.isOutlier)?.length} outliers detected
              </span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-sm text-text-secondary">Legend:</div>
          <div className="flex items-center space-x-2">
            {Array.from(new Set(pcaData.map(p => p[colorBy])))?.slice(0, 4)?.map((group) => {
              const point = pcaData?.find(p => p?.[colorBy] === group);
              return (
                <div key={group} className="flex items-center space-x-1">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: getPointColor(point) }}
                  ></div>
                  <span className="text-xs text-text-secondary">{group}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PCAPlot;