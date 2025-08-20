import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const ExpressionHeatmap = ({
  data,
  metadata,
  selectedGenes,
  onGeneSelect,
  isDE
}) => {
  const [maxGenes, setMaxGenes] = useState(50);
  const [colorScale, setColorScale] = useState('viridis');
  const [showSampleLabels, setShowSampleLabels] = useState(true);

  // Process data for heatmap
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    let genesToShow = data;
    
    // For DE data, show top genes by significance
    if (isDE) {
      genesToShow = data
        .filter(gene => gene.pValue <= 0.05)
        .sort((a, b) => a.pValue - b.pValue)
        .slice(0, maxGenes);
    } else {
      // For expression data, show top genes by mean expression
      genesToShow = data
        .sort((a, b) => b.meanExpression - a.meanExpression)
        .slice(0, maxGenes);
    }
    
    return genesToShow;
  }, [data, maxGenes, isDE]);

  // Get sample information
  const samples = useMemo(() => {
    if (!metadata?.samples) return [];
    return metadata.samples;
  }, [metadata]);

  // Color scale functions
  const getColor = (value, min, max) => {
    const normalized = (value - min) / (max - min);
    
    switch (colorScale) {
      case 'viridis':
        return `hsl(${240 - normalized * 240}, 70%, ${50 + normalized * 30}%)`;
      case 'plasma':
        return `hsl(${280 - normalized * 280}, 70%, ${50 + normalized * 30}%)`;
      case 'inferno':
        return `hsl(${0 + normalized * 60}, 70%, ${30 + normalized * 40}%)`;
      default:
        return `hsl(${240 - normalized * 240}, 70%, ${50 + normalized * 30}%)`;
    }
  };

  // Get expression values for heatmap
  const getExpressionValues = (gene) => {
    if (isDE) {
      // For DE data, use log2 fold change
      return samples.map(() => gene.log2FoldChange);
    } else {
      // For expression data, use actual expression values
      return gene.expression || [];
    }
  };

  // Calculate min/max for color scaling
  const { minValue, maxValue } = useMemo(() => {
    if (processedData.length === 0) return { minValue: 0, maxValue: 1 };
    
    let allValues = [];
    processedData.forEach(gene => {
      const values = getExpressionValues(gene);
      allValues.push(...values);
    });
    
    return {
      minValue: Math.min(...allValues),
      maxValue: Math.max(...allValues)
    };
  }, [processedData, isDE]);

  const colorScaleOptions = [
    { value: 'viridis', label: 'Viridis' },
    { value: 'plasma', label: 'Plasma' },
    { value: 'inferno', label: 'Inferno' }
  ];

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="BarChart3" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">
            {isDE ? 'Differential Expression Heatmap' : 'Expression Heatmap'}
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Color Scale Selector */}
          <div className="flex items-center space-x-2">
            <label className="text-sm text-text-secondary">Color:</label>
            <select
              value={colorScale}
              onChange={(e) => setColorScale(e.target.value)}
              className="text-sm border border-border rounded px-2 py-1 bg-background"
            >
              {colorScaleOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Max Genes Selector */}
          <div className="flex items-center space-x-2">
            <label className="text-sm text-text-secondary">Max genes:</label>
            <Input
              type="number"
              value={maxGenes}
              onChange={(e) => setMaxGenes(parseInt(e.target.value) || 50)}
              min="10"
              max="200"
              className="w-16 text-sm"
            />
          </div>
          
          {/* Sample Labels Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSampleLabels(!showSampleLabels)}
            iconName={showSampleLabels ? "Eye" : "EyeOff"}
          >
            {showSampleLabels ? "Hide" : "Show"} Labels
          </Button>
        </div>
      </div>

      {/* Heatmap */}
      <div className="overflow-x-auto">
        <div className="min-w-max">
          {/* Sample Labels */}
          {showSampleLabels && (
            <div className="flex mb-2">
              <div className="w-32"></div> {/* Gene name column */}
              {samples.map((sample, index) => (
                <div
                  key={sample.id}
                  className="w-8 h-8 flex items-center justify-center text-xs text-text-secondary border border-border bg-muted"
                  title={`${sample.id} (${sample.condition})`}
                >
                  {index + 1}
                </div>
              ))}
            </div>
          )}
          
          {/* Heatmap Rows */}
          <div className="space-y-1">
            {processedData.map((gene) => {
              const expressionValues = getExpressionValues(gene);
              const isSelected = selectedGenes.includes(gene.geneSymbol);
              
              return (
                <div
                  key={gene.geneSymbol}
                  className={`
                    flex items-center cursor-pointer transition-all duration-150
                    ${isSelected ? 'bg-primary/10' : 'hover:bg-muted/50'}
                  `}
                  onClick={() => onGeneSelect(gene.geneSymbol)}
                >
                  {/* Gene Name */}
                  <div className="w-32 px-2 py-1 text-sm font-medium text-text-primary truncate">
                    {gene.geneSymbol}
                  </div>
                  
                  {/* Expression Values */}
                  <div className="flex">
                    {expressionValues.map((value, index) => (
                      <div
                        key={index}
                        className="w-8 h-8 border border-border"
                        style={{
                          backgroundColor: getColor(value, minValue, maxValue)
                        }}
                        title={`${gene.geneSymbol}: ${value.toFixed(2)}`}
                      />
                    ))}
                  </div>
                  
                                     {/* Value Display */}
                   <div className="ml-2 text-xs text-text-secondary">
                     {isDE ? (
                       <span className={gene.log2FoldChange > 0 ? 'text-emerald-600' : 'text-blue-600'}>
                         {gene.log2FoldChange.toFixed(2)}
                       </span>
                     ) : (
                       <span>{gene.meanExpression.toFixed(1)}</span>
                     )}
                   </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-text-secondary">Legend:</span>
              <div className="flex items-center space-x-1">
                <div className="w-4 h-4 bg-blue-500"></div>
                <span className="text-xs text-text-secondary">Low</span>
                <div className="w-4 h-4 bg-green-500"></div>
                <span className="text-xs text-text-secondary">High</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <span className="text-sm text-text-secondary">
                {isDE ? 'Log2 Fold Change' : 'Expression Level'}
              </span>
              <span className="text-xs text-text-secondary">
                ({minValue.toFixed(2)} to {maxValue.toFixed(2)})
              </span>
            </div>
          </div>
          
          <div className="text-sm text-text-secondary">
            {processedData.length} genes shown
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpressionHeatmap; 