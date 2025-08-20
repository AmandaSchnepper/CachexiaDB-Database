import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const VolcanoPlot = ({ 
  data, 
  pValueThreshold, 
  foldChangeThreshold, 
  selectedGenes, 
  onGeneSelect,
  onGeneHighlight 
}) => {
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Dados já vêm processados do backend - apenas preparar para visualização
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map(gene => {
      const log2FC = gene?.log2FoldChange;
      const negLogP = -Math.log10(gene?.pValue);
      
      let significance = 'not_significant';
      if (Math.abs(log2FC) >= foldChangeThreshold && gene?.pValue <= pValueThreshold) {
        significance = log2FC > 0 ? 'upregulated' : 'downregulated';
      }
      
      return {
        ...gene,
        x: log2FC,
        y: negLogP,
        significance,
        isSelected: selectedGenes?.includes(gene?.geneSymbol)
      };
    });
  }, [data, pValueThreshold, foldChangeThreshold, selectedGenes]);

  // Memoized significant counts calculation
  const significantCounts = useMemo(() => {
    if (processedData.length === 0) return { upregulated: 0, downregulated: 0, not_significant: 0 };
    
    const counts = { upregulated: 0, downregulated: 0, not_significant: 0 };
    processedData.forEach(gene => {
      counts[gene.significance]++;
    });
    return counts;
  }, [processedData]);

  // Memoized tooltip component
  const CustomTooltip = useCallback(({ active, payload }) => {
    if (active && payload && payload?.length) {
      const data = payload?.[0]?.payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <div className="font-semibold text-text-primary mb-2">{data?.geneSymbol}</div>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Log2 FC:</span>
              <span className="font-medium text-text-primary">{data?.log2FoldChange?.toFixed(3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">P-value:</span>
              <span className="font-medium text-text-primary">{data?.pValue?.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Adj. P-value:</span>
              <span className="font-medium text-text-primary">{data?.adjustedPValue?.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Base Mean:</span>
              <span className="font-medium text-text-primary">{data?.baseMean?.toFixed(1)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }, []);

  // Memoized color function
  const getPointColor = useCallback((significance, isSelected) => {
    if (isSelected) return '#DC2626'; // red-600
    switch (significance) {
      case 'upregulated': return '#059669'; // emerald-600
      case 'downregulated': return '#2563EB'; // blue-600
      default: return '#9CA3AF'; // gray-400
    }
  }, []);

  // Memoized event handlers
  const handleZoomIn = useCallback(() => setZoomLevel(prev => Math.min(prev * 1.5, 5)), []);
  const handleZoomOut = useCallback(() => setZoomLevel(prev => Math.max(prev / 1.5, 0.5)), []);
  const handleResetZoom = useCallback(() => setZoomLevel(1), []);
  
  const handleGeneSelect = useCallback((data) => {
    onGeneSelect?.(data?.geneSymbol);
  }, [onGeneSelect]);
  
  const handleGeneHighlight = useCallback((data) => {
    onGeneHighlight?.(data?.geneSymbol);
  }, [onGeneHighlight]);

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="TrendingUp" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Volcano Plot</h3>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" iconName="ZoomIn" onClick={handleZoomIn} />
          <Button variant="ghost" size="sm" iconName="ZoomOut" onClick={handleZoomOut} />
          <Button variant="ghost" size="sm" iconName="RotateCcw" onClick={handleResetZoom} />
        </div>
      </div>
      
      {/* Statistics Summary */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-emerald-600 rounded-full"></div>
            <span className="text-sm font-medium text-emerald-800">Upregulated</span>
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {significantCounts?.upregulated?.toLocaleString()}
          </div>
        </div>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
            <span className="text-sm font-medium text-blue-800">Downregulated</span>
          </div>
          <div className="text-2xl font-bold text-blue-600 mt-1">
            {significantCounts?.downregulated?.toLocaleString()}
          </div>
        </div>
        
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span className="text-sm font-medium text-gray-800">Not Significant</span>
          </div>
          <div className="text-2xl font-bold text-gray-600 mt-1">
            {significantCounts?.not_significant?.toLocaleString()}
          </div>
        </div>
      </div>
      
      {/* Volcano Plot */}
      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart
            data={processedData}
            margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="Log2 Fold Change"
              domain={[-6 / zoomLevel, 6 / zoomLevel]}
              label={{ value: 'Log2 Fold Change', position: 'insideBottom', offset: -10 }}
              stroke="#64748B"
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="-Log10 P-value"
              domain={[0, 20 / zoomLevel]}
              label={{ value: '-Log10 P-value', angle: -90, position: 'insideLeft' }}
              stroke="#64748B"
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Significance thresholds */}
            <ReferenceLine 
              y={-Math.log10(pValueThreshold)} 
              stroke="#DC2626" 
              strokeDasharray="5 5" 
            />
            <ReferenceLine 
              x={foldChangeThreshold} 
              stroke="#DC2626" 
              strokeDasharray="5 5" 
            />
            <ReferenceLine 
              x={-foldChangeThreshold} 
              stroke="#DC2626" 
              strokeDasharray="5 5" 
            />
            
            <Scatter 
              dataKey="y" 
              fill={(entry) => getPointColor(entry?.significance, entry?.isSelected)}
              onClick={handleGeneSelect}
              onMouseEnter={handleGeneHighlight}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      
      {/* Plot Controls */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
        <div className="flex items-center space-x-4 text-sm text-text-secondary">
          <div className="flex items-center space-x-2">
            <Icon name="Info" size={16} />
            <span>Click points to select genes</span>
          </div>
          <div className="flex items-center space-x-2">
            <Icon name="MousePointer" size={16} />
            <span>Hover for details</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-text-secondary">
          <span>Zoom: {(zoomLevel * 100)?.toFixed(0)}%</span>
          <div className="w-px h-4 bg-border"></div>
          <span>Total genes: {processedData?.length?.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
};

export default VolcanoPlot;