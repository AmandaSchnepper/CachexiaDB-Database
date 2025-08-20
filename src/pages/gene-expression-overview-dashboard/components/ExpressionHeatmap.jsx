import React, { useState, useMemo } from 'react';

import Button from '../../../components/ui/Button';

const ExpressionHeatmap = ({ 
  selectedGenes = [], 
  selectedDatasets = [], 
  expressionThreshold = 2.0,
  onGeneClick 
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [selectedCells, setSelectedCells] = useState(new Set());

  // Mock expression data matrix
  const mockExpressionData = useMemo(() => {
    const samples = [
      'Control_1', 'Control_2', 'Control_3', 'Control_4',
      'Cachexia_1', 'Cachexia_2', 'Cachexia_3', 'Cachexia_4',
      'Severe_1', 'Severe_2', 'Severe_3', 'Severe_4'
    ];

    const genes = selectedGenes?.length > 0 ? selectedGenes?.map(g => g?.symbol) : [
      'ACTA1', 'MYH1', 'TNNT3', 'CKM', 'MSTN', 'IGF1', 'FOXO1', 'MURF1', 'ATROGIN1', 'PPARA',
      'MYH2', 'MYH4', 'TNNI1', 'TPM1', 'MYBPC1', 'ACTN2', 'ACTN3', 'DES', 'VIM', 'NEFL'
    ];

    return genes?.map(gene => ({
      gene,
      values: samples?.map(sample => {
        const baseExpression = Math.random() * 8 + 1;
        const condition = sample?.split('_')?.[0];
        let modifier = 1;
        
        if (condition === 'Cachexia') modifier = 0.7;
        if (condition === 'Severe') modifier = 0.4;
        
        // Some genes show opposite patterns
        if (['MSTN', 'MURF1', 'ATROGIN1', 'FOXO1']?.includes(gene)) {
          modifier = 2 - modifier;
        }
        
        return Math.max(0.1, baseExpression * modifier + (Math.random() - 0.5) * 2);
      })
    }));
  }, [selectedGenes]);

  const getExpressionColor = (value) => {
    const normalized = Math.min(Math.max(value / 8, 0), 1);
    const intensity = Math.round(normalized * 255);
    return `rgb(${255 - intensity}, ${255 - intensity * 0.5}, ${255})`;
  };

  const handleCellClick = (gene, sampleIndex) => {
    const cellKey = `${gene}-${sampleIndex}`;
    const newSelected = new Set(selectedCells);
    
    if (newSelected?.has(cellKey)) {
      newSelected?.delete(cellKey);
    } else {
      newSelected?.add(cellKey);
    }
    
    setSelectedCells(newSelected);
    onGeneClick?.(gene);
  };

  const handleZoom = (direction) => {
    setZoomLevel(prev => {
      if (direction === 'in') return Math.min(prev * 1.2, 3);
      return Math.max(prev / 1.2, 0.5);
    });
  };

  const samples = [
    'Control_1', 'Control_2', 'Control_3', 'Control_4',
    'Cachexia_1', 'Cachexia_2', 'Cachexia_3', 'Cachexia_4',
    'Severe_1', 'Severe_2', 'Severe_3', 'Severe_4'
  ];

  const getSampleGroupColor = (sample) => {
    if (sample?.startsWith('Control')) return 'bg-success/20';
    if (sample?.startsWith('Cachexia')) return 'bg-warning/20';
    if (sample?.startsWith('Severe')) return 'bg-error/20';
    return 'bg-muted';
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">Expression Heatmap</h3>
          <p className="text-sm text-text-secondary">
            {mockExpressionData?.length} genes × {samples?.length} samples
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="ZoomOut"
            onClick={() => handleZoom('out')}
            disabled={zoomLevel <= 0.5}
          />
          <span className="text-sm text-text-secondary px-2">
            {Math.round(zoomLevel * 100)}%
          </span>
          <Button
            variant="outline"
            size="sm"
            iconName="ZoomIn"
            onClick={() => handleZoom('in')}
            disabled={zoomLevel >= 3}
          />
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
          >
            Export
          </Button>
        </div>
      </div>
      <div className="overflow-auto max-h-96" style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}>
        <div className="min-w-max">
          {/* Sample headers */}
          <div className="flex sticky top-0 z-10 bg-card border-b border-border">
            <div className="w-24 p-2 border-r border-border bg-muted">
              <span className="text-xs font-medium text-text-secondary">Gene</span>
            </div>
            {samples?.map((sample, index) => (
              <div
                key={sample}
                className={`w-16 p-2 border-r border-border ${getSampleGroupColor(sample)}`}
              >
                <div className="text-xs font-medium text-text-primary transform -rotate-45 origin-bottom-left whitespace-nowrap">
                  {sample}
                </div>
              </div>
            ))}
          </div>

          {/* Expression matrix */}
          {mockExpressionData?.map((row, rowIndex) => (
            <div key={row?.gene} className="flex border-b border-border hover:bg-muted/50">
              <div className="w-24 p-2 border-r border-border bg-muted flex items-center">
                <button
                  onClick={() => onGeneClick?.(row?.gene)}
                  className="text-xs font-medium text-text-primary hover:text-primary transition-colors duration-150"
                >
                  {row?.gene}
                </button>
              </div>
              {row?.values?.map((value, colIndex) => {
                const cellKey = `${row?.gene}-${colIndex}`;
                const isSelected = selectedCells?.has(cellKey);
                const isAboveThreshold = value >= expressionThreshold;
                
                return (
                  <div
                    key={colIndex}
                    className={`w-16 h-8 border-r border-border cursor-pointer relative ${
                      isSelected ? 'ring-2 ring-primary' : ''
                    }`}
                    style={{ backgroundColor: getExpressionColor(value) }}
                    onClick={() => handleCellClick(row?.gene, colIndex)}
                    title={`${row?.gene} in ${samples?.[colIndex]}: ${value?.toFixed(2)} TPM`}
                  >
                    {isAboveThreshold && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1 h-1 bg-text-primary rounded-full"></div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="p-4 border-t border-border bg-muted/30">
        <div className="flex items-center justify-between text-xs text-text-secondary">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-gradient-to-r from-blue-100 to-blue-600 rounded"></div>
              <span>Expression Scale (0-8 TPM)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-text-primary rounded-full"></div>
              <span>Above threshold ({expressionThreshold})</span>
            </div>
          </div>
          <div>
            {selectedCells?.size > 0 && (
              <span>{selectedCells?.size} cells selected</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpressionHeatmap;