import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const DifferentialExpressionTable = ({ onGeneSelect }) => {
  const [sortConfig, setSortConfig] = useState({ key: 'pValue', direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Mock differential expression data
  const mockDEData = [
    { gene: 'ATROGIN1', baseMean: 145.2, log2FC: 2.34, lfcSE: 0.23, stat: 10.17, pValue: 2.3e-24, padj: 1.1e-21, description: 'Muscle atrophy F-box protein' },
    { gene: 'MURF1', baseMean: 89.7, log2FC: 1.87, lfcSE: 0.19, stat: 9.84, pValue: 7.2e-23, padj: 1.7e-20, description: 'Muscle RING finger protein 1' },
    { gene: 'MSTN', baseMean: 67.3, log2FC: 2.12, lfcSE: 0.25, stat: 8.48, pValue: 2.3e-17, padj: 3.7e-15, description: 'Myostatin growth factor' },
    { gene: 'FOXO1', baseMean: 234.8, log2FC: 1.45, lfcSE: 0.18, stat: 8.06, pValue: 7.5e-16, padj: 9.1e-14, description: 'Forkhead box protein O1' },
    { gene: 'ACTA1', baseMean: 1247.6, log2FC: -0.89, lfcSE: 0.12, stat: -7.42, pValue: 1.2e-13, padj: 1.2e-11, description: 'Actin alpha 1 skeletal muscle' },
    { gene: 'MYH1', baseMean: 892.4, log2FC: -1.23, lfcSE: 0.17, stat: -7.24, pValue: 4.5e-13, padj: 3.6e-11, description: 'Myosin heavy chain 1' },
    { gene: 'CKM', baseMean: 2134.7, log2FC: -1.56, lfcSE: 0.22, stat: -7.09, pValue: 1.3e-12, padj: 9.0e-11, description: 'Creatine kinase M-type' },
    { gene: 'IGF1', baseMean: 156.3, log2FC: -0.94, lfcSE: 0.14, stat: -6.71, pValue: 1.9e-11, padj: 1.2e-9, description: 'Insulin-like growth factor 1' },
    { gene: 'TNNT3', baseMean: 445.2, log2FC: -0.67, lfcSE: 0.11, stat: -6.09, pValue: 1.1e-9, padj: 5.9e-8, description: 'Troponin T3 skeletal muscle' },
    { gene: 'PPARA', baseMean: 298.7, log2FC: -0.43, lfcSE: 0.08, stat: -5.38, pValue: 7.4e-8, padj: 3.6e-6, description: 'Peroxisome proliferator activated receptor alpha' },
    { gene: 'MYH2', baseMean: 678.9, log2FC: -0.78, lfcSE: 0.15, stat: -5.20, pValue: 2.0e-7, padj: 8.8e-6, description: 'Myosin heavy chain 2' },
    { gene: 'MYBPC1', baseMean: 234.5, log2FC: -0.56, lfcSE: 0.12, stat: -4.67, pValue: 3.0e-6, padj: 1.2e-4, description: 'Myosin binding protein C1' }
  ];

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig?.key === key && sortConfig?.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = [...mockDEData]?.sort((a, b) => {
    if (sortConfig?.key) {
      const aVal = a?.[sortConfig?.key];
      const bVal = b?.[sortConfig?.key];
      
      if (sortConfig?.direction === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    }
    return 0;
  });

  const paginatedData = sortedData?.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(sortedData?.length / itemsPerPage);

  const getSortIcon = (columnKey) => {
    if (sortConfig?.key !== columnKey) {
      return <Icon name="ArrowUpDown" size={14} className="text-text-secondary" />;
    }
    return sortConfig?.direction === 'asc' 
      ? <Icon name="ArrowUp" size={14} className="text-primary" />
      : <Icon name="ArrowDown" size={14} className="text-primary" />;
  };

  const getSignificanceColor = (padj) => {
    if (padj < 0.001) return 'text-success';
    if (padj < 0.01) return 'text-warning';
    if (padj < 0.05) return 'text-error';
    return 'text-text-secondary';
  };

  const getFoldChangeColor = (log2FC) => {
    if (log2FC > 0.5) return 'text-success bg-success/10';
    if (log2FC < -0.5) return 'text-error bg-error/10';
    return 'text-text-secondary bg-muted';
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-text-primary">Differential Expression Summary</h3>
            <p className="text-sm text-text-secondary">
              Statistical analysis of gene expression changes (Cachexia vs Control)
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
          >
            Export Results
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('gene')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>Gene</span>
                  {getSortIcon('gene')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('baseMean')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>Base Mean</span>
                  {getSortIcon('baseMean')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('log2FC')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>Log2 FC</span>
                  {getSortIcon('log2FC')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('stat')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>Stat</span>
                  {getSortIcon('stat')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('pValue')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>P-value</span>
                  {getSortIcon('pValue')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <button
                  onClick={() => handleSort('padj')}
                  className="flex items-center space-x-2 text-sm font-medium text-text-primary hover:text-primary"
                >
                  <span>Adj. P-value</span>
                  {getSortIcon('padj')}
                </button>
              </th>
              <th className="text-left p-3 border-b border-border">
                <span className="text-sm font-medium text-text-primary">Description</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedData?.map((row, index) => (
              <tr 
                key={row?.gene}
                className="hover:bg-muted/30 cursor-pointer transition-colors duration-150"
                onClick={() => onGeneSelect?.({ symbol: row?.gene, name: row?.description })}
              >
                <td className="p-3 border-b border-border">
                  <div className="font-medium text-text-primary">{row?.gene}</div>
                </td>
                <td className="p-3 border-b border-border">
                  <span className="text-sm text-text-secondary">{row?.baseMean?.toFixed(1)}</span>
                </td>
                <td className="p-3 border-b border-border">
                  <span className={`inline-block px-2 py-1 rounded text-sm font-medium ${getFoldChangeColor(row?.log2FC)}`}>
                    {row?.log2FC > 0 ? '+' : ''}{row?.log2FC?.toFixed(2)}
                  </span>
                </td>
                <td className="p-3 border-b border-border">
                  <span className="text-sm text-text-secondary">{row?.stat?.toFixed(2)}</span>
                </td>
                <td className="p-3 border-b border-border">
                  <span className="text-sm text-text-secondary font-mono">{row?.pValue?.toExponential(1)}</span>
                </td>
                <td className="p-3 border-b border-border">
                  <span className={`text-sm font-medium font-mono ${getSignificanceColor(row?.padj)}`}>
                    {row?.padj?.toExponential(1)}
                  </span>
                </td>
                <td className="p-3 border-b border-border">
                  <span className="text-sm text-text-secondary">{row?.description}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between p-4 border-t border-border bg-muted/30">
        <div className="text-sm text-text-secondary">
          Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, sortedData?.length)} of {sortedData?.length} genes
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronLeft"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
          />
          
          <div className="flex items-center space-x-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1 text-sm rounded transition-colors duration-150 ${
                    currentPage === pageNum
                      ? 'bg-primary text-white' :'text-text-secondary hover:bg-muted'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronRight"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          />
        </div>
      </div>
    </div>
  );
};

export default DifferentialExpressionTable;