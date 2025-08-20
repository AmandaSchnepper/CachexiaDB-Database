import React, { useMemo } from 'react';
import { ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

import Button from '../../../components/ui/Button';

const ViolinPlots = ({ selectedCellTypes, selectedCondition, selectedGene = 'ACTA1' }) => {
  // Mock expression data for violin plots
  const expressionData = useMemo(() => {
    const cellTypes = ['Muscle Fiber', 'Satellite Cell', 'Fibroblast', 'Macrophage', 'Endothelial', 'Pericyte'];
    const conditions = ['Control', 'Cachexia'];
    
    return cellTypes?.map(cellType => {
      const controlData = Array.from({ length: 100 }, () => {
        // Generate expression values with different distributions per cell type
        const baseExpression = cellType === 'Muscle Fiber' ? 8 : 
                              cellType === 'Satellite Cell' ? 6 :
                              cellType === 'Fibroblast' ? 4 : 3;
        return Math.max(0, baseExpression + (Math.random() - 0.5) * 4);
      });
      
      const cachexiaData = Array.from({ length: 100 }, () => {
        const baseExpression = cellType === 'Muscle Fiber' ? 5 : // Reduced in cachexia
                              cellType === 'Satellite Cell' ? 7 : // Increased in cachexia
                              cellType === 'Fibroblast' ? 6 : 3; // Increased in cachexia
        return Math.max(0, baseExpression + (Math.random() - 0.5) * 4);
      });

      // Create violin plot data points
      const createViolinData = (values, condition) => {
        const sorted = values?.sort((a, b) => a - b);
        const bins = 20;
        const binSize = (Math.max(...sorted) - Math.min(...sorted)) / bins;
        
        const histogram = Array.from({ length: bins }, (_, i) => {
          const binStart = Math.min(...sorted) + i * binSize;
          const binEnd = binStart + binSize;
          const count = sorted?.filter(v => v >= binStart && v < binEnd)?.length;
          return {
            y: binStart + binSize / 2,
            density: count,
            condition,
            cellType
          };
        });
        
        return histogram;
      };

      const controlViolin = createViolinData(controlData, 'Control');
      const cachexiaViolin = createViolinData(cachexiaData, 'Cachexia');
      
      return {
        cellType,
        control: {
          data: controlViolin,
          mean: controlData?.reduce((a, b) => a + b, 0) / controlData?.length,
          median: controlData?.sort((a, b) => a - b)?.[Math.floor(controlData?.length / 2)],
          std: Math.sqrt(controlData?.reduce((sum, x) => sum + Math.pow(x - controlData?.reduce((a, b) => a + b, 0) / controlData?.length, 2), 0) / controlData?.length)
        },
        cachexia: {
          data: cachexiaViolin,
          mean: cachexiaData?.reduce((a, b) => a + b, 0) / cachexiaData?.length,
          median: cachexiaData?.sort((a, b) => a - b)?.[Math.floor(cachexiaData?.length / 2)],
          std: Math.sqrt(cachexiaData?.reduce((sum, x) => sum + Math.pow(x - cachexiaData?.reduce((a, b) => a + b, 0) / cachexiaData?.length, 2), 0) / cachexiaData?.length)
        }
      };
    });
  }, [selectedGene]);

  // Filter data based on selected cell types
  const filteredData = useMemo(() => {
    if (selectedCellTypes?.length === 0) return expressionData;
    return expressionData?.filter(item => selectedCellTypes?.includes(item?.cellType));
  }, [expressionData, selectedCellTypes]);

  // Statistical significance calculation (mock)
  const getSignificance = (controlMean, cachexiaMean, controlStd, cachexiaStd) => {
    const tStat = Math.abs(controlMean - cachexiaMean) / Math.sqrt((controlStd ** 2 + cachexiaStd ** 2) / 2);
    if (tStat > 3) return '***';
    if (tStat > 2) return '**';
    if (tStat > 1.5) return '*';
    return 'ns';
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload?.length) {
      return (
        <div className="bg-surface border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-text-primary">{label}</p>
          {payload?.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry?.color }}>
              {entry?.dataKey}: {entry?.value?.toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">
            Expression Distribution - {selectedGene}
          </h3>
          <p className="text-sm text-text-secondary">
            Violin plots comparing expression across cell types and conditions
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="BarChart3"
            iconSize={16}
          >
            Box Plot
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
            iconSize={16}
          >
            Export
          </Button>
        </div>
      </div>
      {/* Violin Plots Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredData?.map((cellData) => (
          <div key={cellData?.cellType} className="bg-muted rounded-lg p-4">
            {/* Cell Type Header */}
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-text-primary">{cellData?.cellType}</h4>
              <div className="text-xs bg-surface px-2 py-1 rounded border">
                {getSignificance(
                  cellData?.control?.mean, 
                  cellData?.cachexia?.mean,
                  cellData?.control?.std,
                  cellData?.cachexia?.std
                )}
              </div>
            </div>

            {/* Violin Plot */}
            <div className="h-48 mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={[
                    ...cellData?.control?.data?.map(d => ({ ...d, x: 1 })),
                    ...cellData?.cachexia?.data?.map(d => ({ ...d, x: 2 }))
                  ]}
                  margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis 
                    type="number"
                    dataKey="x"
                    domain={[0.5, 2.5]}
                    ticks={[1, 2]}
                    tickFormatter={(value) => value === 1 ? 'Control' : 'Cachexia'}
                    tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
                  />
                  <YAxis 
                    type="number"
                    dataKey="y"
                    tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
                    label={{ value: 'Expression', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    dataKey="density"
                    fill="var(--color-primary)"
                    fillOpacity={0.6}
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-surface rounded p-2">
                <p className="font-medium text-success mb-1">Control</p>
                <p className="text-text-secondary">Mean: {cellData?.control?.mean?.toFixed(2)}</p>
                <p className="text-text-secondary">Median: {cellData?.control?.median?.toFixed(2)}</p>
                <p className="text-text-secondary">SD: {cellData?.control?.std?.toFixed(2)}</p>
              </div>
              <div className="bg-surface rounded p-2">
                <p className="font-medium text-error mb-1">Cachexia</p>
                <p className="text-text-secondary">Mean: {cellData?.cachexia?.mean?.toFixed(2)}</p>
                <p className="text-text-secondary">Median: {cellData?.cachexia?.median?.toFixed(2)}</p>
                <p className="text-text-secondary">SD: {cellData?.cachexia?.std?.toFixed(2)}</p>
              </div>
            </div>

            {/* Fold Change */}
            <div className="mt-3 pt-3 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Log2 Fold Change:</span>
                <span className={`text-xs font-medium ${
                  Math.log2(cellData?.cachexia?.mean / cellData?.control?.mean) > 0 
                    ? 'text-error' : 'text-success'
                }`}>
                  {Math.log2(cellData?.cachexia?.mean / cellData?.control?.mean)?.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex items-center justify-center mt-6 pt-4 border-t border-border">
        <div className="flex items-center space-x-6 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-success rounded" />
            <span className="text-text-secondary">Control</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-error rounded" />
            <span className="text-text-secondary">Cachexia</span>
          </div>
          <div className="flex items-center space-x-4 ml-8">
            <span className="text-text-secondary">Significance:</span>
            <span className="text-text-primary">*** p&lt;0.001</span>
            <span className="text-text-primary">** p&lt;0.01</span>
            <span className="text-text-primary">* p&lt;0.05</span>
            <span className="text-text-primary">ns: not significant</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViolinPlots;