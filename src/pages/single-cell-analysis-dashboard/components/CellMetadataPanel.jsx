import React, { useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const CellMetadataPanel = ({ selectedCells, allCells, onExport }) => {
  // Calculate metadata statistics for selected cells
  const metadata = useMemo(() => {
    if (selectedCells?.length === 0) {
      return {
        totalCells: 0,
        cellTypes: {},
        conditions: {},
        clusters: {},
        avgGenes: 0,
        avgUMIs: 0,
        expressionRange: { min: 0, max: 0 }
      };
    }

    const selectedCellData = allCells?.filter(cell => selectedCells?.includes(cell?.id));
    
    const cellTypes = selectedCellData?.reduce((acc, cell) => {
      acc[cell.cellType] = (acc?.[cell?.cellType] || 0) + 1;
      return acc;
    }, {});

    const conditions = selectedCellData?.reduce((acc, cell) => {
      acc[cell.condition] = (acc?.[cell?.condition] || 0) + 1;
      return acc;
    }, {});

    const clusters = selectedCellData?.reduce((acc, cell) => {
      acc[cell.cluster] = (acc?.[cell?.cluster] || 0) + 1;
      return acc;
    }, {});

    const avgGenes = selectedCellData?.reduce((sum, cell) => sum + cell?.genes, 0) / selectedCellData?.length;
    const avgUMIs = selectedCellData?.reduce((sum, cell) => sum + cell?.umis, 0) / selectedCellData?.length;
    
    const expressions = selectedCellData?.map(cell => cell?.expression);
    const expressionRange = {
      min: Math.min(...expressions),
      max: Math.max(...expressions)
    };

    return {
      totalCells: selectedCellData?.length,
      cellTypes,
      conditions,
      clusters,
      avgGenes: Math.round(avgGenes),
      avgUMIs: Math.round(avgUMIs),
      expressionRange
    };
  }, [selectedCells, allCells]);

  const StatCard = ({ title, value, subtitle, icon, color = "text-primary" }) => (
    <div className="bg-muted rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <Icon name={icon} size={20} className={color} />
        <span className={`text-2xl font-bold ${color}`}>{value}</span>
      </div>
      <h4 className="font-medium text-text-primary text-sm">{title}</h4>
      {subtitle && <p className="text-xs text-text-secondary mt-1">{subtitle}</p>}
    </div>
  );

  const DistributionBar = ({ label, count, total, color }) => {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-medium text-text-primary">{label}</span>
          <span className="text-sm text-text-secondary">{count} ({percentage?.toFixed(1)}%)</span>
        </div>
        <div className="w-full bg-border rounded-full h-2">
          <div 
            className="h-2 rounded-full transition-all duration-300"
            style={{ 
              width: `${percentage}%`, 
              backgroundColor: color || 'var(--color-primary)' 
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">Cell Metadata</h3>
          <p className="text-sm text-text-secondary">
            {selectedCells?.length > 0 
              ? `${selectedCells?.length} cells selected` 
              : 'Select cells to view metadata'
            }
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          iconName="Download"
          iconSize={16}
          onClick={onExport}
          disabled={selectedCells?.length === 0}
        >
          Export
        </Button>
      </div>
      {selectedCells?.length === 0 ? (
        /* Empty State */
        (<div className="text-center py-12">
          <Icon name="MousePointer" size={48} className="text-text-secondary mx-auto mb-4" />
          <h4 className="text-lg font-medium text-text-primary mb-2">No Cells Selected</h4>
          <p className="text-text-secondary">
            Select cells in the UMAP visualization to view detailed metadata and statistics.
          </p>
        </div>)
      ) : (
        <div className="space-y-6">
          {/* Summary Statistics */}
          <div className="grid grid-cols-2 gap-4">
            <StatCard
              title="Average Genes"
              value={metadata?.avgGenes?.toLocaleString()}
              subtitle="per cell"
              icon="Dna"
              color="text-success"
            />
            <StatCard
              title="Average UMIs"
              value={metadata?.avgUMIs?.toLocaleString()}
              subtitle="per cell"
              icon="BarChart3"
              color="text-accent"
            />
          </div>

          {/* Expression Range */}
          <div className="bg-muted rounded-lg p-4">
            <h4 className="font-medium text-text-primary mb-3 flex items-center">
              <Icon name="TrendingUp" size={16} className="mr-2" />
              Expression Range
            </h4>
            <div className="flex items-center justify-between">
              <div className="text-center">
                <p className="text-lg font-bold text-text-primary">
                  {metadata?.expressionRange?.min?.toFixed(2)}
                </p>
                <p className="text-xs text-text-secondary">Minimum</p>
              </div>
              <div className="flex-1 mx-4">
                <div className="h-2 bg-gradient-to-r from-blue-200 to-red-500 rounded-full" />
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-text-primary">
                  {metadata?.expressionRange?.max?.toFixed(2)}
                </p>
                <p className="text-xs text-text-secondary">Maximum</p>
              </div>
            </div>
          </div>

          {/* Cell Type Distribution */}
          <div>
            <h4 className="font-medium text-text-primary mb-4 flex items-center">
              <Icon name="PieChart" size={16} className="mr-2" />
              Cell Type Distribution
            </h4>
            <div className="space-y-2">
              {Object.entries(metadata?.cellTypes)?.map(([cellType, count]) => (
                <DistributionBar
                  key={cellType}
                  label={cellType}
                  count={count}
                  total={metadata?.totalCells}
                  color={
                    cellType === 'Muscle Fiber' ? '#E74C3C' :
                    cellType === 'Satellite Cell' ? '#3498DB' :
                    cellType === 'Fibroblast' ? '#2ECC71' :
                    cellType === 'Macrophage' ? '#F39C12' :
                    cellType === 'Endothelial' ? '#9B59B6' : '#1ABC9C'
                  }
                />
              ))}
            </div>
          </div>

          {/* Condition Distribution */}
          <div>
            <h4 className="font-medium text-text-primary mb-4 flex items-center">
              <Icon name="Activity" size={16} className="mr-2" />
              Condition Distribution
            </h4>
            <div className="space-y-2">
              {Object.entries(metadata?.conditions)?.map(([condition, count]) => (
                <DistributionBar
                  key={condition}
                  label={condition}
                  count={count}
                  total={metadata?.totalCells}
                  color={condition === 'Control' ? 'var(--color-success)' : 'var(--color-error)'}
                />
              ))}
            </div>
          </div>

          {/* Cluster Distribution */}
          <div>
            <h4 className="font-medium text-text-primary mb-4 flex items-center">
              <Icon name="Layers" size={16} className="mr-2" />
              Cluster Distribution
            </h4>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(metadata?.clusters)?.map(([cluster, count]) => (
                <div key={cluster} className="bg-border rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-text-primary">{count}</p>
                  <p className="text-xs text-text-secondary">Cluster {cluster}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CellMetadataPanel;