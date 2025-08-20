import React, { useState } from 'react';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

import Icon from '../../../components/AppIcon';

const ControlBar = ({ 
  selectedDataset,
  onDatasetChange,
  availableDatasets,
  pValueThreshold,
  onPValueThresholdChange,
  foldChangeThreshold,
  onFoldChangeThresholdChange,
  onExportData,
  onResetFilters,
  isLoading,
  error
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const datasetOptions = availableDatasets?.map(dataset => ({
    value: dataset.id,
    label: dataset.name,
    description: `${dataset.organism} - ${dataset.tissue} (${dataset.samples} samples)`
  })) || [];

  return (
    <div className="bg-card border border-border rounded-lg p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="Settings" size={20} className="text-primary" />
          <h2 className="text-lg font-semibold text-text-primary">Analysis Parameters</h2>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="RotateCcw"
            iconPosition="left"
            onClick={onResetFilters}
          >
            Reset
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconName={isExpanded ? "ChevronUp" : "ChevronDown"}
            iconPosition="right"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Collapse' : 'Expand'}
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">
        <Select
          label="Dataset"
          options={datasetOptions}
          value={selectedDataset}
          onChange={onDatasetChange}
          className="lg:col-span-2"
        />
        
        <div className="flex items-end">
          <Button
            variant="default"
            iconName="Download"
            iconPosition="left"
            onClick={onExportData}
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : 'Export Results'}
          </Button>
        </div>

        <div className="flex items-end">
          <Button
            variant="outline"
            iconName="RotateCcw"
            iconPosition="left"
            onClick={onResetFilters}
            className="w-full"
            disabled={isLoading}
          >
            Reset Filters
          </Button>
        </div>
      </div>
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-border">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              P-value Threshold
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="range"
                min="0.001"
                max="0.1"
                step="0.001"
                value={pValueThreshold}
                onChange={(e) => onPValueThresholdChange(parseFloat(e?.target?.value))}
                className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-sm font-medium text-text-primary min-w-[60px]">
                {pValueThreshold?.toFixed(3)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Log2 Fold Change
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={foldChangeThreshold}
                onChange={(e) => onFoldChangeThresholdChange(parseFloat(e?.target?.value))}
                className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-sm font-medium text-text-primary min-w-[60px]">
                ±{foldChangeThreshold?.toFixed(1)}
              </span>
            </div>
          </div>

                  <div className="flex items-center space-x-2">
          <Icon name="Database" size={16} className="text-text-secondary" />
          <span className="text-sm text-text-secondary">
            Active Dataset: <span className="font-medium text-text-primary">{selectedDataset}</span>
          </span>
        </div>

        {error && (
          <div className="flex items-center space-x-2">
            <Icon name="AlertTriangle" size={16} className="text-red-500" />
            <span className="text-sm text-red-500">
              Error: {error}
            </span>
          </div>
        )}
        </div>
      )}
    </div>
  );
};

export default ControlBar;