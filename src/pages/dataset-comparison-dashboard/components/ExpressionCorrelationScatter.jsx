import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const ExpressionCorrelationScatter = ({ selectedDatasets, datasets }) => {
  const [selectedGene, setSelectedGene] = useState('ACTA1');
  const [datasetPair, setDatasetPair] = useState({ x: '', y: '' });
  const [showRegressionLine, setShowRegressionLine] = useState(true);
  const [logScale, setLogScale] = useState(false);

  const geneOptions = [
    { value: 'ACTA1', label: 'ACTA1 (Alpha-actin-1)' },
    { value: 'MYH1', label: 'MYH1 (Myosin heavy chain 1)' },
    { value: 'TNNT3', label: 'TNNT3 (Troponin T3)' },
    { value: 'CKM', label: 'CKM (Creatine kinase M)' },
    { value: 'MSTN', label: 'MSTN (Myostatin)' },
    { value: 'IGF1', label: 'IGF1 (Insulin-like growth factor 1)' },
    { value: 'FOXO1', label: 'FOXO1 (Forkhead box O1)' },
    { value: 'MURF1', label: 'MURF1 (Muscle RING finger 1)' }
  ];

  const datasetOptions = useMemo(() => {
    return datasets?.filter(d => selectedDatasets?.includes(d?.id))?.map(d => ({ value: d?.id, label: d?.name }));
  }, [selectedDatasets, datasets]);

  // Generate mock expression correlation data
  const correlationData = useMemo(() => {
    if (!datasetPair?.x || !datasetPair?.y || datasetPair?.x === datasetPair?.y) {
      return { points: [], rSquared: 0, slope: 0, intercept: 0 };
    }

    const datasetX = datasets?.find(d => d?.id === datasetPair?.x);
    const datasetY = datasets?.find(d => d?.id === datasetPair?.y);
    
    if (!datasetX || !datasetY) return { points: [], rSquared: 0, slope: 0, intercept: 0 };

    const numSamples = Math.min(datasetX?.samples, datasetY?.samples, 50);
    const points = [];
    
    // Generate correlated expression values
    const baseCorrelation = 0.7 + Math.random() * 0.2;
    const slope = 0.8 + Math.random() * 0.4;
    const intercept = Math.random() * 2;
    
    for (let i = 0; i < numSamples; i++) {
      const xValue = Math.random() * 10 + 1;
      const yValue = slope * xValue + intercept + (Math.random() - 0.5) * 3;
      
      points?.push({
        id: `sample_${i}`,
        x: logScale ? Math.log2(xValue + 1) : xValue,
        y: logScale ? Math.log2(Math.max(0.1, yValue) + 1) : Math.max(0.1, yValue),
        sampleName: `Sample_${i + 1}`,
        condition: i % 3 === 0 ? 'Cachexia' : i % 3 === 1 ? 'Control' : 'Treatment'
      });
    }

    const rSquared = Math.pow(baseCorrelation, 2);
    
    return { points, rSquared, slope, intercept };
  }, [datasetPair, selectedGene, logScale, datasets]);

  const getConditionColor = (condition) => {
    const colors = {
      'Cachexia': '#ef4444',
      'Control': '#10b981',
      'Treatment': '#f59e0b'
    };
    return colors?.[condition] || '#6b7280';
  };

  const calculateRegressionLine = () => {
    if (correlationData?.points?.length === 0) return { x1: 0, y1: 0, x2: 0, y2: 0 };
    
    const xValues = correlationData?.points?.map(p => p?.x);
    const yValues = correlationData?.points?.map(p => p?.y);
    
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    
    const y1 = correlationData?.slope * minX + correlationData?.intercept;
    const y2 = correlationData?.slope * maxX + correlationData?.intercept;
    
    return { x1: minX, y1, x2: maxX, y2 };
  };

  if (selectedDatasets?.length < 2) {
    return (
      <div className="bg-card border border-border rounded-lg p-8">
        <div className="text-center">
          <Icon name="ScatterChart" size={48} className="text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-text-primary mb-2">Select Multiple Datasets</h3>
          <p className="text-text-secondary">Choose at least 2 datasets to compare expression correlation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Icon name="ScatterChart" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Expression Correlation</h3>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant={showRegressionLine ? "default" : "outline"}
            size="sm"
            iconName="TrendingUp"
            onClick={() => setShowRegressionLine(!showRegressionLine)}
          >
            Regression
          </Button>
          <Button
            variant={logScale ? "default" : "outline"}
            size="sm"
            iconName="BarChart3"
            onClick={() => setLogScale(!logScale)}
          >
            Log Scale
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
          label="Gene"
          options={geneOptions}
          value={selectedGene}
          onChange={setSelectedGene}
        />
        <Select
          label="Dataset X-Axis"
          options={datasetOptions}
          value={datasetPair?.x}
          onChange={(value) => setDatasetPair(prev => ({ ...prev, x: value }))}
          placeholder="Select dataset"
        />
        <Select
          label="Dataset Y-Axis"
          options={datasetOptions?.filter(opt => opt?.value !== datasetPair?.x)}
          value={datasetPair?.y}
          onChange={(value) => setDatasetPair(prev => ({ ...prev, y: value }))}
          placeholder="Select dataset"
        />
        <div className="flex items-end">
          <div className="text-sm">
            <div className="font-medium text-text-primary">R² = {correlationData?.rSquared?.toFixed(3)}</div>
            <div className="text-text-secondary">{correlationData?.points?.length} samples</div>
          </div>
        </div>
      </div>
      {datasetPair?.x && datasetPair?.y && datasetPair?.x !== datasetPair?.y ? (
        <div className="relative">
          <svg width="100%" height="400" viewBox="0 0 400 300" className="border border-border rounded bg-background">
            {/* Grid lines */}
            <defs>
              <pattern id="scatterGrid" width="40" height="30" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect x="0" y="0" width="400" height="300" fill="url(#scatterGrid)" />
            
            {/* Axes */}
            <line x1="50" y1="250" x2="350" y2="250" stroke="#64748b" strokeWidth="2" />
            <line x1="50" y1="250" x2="50" y2="50" stroke="#64748b" strokeWidth="2" />
            
            {/* Axis labels */}
            <text x="200" y="280" fontSize="12" fill="#64748b" textAnchor="middle">
              {datasets?.find(d => d?.id === datasetPair?.x)?.name} - {selectedGene} Expression {logScale ? '(log2)' : ''}
            </text>
            <text x="25" y="150" fontSize="12" fill="#64748b" textAnchor="middle" transform="rotate(-90, 25, 150)">
              {datasets?.find(d => d?.id === datasetPair?.y)?.name} - {selectedGene} Expression {logScale ? '(log2)' : ''}
            </text>
            
            {/* Regression line */}
            {showRegressionLine && correlationData?.points?.length > 0 && (
              (() => {
                const line = calculateRegressionLine();
                const xScale = 300 / (Math.max(...correlationData?.points?.map(p => p?.x)) - Math.min(...correlationData?.points?.map(p => p?.x)) || 1);
                const yScale = 200 / (Math.max(...correlationData?.points?.map(p => p?.y)) - Math.min(...correlationData?.points?.map(p => p?.y)) || 1);
                const xOffset = 50 - Math.min(...correlationData?.points?.map(p => p?.x)) * xScale;
                const yOffset = 250 + Math.min(...correlationData?.points?.map(p => p?.y)) * yScale;
                
                return (
                  <line
                    x1={line?.x1 * xScale + xOffset}
                    y1={yOffset - line?.y1 * yScale}
                    x2={line?.x2 * xScale + xOffset}
                    y2={yOffset - line?.y2 * yScale}
                    stroke="#2563eb"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  />
                );
              })()
            )}
            
            {/* Data points */}
            {correlationData?.points?.map((point, index) => {
              const xScale = 300 / (Math.max(...correlationData?.points?.map(p => p?.x)) - Math.min(...correlationData?.points?.map(p => p?.x)) || 1);
              const yScale = 200 / (Math.max(...correlationData?.points?.map(p => p?.y)) - Math.min(...correlationData?.points?.map(p => p?.y)) || 1);
              const xOffset = 50 - Math.min(...correlationData?.points?.map(p => p?.x)) * xScale;
              const yOffset = 250 + Math.min(...correlationData?.points?.map(p => p?.y)) * yScale;
              
              return (
                <circle
                  key={point?.id}
                  cx={point?.x * xScale + xOffset}
                  cy={yOffset - point?.y * yScale}
                  r="4"
                  fill={getConditionColor(point?.condition)}
                  fillOpacity="0.7"
                  stroke={getConditionColor(point?.condition)}
                  strokeWidth="1"
                  className="hover:r-6 cursor-pointer transition-all"
                >
                  <title>{`${point?.sampleName}\nCondition: ${point?.condition}\nX: ${point?.x?.toFixed(2)}\nY: ${point?.y?.toFixed(2)}`}</title>
                </circle>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="h-96 flex items-center justify-center border border-border rounded bg-muted">
          <div className="text-center">
            <Icon name="ScatterChart" size={48} className="text-text-secondary mx-auto mb-4" />
            <p className="text-text-secondary">Select different datasets for X and Y axes</p>
          </div>
        </div>
      )}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="text-sm text-text-secondary">
            Gene: <span className="font-medium text-text-primary">{selectedGene}</span>
          </div>
          {correlationData?.rSquared > 0 && (
            <div className="text-sm text-text-secondary">
              Correlation: <span className={`font-medium ${correlationData?.rSquared > 0.7 ? 'text-green-600' : correlationData?.rSquared > 0.4 ? 'text-yellow-600' : 'text-red-600'}`}>
                {correlationData?.rSquared > 0.7 ? 'Strong' : correlationData?.rSquared > 0.4 ? 'Moderate' : 'Weak'}
              </span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-sm text-text-secondary">Conditions:</div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-xs text-text-secondary">Cachexia</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-xs text-text-secondary">Control</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className="text-xs text-text-secondary">Treatment</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpressionCorrelationScatter;