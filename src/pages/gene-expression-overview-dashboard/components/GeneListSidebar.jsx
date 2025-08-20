import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const GeneListSidebar = ({ selectedGenes = [], onGeneSelect, onAddToComparison }) => {
  const [sortBy, setSortBy] = useState('expression');
  const [filterQuery, setFilterQuery] = useState('');
  const [comparisonSet, setComparisonSet] = useState(new Set());

  // Mock gene data with expression statistics
  const mockGeneData = [
    { symbol: 'ACTA1', name: 'Actin Alpha 1', avgExpression: 7.2, foldChange: -0.8, pValue: 0.023, type: 'Structural' },
    { symbol: 'MYH1', name: 'Myosin Heavy Chain 1', avgExpression: 6.8, foldChange: -1.2, pValue: 0.001, type: 'Motor' },
    { symbol: 'TNNT3', name: 'Troponin T3', avgExpression: 5.9, foldChange: -0.6, pValue: 0.045, type: 'Regulatory' },
    { symbol: 'CKM', name: 'Creatine Kinase M', avgExpression: 8.1, foldChange: -1.5, pValue: 0.0001, type: 'Metabolic' },
    { symbol: 'MSTN', name: 'Myostatin', avgExpression: 3.2, foldChange: 2.1, pValue: 0.0003, type: 'Growth Factor' },
    { symbol: 'IGF1', name: 'Insulin-like Growth Factor 1', avgExpression: 4.5, foldChange: -0.9, pValue: 0.012, type: 'Growth Factor' },
    { symbol: 'FOXO1', name: 'Forkhead Box O1', avgExpression: 5.1, foldChange: 1.3, pValue: 0.008, type: 'Transcription Factor' },
    { symbol: 'MURF1', name: 'Muscle RING Finger 1', avgExpression: 4.8, foldChange: 1.8, pValue: 0.0002, type: 'E3 Ligase' },
    { symbol: 'ATROGIN1', name: 'Atrogin-1/MAFbx', avgExpression: 4.2, foldChange: 2.3, pValue: 0.0001, type: 'E3 Ligase' },
    { symbol: 'PPARA', name: 'PPAR Alpha', avgExpression: 5.7, foldChange: -0.4, pValue: 0.089, type: 'Nuclear Receptor' }
  ];

  const filteredGenes = mockGeneData?.filter(gene =>
    gene?.symbol?.toLowerCase()?.includes(filterQuery?.toLowerCase()) ||
    gene?.name?.toLowerCase()?.includes(filterQuery?.toLowerCase()) ||
    gene?.type?.toLowerCase()?.includes(filterQuery?.toLowerCase())
  );

  const sortedGenes = [...filteredGenes]?.sort((a, b) => {
    switch (sortBy) {
      case 'expression':
        return b?.avgExpression - a?.avgExpression;
      case 'foldChange':
        return Math.abs(b?.foldChange) - Math.abs(a?.foldChange);
      case 'pValue':
        return a?.pValue - b?.pValue;
      case 'alphabetical':
        return a?.symbol?.localeCompare(b?.symbol);
      default:
        return 0;
    }
  });

  const toggleComparisonSet = (geneSymbol) => {
    const newSet = new Set(comparisonSet);
    if (newSet?.has(geneSymbol)) {
      newSet?.delete(geneSymbol);
    } else {
      newSet?.add(geneSymbol);
    }
    setComparisonSet(newSet);
  };

  const getExpressionColor = (foldChange) => {
    if (foldChange > 0.5) return 'text-success';
    if (foldChange < -0.5) return 'text-error';
    return 'text-text-secondary';
  };

  const getSignificanceIcon = (pValue) => {
    if (pValue < 0.001) return { icon: 'Star', color: 'text-success' };
    if (pValue < 0.01) return { icon: 'Circle', color: 'text-warning' };
    if (pValue < 0.05) return { icon: 'Dot', color: 'text-text-secondary' };
    return null;
  };

  return (
    <div className="bg-card border border-border rounded-lg h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-text-primary">Gene List</h3>
          <Button
            variant="outline"
            size="sm"
            iconName="Plus"
            onClick={() => onAddToComparison?.(Array.from(comparisonSet))}
            disabled={comparisonSet?.size === 0}
          >
            Add ({comparisonSet?.size})
          </Button>
        </div>

        <div className="space-y-3">
          <Input
            type="search"
            placeholder="Filter genes..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e?.target?.value)}
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e?.target?.value)}
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="expression">Sort by Expression</option>
            <option value="foldChange">Sort by Fold Change</option>
            <option value="pValue">Sort by P-value</option>
            <option value="alphabetical">Sort Alphabetically</option>
          </select>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-1">
          {sortedGenes?.map((gene) => {
            const significance = getSignificanceIcon(gene?.pValue);
            const isInComparison = comparisonSet?.has(gene?.symbol);
            const isSelected = selectedGenes?.some(g => g?.symbol === gene?.symbol);

            return (
              <div
                key={gene?.symbol}
                className={`p-3 rounded-lg border transition-all duration-150 cursor-pointer ${
                  isSelected 
                    ? 'border-primary bg-primary/5' :'border-border hover:border-border hover:bg-muted/50'
                }`}
                onClick={() => onGeneSelect?.(gene)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-text-primary text-sm">{gene?.symbol}</h4>
                      {significance && (
                        <Icon 
                          name={significance?.icon} 
                          size={12} 
                          className={significance?.color} 
                        />
                      )}
                    </div>
                    <p className="text-xs text-text-secondary truncate">{gene?.name}</p>
                    <div className="flex items-center space-x-3 mt-2">
                      <span className="text-xs text-text-secondary">
                        Expr: {gene?.avgExpression?.toFixed(1)}
                      </span>
                      <span className={`text-xs font-medium ${getExpressionColor(gene?.foldChange)}`}>
                        FC: {gene?.foldChange > 0 ? '+' : ''}{gene?.foldChange?.toFixed(1)}
                      </span>
                      <span className="text-xs text-text-secondary">
                        p: {gene?.pValue?.toExponential(1)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 text-xs bg-muted text-text-secondary rounded">
                        {gene?.type}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={(e) => {
                      e?.stopPropagation();
                      toggleComparisonSet(gene?.symbol);
                    }}
                    className={`ml-2 p-1 rounded transition-colors duration-150 ${
                      isInComparison 
                        ? 'bg-primary text-white' :'bg-muted text-text-secondary hover:bg-border'
                    }`}
                  >
                    <Icon name={isInComparison ? 'Check' : 'Plus'} size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="p-4 border-t border-border bg-muted/30">
        <div className="text-xs text-text-secondary space-y-1">
          <div className="flex items-center justify-between">
            <span>Total genes: {sortedGenes?.length}</span>
            <span>Selected: {selectedGenes?.length}</span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Icon name="Star" size={10} className="text-success" />
              <span>p &lt; 0.001</span>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="Circle" size={10} className="text-warning" />
              <span>p &lt; 0.01</span>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="Dot" size={10} className="text-text-secondary" />
              <span>p &lt; 0.05</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneListSidebar;