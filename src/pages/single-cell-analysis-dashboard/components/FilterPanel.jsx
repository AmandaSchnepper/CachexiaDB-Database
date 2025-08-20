import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const FilterPanel = ({ 
  selectedCellTypes, 
  onCellTypesChange,
  selectedCondition,
  onConditionChange,
  algorithm,
  onAlgorithmChange,
  normalization,
  onNormalizationChange,
  onResetFilters
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const cellTypeOptions = [
    { value: 'Muscle Fiber', label: 'Muscle Fiber', description: 'Primary contractile cells' },
    { value: 'Satellite Cell', label: 'Satellite Cell', description: 'Muscle stem cells' },
    { value: 'Fibroblast', label: 'Fibroblast', description: 'Connective tissue cells' },
    { value: 'Macrophage', label: 'Macrophage', description: 'Immune cells' },
    { value: 'Endothelial', label: 'Endothelial', description: 'Blood vessel lining' },
    { value: 'Pericyte', label: 'Pericyte', description: 'Vascular support cells' }
  ];

  const conditionOptions = [
    { value: 'All', label: 'All Conditions' },
    { value: 'Control', label: 'Control' },
    { value: 'Cachexia', label: 'Cachexia' }
  ];

  const algorithmOptions = [
    { value: 'UMAP', label: 'UMAP', description: 'Uniform Manifold Approximation' },
    { value: 't-SNE', label: 't-SNE', description: 't-Distributed Stochastic Neighbor Embedding' },
    { value: 'PCA', label: 'PCA', description: 'Principal Component Analysis' }
  ];

  const normalizationOptions = [
    { value: 'LogNormalize', label: 'Log Normalization', description: 'Natural log transformation' },
    { value: 'SCTransform', label: 'SCTransform', description: 'Variance stabilizing transformation' },
    { value: 'CLR', label: 'CLR', description: 'Centered log-ratio transformation' }
  ];

  const handleCellTypeToggle = (cellType, checked) => {
    if (checked) {
      onCellTypesChange([...selectedCellTypes, cellType]);
    } else {
      onCellTypesChange(selectedCellTypes?.filter(ct => ct !== cellType));
    }
  };

  const handleSelectAll = () => {
    if (selectedCellTypes?.length === cellTypeOptions?.length) {
      onCellTypesChange([]);
    } else {
      onCellTypesChange(cellTypeOptions?.map(option => option?.value));
    }
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (selectedCellTypes?.length > 0 && selectedCellTypes?.length < cellTypeOptions?.length) count++;
    if (selectedCondition !== 'All') count++;
    if (algorithm !== 'UMAP') count++;
    if (normalization !== 'LogNormalize') count++;
    return count;
  };

  return (
    <div className="bg-surface border border-border rounded-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-2">
          <Icon name="Filter" size={20} className="text-primary" />
          <h3 className="font-semibold text-text-primary">Analysis Filters</h3>
          {getActiveFiltersCount() > 0 && (
            <span className="bg-primary text-white text-xs px-2 py-1 rounded-full">
              {getActiveFiltersCount()}
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            iconName="RotateCcw"
            iconSize={16}
            onClick={onResetFilters}
            disabled={getActiveFiltersCount() === 0}
          >
            Reset
          </Button>
          <Button
            variant="ghost"
            size="icon"
            iconName={isExpanded ? "ChevronUp" : "ChevronDown"}
            iconSize={16}
            onClick={() => setIsExpanded(!isExpanded)}
          />
        </div>
      </div>
      {/* Filter Content */}
      {isExpanded && (
        <div className="p-4 space-y-6">
          {/* Cell Type Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-text-primary">Cell Types</label>
              <Button
                variant="ghost"
                size="xs"
                onClick={handleSelectAll}
                className="text-xs"
              >
                {selectedCellTypes?.length === cellTypeOptions?.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
            
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {cellTypeOptions?.map((option) => (
                <div key={option?.value} className="flex items-start space-x-3 p-2 hover:bg-muted rounded-lg">
                  <Checkbox
                    checked={selectedCellTypes?.includes(option?.value)}
                    onChange={(e) => handleCellTypeToggle(option?.value, e?.target?.checked)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary">{option?.label}</p>
                    <p className="text-xs text-text-secondary">{option?.description}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-2 text-xs text-text-secondary">
              {selectedCellTypes?.length} of {cellTypeOptions?.length} selected
            </div>
          </div>

          {/* Condition Filter */}
          <div>
            <Select
              label="Condition"
              description="Compare specific conditions or view all"
              options={conditionOptions}
              value={selectedCondition}
              onChange={onConditionChange}
              className="mb-0"
            />
          </div>

          {/* Algorithm Selection */}
          <div>
            <Select
              label="Dimensionality Reduction"
              description="Algorithm for 2D visualization"
              options={algorithmOptions}
              value={algorithm}
              onChange={onAlgorithmChange}
              className="mb-0"
            />
          </div>

          {/* Normalization Method */}
          <div>
            <Select
              label="Normalization Method"
              description="Expression data normalization approach"
              options={normalizationOptions}
              value={normalization}
              onChange={onNormalizationChange}
              className="mb-0"
            />
          </div>

          {/* Quick Presets */}
          <div>
            <label className="text-sm font-medium text-text-primary mb-3 block">Quick Presets</label>
            <div className="grid grid-cols-1 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onCellTypesChange(['Muscle Fiber', 'Satellite Cell']);
                  onConditionChange('All');
                }}
                className="justify-start text-left"
              >
                <Icon name="Zap" size={16} className="mr-2" />
                Muscle-focused Analysis
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onCellTypesChange(['Macrophage', 'Fibroblast']);
                  onConditionChange('Cachexia');
                }}
                className="justify-start text-left"
              >
                <Icon name="Activity" size={16} className="mr-2" />
                Inflammation Profile
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onCellTypesChange(['Endothelial', 'Pericyte']);
                  onConditionChange('All');
                }}
                className="justify-start text-left"
              >
                <Icon name="Heart" size={16} className="mr-2" />
                Vascular Analysis
              </Button>
            </div>
          </div>

          {/* Data Quality Metrics */}
          <div className="pt-4 border-t border-border">
            <label className="text-sm font-medium text-text-primary mb-3 block">Data Quality</label>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-muted rounded p-2">
                <p className="text-text-secondary">Total Cells</p>
                <p className="font-bold text-text-primary">5,000</p>
              </div>
              <div className="bg-muted rounded p-2">
                <p className="text-text-secondary">Avg Genes/Cell</p>
                <p className="font-bold text-text-primary">2,847</p>
              </div>
              <div className="bg-muted rounded p-2">
                <p className="text-text-secondary">Avg UMIs/Cell</p>
                <p className="font-bold text-text-primary">8,432</p>
              </div>
              <div className="bg-muted rounded p-2">
                <p className="text-text-secondary">Mitochondrial %</p>
                <p className="font-bold text-text-primary">12.3%</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterPanel;