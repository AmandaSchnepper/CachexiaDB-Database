import React from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const ControlBar = ({
  isDE,
  pValueThreshold,
  onPValueThresholdChange,
  foldChangeThreshold,
  onFoldChangeThresholdChange,
  onExportData,
  onResetFilters,
  isLoading
}) => {
  return (
    <div className="bg-card border border-border rounded-lg p-4 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        {/* Left side - Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
          {isDE && (
            <>
              {/* P-value Threshold */}
              <div className="flex items-center space-x-3">
                <label className="text-sm font-medium text-text-primary whitespace-nowrap">
                  P-value threshold:
                </label>
                <Input
                  type="number"
                  value={pValueThreshold}
                  onChange={(e) => onPValueThresholdChange(parseFloat(e.target.value))}
                  min="0"
                  max="1"
                  step="0.01"
                  className="w-20"
                  disabled={isLoading}
                />
              </div>

              {/* Fold Change Threshold */}
              <div className="flex items-center space-x-3">
                <label className="text-sm font-medium text-text-primary whitespace-nowrap">
                  Log2 FC threshold:
                </label>
                <Input
                  type="number"
                  value={foldChangeThreshold}
                  onChange={(e) => onFoldChangeThresholdChange(parseFloat(e.target.value))}
                  min="0"
                  step="0.1"
                  className="w-20"
                  disabled={isLoading}
                />
              </div>
            </>
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-center space-x-2 text-sm text-text-secondary">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              <span>Loading data...</span>
            </div>
          )}
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            disabled={isLoading}
            iconName="RotateCcw"
            iconSize={16}
          >
            Reset Filters
          </Button>
          
          <Button
            variant="default"
            size="sm"
            onClick={onExportData}
            disabled={isLoading}
            iconName="Download"
            iconSize={16}
          >
            Export Data
          </Button>
        </div>
      </div>

      {/* Additional Info */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between text-sm text-text-secondary">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Icon name="Info" size={14} />
              <span>
                {isDE 
                  ? 'Differential expression analysis with statistical significance testing'
                  : 'Gene expression data across samples'
                }
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
              <span>Upregulated</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span>Downregulated</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              <span>Not significant</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlBar; 