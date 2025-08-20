import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const GeneRankingPanel = ({ 
  data, 
  selectedGenes, 
  onGeneSelect, 
  onGeneHighlight,
  sortBy = 'pValue',
  onSortChange,
  isDE = true
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const sortOptions = isDE ? [
    { value: 'pValue', label: 'P-value', icon: 'TrendingDown' },
    { value: 'adjustedPValue', label: 'Adj. P-value', icon: 'Filter' },
    { value: 'log2FoldChange', label: 'Fold Change', icon: 'BarChart3' },
    { value: 'baseMean', label: 'Base Mean', icon: 'Activity' }
  ] : [
    { value: 'meanExpression', label: 'Mean Expression', icon: 'BarChart3' },
    { value: 'geneSymbol', label: 'Gene Symbol', icon: 'Hash' }
  ];

  // Filter and sort data
  const processedData = useMemo(() => {
    let filtered = data;
    
    // Apply search filter
    if (searchQuery?.trim()) {
      filtered = filtered?.filter(gene => 
        gene?.geneSymbol?.toLowerCase()?.includes(searchQuery?.toLowerCase()) ||
        gene?.geneName?.toLowerCase()?.includes(searchQuery?.toLowerCase())
      );
    }
    
    // Sort data
    return filtered?.sort((a, b) => {
      switch (sortBy) {
        case 'pValue': case 'adjustedPValue':
          return a?.[sortBy] - b?.[sortBy];
        case 'log2FoldChange':
          return Math.abs(b?.[sortBy]) - Math.abs(a?.[sortBy]);
        case 'baseMean': case 'meanExpression':
          return b?.[sortBy] - a?.[sortBy];
        case 'geneSymbol':
          return a?.[sortBy]?.localeCompare(b?.[sortBy]);
        default:
          return 0;
      }
    });
  }, [data, searchQuery, sortBy, isDE]);

  // Pagination
  const totalPages = Math.ceil(processedData?.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = processedData?.slice(startIndex, startIndex + itemsPerPage);

  const getSignificanceColor = (gene) => {
    if (isDE) {
      if (gene?.pValue <= 0.05 && Math.abs(gene?.log2FoldChange) >= 1) {
        return gene?.log2FoldChange > 0 ? 'text-emerald-600' : 'text-blue-600';
      }
    } else {
      if (gene?.meanExpression > 5) return 'text-emerald-600';
      if (gene?.meanExpression > 3) return 'text-blue-600';
    }
    return 'text-text-secondary';
  };

  const getSignificanceBadge = (gene) => {
    if (isDE) {
      if (gene?.pValue <= 0.001) return 'bg-red-100 text-red-800 border-red-200';
      if (gene?.pValue <= 0.01) return 'bg-orange-100 text-orange-800 border-orange-200';
      if (gene?.pValue <= 0.05) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      return 'bg-gray-100 text-gray-600 border-gray-200';
    } else {
      if (gene?.meanExpression > 5) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      if (gene?.meanExpression > 3) return 'bg-blue-100 text-blue-800 border-blue-200';
      return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const getSignificanceSymbol = (gene) => {
    if (isDE) {
      if (gene?.pValue < 0.001) return '***';
      if (gene?.pValue < 0.01) return '**';
      if (gene?.pValue < 0.05) return '*';
      return 'ns';
    } else {
      if (gene?.meanExpression > 5) return 'High';
      if (gene?.meanExpression > 3) return 'Med';
      return 'Low';
    }
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Icon name="List" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Gene Rankings</h3>
        </div>
        <span className="text-sm text-text-secondary">
          {processedData?.length?.toLocaleString()} genes
        </span>
      </div>
      {/* Search and Sort Controls */}
      <div className="space-y-3 mb-4">
        <Input
          type="search"
          placeholder="Search genes..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e?.target?.value);
            setCurrentPage(1);
          }}
          className="w-full"
        />
        
        <div className="flex flex-wrap gap-2">
          {sortOptions?.map(option => (
            <Button
              key={option?.value}
              variant={sortBy === option?.value ? "default" : "outline"}
              size="sm"
              iconName={option?.icon}
              iconPosition="left"
              onClick={() => onSortChange(option?.value)}
              className="text-xs"
            >
              {option?.label}
            </Button>
          ))}
        </div>
      </div>
      {/* Gene List */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-2">
          {paginatedData?.map((gene, index) => (
            <div
              key={gene?.geneSymbol}
              className={`
                p-3 rounded-lg border cursor-pointer transition-all duration-150
                ${selectedGenes?.includes(gene?.geneSymbol)
                  ? 'bg-primary/10 border-primary/30' :'bg-muted/50 border-border hover:bg-muted'
                }
              `}
              onClick={() => onGeneSelect(gene?.geneSymbol)}
              onMouseEnter={() => onGeneHighlight(gene?.geneSymbol)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-text-primary truncate">
                      {gene?.geneSymbol}
                    </span>
                    <span className={`
                      px-2 py-0.5 text-xs rounded-full border font-medium
                      ${getSignificanceBadge(gene)}
                    `}>
                      {getSignificanceSymbol(gene)}
                    </span>
                  </div>
                  
                  {gene?.geneName && (
                    <div className="text-xs text-text-secondary mb-2 truncate">
                      {gene?.geneName}
                    </div>
                  )}
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {isDE ? (
                      <>
                        <div>
                          <span className="text-text-secondary">Log2 FC:</span>
                          <span className={`ml-1 font-medium ${getSignificanceColor(gene)}`}>
                            {gene?.log2FoldChange > 0 ? '+' : ''}{gene?.log2FoldChange?.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-text-secondary">P-val:</span>
                          <span className="ml-1 font-medium text-text-primary">
                            {gene?.pValue?.toExponential(1)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-text-secondary">Mean Exp:</span>
                          <span className={`ml-1 font-medium ${getSignificanceColor(gene)}`}>
                            {gene?.meanExpression?.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-text-secondary">Samples:</span>
                          <span className="ml-1 font-medium text-text-primary">
                            {gene?.samples?.length}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-col items-end space-y-1">
                  <span className="text-xs text-text-secondary">
                    #{startIndex + index + 1}
                  </span>
                  {selectedGenes?.includes(gene?.geneSymbol) && (
                    <Icon name="Check" size={16} className="text-primary" />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronLeft"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
          >
            Previous
          </Button>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-text-secondary">
              Page {currentPage} of {totalPages}
            </span>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronRight"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          >
            Next
          </Button>
        </div>
      )}
      {/* Selection Summary */}
      {selectedGenes?.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-sm text-text-secondary">
              {selectedGenes?.length} genes selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              iconName="X"
              onClick={() => selectedGenes?.forEach(gene => onGeneSelect(gene))}
            >
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneRankingPanel; 