import React, { useState, useEffect, useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const UMAPVisualization = ({ 
  selectedCellTypes, 
  selectedCondition, 
  algorithm, 
  onCellSelection,
  selectedCells 
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [hoveredCell, setHoveredCell] = useState(null);

  // Mock UMAP data with cell coordinates and metadata
  const umapData = useMemo(() => {
    const cellTypes = ['Muscle Fiber', 'Satellite Cell', 'Fibroblast', 'Macrophage', 'Endothelial', 'Pericyte'];
    const conditions = ['Control', 'Cachexia'];
    const colors = {
      'Muscle Fiber': '#E74C3C',
      'Satellite Cell': '#3498DB', 
      'Fibroblast': '#2ECC71',
      'Macrophage': '#F39C12',
      'Endothelial': '#9B59B6',
      'Pericyte': '#1ABC9C'
    };

    return Array.from({ length: 2500 }, (_, i) => {
      const cellType = cellTypes?.[Math.floor(Math.random() * cellTypes?.length)];
      const condition = conditions?.[Math.floor(Math.random() * conditions?.length)];
      const cluster = Math.floor(Math.random() * 8) + 1;
      
      // Generate clustered coordinates based on cell type
      const baseX = (cellTypes?.indexOf(cellType) % 3) * 15 + Math.random() * 10 - 5;
      const baseY = Math.floor(cellTypes?.indexOf(cellType) / 3) * 15 + Math.random() * 10 - 5;
      
      return {
        id: `cell_${i}`,
        x: baseX + (Math.random() - 0.5) * 8,
        y: baseY + (Math.random() - 0.5) * 8,
        cellType,
        condition,
        cluster,
        color: colors?.[cellType],
        expression: Math.random() * 10,
        genes: Math.floor(Math.random() * 3000) + 1000,
        umis: Math.floor(Math.random() * 8000) + 2000
      };
    });
  }, []);

  // Filter data based on selected cell types and conditions
  const filteredData = useMemo(() => {
    return umapData?.filter(cell => {
      const cellTypeMatch = selectedCellTypes?.length === 0 || selectedCellTypes?.includes(cell?.cellType);
      const conditionMatch = selectedCondition === 'All' || cell?.condition === selectedCondition;
      return cellTypeMatch && conditionMatch;
    });
  }, [umapData, selectedCellTypes, selectedCondition]);

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev * 1.5, 5));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev / 1.5, 0.5));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload?.length) {
      const data = payload?.[0]?.payload;
      return (
        <div className="bg-surface border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-text-primary">{data?.cellType}</p>
          <p className="text-sm text-text-secondary">Condition: {data?.condition}</p>
          <p className="text-sm text-text-secondary">Cluster: {data?.cluster}</p>
          <p className="text-sm text-text-secondary">Genes: {data?.genes?.toLocaleString()}</p>
          <p className="text-sm text-text-secondary">UMIs: {data?.umis?.toLocaleString()}</p>
        </div>
      );
    }
    return null;
  };

  const cellStats = useMemo(() => {
    const total = filteredData?.length;
    const byType = filteredData?.reduce((acc, cell) => {
      acc[cell.cellType] = (acc?.[cell?.cellType] || 0) + 1;
      return acc;
    }, {});
    
    return {
      total,
      byType,
      selected: selectedCells?.length
    };
  }, [filteredData, selectedCells]);

  return (
    <div className="bg-surface border border-border rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">
            {algorithm} Visualization
          </h3>
          <p className="text-sm text-text-secondary">
            {filteredData?.length?.toLocaleString()} cells displayed
          </p>
        </div>
        
        {/* Controls */}
        <div className="flex items-center space-x-2">
          <Button
            variant={isSelectionMode ? "default" : "outline"}
            size="sm"
            iconName="MousePointer"
            iconSize={16}
            onClick={() => setIsSelectionMode(!isSelectionMode)}
          >
            Select
          </Button>
          <div className="flex items-center space-x-1 border border-border rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              iconName="ZoomOut"
              iconSize={16}
              onClick={handleZoomOut}
              disabled={zoomLevel <= 0.5}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetZoom}
              className="text-xs px-2"
            >
              {Math.round(zoomLevel * 100)}%
            </Button>
            <Button
              variant="ghost"
              size="sm"
              iconName="ZoomIn"
              iconSize={16}
              onClick={handleZoomIn}
              disabled={zoomLevel >= 5}
            />
          </div>
        </div>
      </div>
      {/* UMAP Plot */}
      <div className="relative h-96 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart
            data={filteredData}
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="UMAP 1"
              domain={['dataMin - 2', 'dataMax + 2']}
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="UMAP 2"
              domain={['dataMin - 2', 'dataMax + 2']}
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Scatter 
              dataKey="y" 
              fill="var(--color-primary)"
              onMouseEnter={(data) => setHoveredCell(data)}
              onMouseLeave={() => setHoveredCell(null)}
            >
              {filteredData?.map((cell, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={cell?.color}
                  fillOpacity={selectedCells?.includes(cell?.id) ? 1 : 0.7}
                  stroke={selectedCells?.includes(cell?.id) ? '#000' : 'none'}
                  strokeWidth={selectedCells?.includes(cell?.id) ? 1 : 0}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        
        {/* Selection overlay */}
        {isSelectionMode && (
          <div className="absolute inset-0 bg-primary/5 border-2 border-dashed border-primary rounded-lg flex items-center justify-center">
            <div className="bg-surface border border-border rounded-lg p-4 text-center">
              <Icon name="MousePointer" size={24} className="text-primary mx-auto mb-2" />
              <p className="text-sm text-text-primary font-medium">Selection Mode Active</p>
              <p className="text-xs text-text-secondary">Click and drag to select cells</p>
            </div>
          </div>
        )}
      </div>
      {/* Cell Statistics */}
      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
        <div className="text-center">
          <p className="text-2xl font-bold text-text-primary">{cellStats?.total?.toLocaleString()}</p>
          <p className="text-sm text-text-secondary">Total Cells</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{cellStats?.selected?.toLocaleString()}</p>
          <p className="text-sm text-text-secondary">Selected</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-accent">{Object.keys(cellStats?.byType)?.length}</p>
          <p className="text-sm text-text-secondary">Cell Types</p>
        </div>
      </div>
    </div>
  );
};

export default UMAPVisualization;