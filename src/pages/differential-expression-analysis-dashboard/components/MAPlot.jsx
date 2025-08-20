import React, { useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import Icon from '../../../components/AppIcon';

const MAPlot = ({ 
  data, 
  pValueThreshold, 
  foldChangeThreshold, 
  selectedGenes, 
  onGeneSelect 
}) => {
  // Process data for MA plot (M vs A plot)
  const processedData = useMemo(() => {
    return data?.map(gene => {
      const M = gene?.log2FoldChange; // M = log2(treatment/control)
      const A = Math.log2(gene?.baseMean); // A = log2(sqrt(treatment * control))
      
      let significance = 'not_significant';
      if (Math.abs(M) >= foldChangeThreshold && gene?.pValue <= pValueThreshold) {
        significance = M > 0 ? 'upregulated' : 'downregulated';
      }
      
      return {
        ...gene,
        x: A,
        y: M,
        significance,
        isSelected: selectedGenes?.includes(gene?.geneSymbol)
      };
    })?.filter(gene => !isNaN(gene?.x) && !isNaN(gene?.y));
  }, [data, pValueThreshold, foldChangeThreshold, selectedGenes]);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload?.length) {
      const data = payload?.[0]?.payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <div className="font-semibold text-text-primary mb-2">{data?.geneSymbol}</div>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Mean Expression:</span>
              <span className="font-medium text-text-primary">{data?.baseMean?.toFixed(1)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Log2 FC:</span>
              <span className="font-medium text-text-primary">{data?.log2FoldChange?.toFixed(3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">P-value:</span>
              <span className="font-medium text-text-primary">{data?.pValue?.toExponential(2)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const getPointColor = (significance, isSelected) => {
    if (isSelected) return '#DC2626'; // red-600
    switch (significance) {
      case 'upregulated': return '#059669'; // emerald-600
      case 'downregulated': return '#2563EB'; // blue-600
      default: return '#9CA3AF'; // gray-400
    }
  };

  // Calculate trend line (LOESS approximation)
  const trendLineData = useMemo(() => {
    const sortedData = [...processedData]?.sort((a, b) => a?.x - b?.x);
    const windowSize = Math.max(50, Math.floor(sortedData?.length * 0.1));
    const trendPoints = [];
    
    for (let i = 0; i < sortedData?.length; i += Math.floor(windowSize / 2)) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(sortedData?.length, i + Math.floor(windowSize / 2));
      const window = sortedData?.slice(start, end);
      
      const avgX = window?.reduce((sum, d) => sum + d?.x, 0) / window?.length;
      const avgY = window?.reduce((sum, d) => sum + d?.y, 0) / window?.length;
      
      trendPoints?.push({ x: avgX, y: avgY });
    }
    
    return trendPoints;
  }, [processedData]);

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="Activity" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">MA Plot</h3>
        </div>
        
        <div className="flex items-center space-x-4 text-sm text-text-secondary">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-emerald-600 rounded-full"></div>
            <span>Upregulated</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
            <span>Downregulated</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span>Not Significant</span>
          </div>
        </div>
      </div>
      {/* MA Plot */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart
            data={processedData}
            margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="Mean Expression"
              label={{ value: 'Log2 Mean Expression (A)', position: 'insideBottom', offset: -10 }}
              stroke="#64748B"
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="Log2 Fold Change"
              label={{ value: 'Log2 Fold Change (M)', angle: -90, position: 'insideLeft' }}
              stroke="#64748B"
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Significance thresholds */}
            <ReferenceLine 
              y={0} 
              stroke="#64748B" 
              strokeDasharray="2 2" 
            />
            <ReferenceLine 
              y={foldChangeThreshold} 
              stroke="#DC2626" 
              strokeDasharray="5 5" 
            />
            <ReferenceLine 
              y={-foldChangeThreshold} 
              stroke="#DC2626" 
              strokeDasharray="5 5" 
            />
            
            <Scatter 
              dataKey="y" 
              fill={(entry) => getPointColor(entry?.significance, entry?.isSelected)}
              onClick={(data) => onGeneSelect(data?.geneSymbol)}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      {/* Plot Information */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-sm text-text-secondary">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Icon name="Info" size={16} />
            <span>M = Log2 Fold Change, A = Log2 Mean Expression</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span>Points: {processedData?.length?.toLocaleString()}</span>
          <div className="w-px h-4 bg-border"></div>
          <span>Threshold: ±{foldChangeThreshold}</span>
        </div>
      </div>
    </div>
  );
};

export default MAPlot;