import React from 'react';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const ExpressionControls = ({ 
  expressionThreshold, 
  onThresholdChange,
  pValueCutoff,
  onPValueChange,
  fdrCutoff,
  onFdrChange,
  showOnlySignificant,
  onSignificantToggle,
  clusteringMethod,
  onClusteringChange
}) => {
  const clusteringOptions = [
    { value: 'hierarchical', label: 'Hierarchical Clustering' },
    { value: 'kmeans', label: 'K-means Clustering' },
    { value: 'none', label: 'No Clustering' }
  ];

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-4">
      <h3 className="text-sm font-semibold text-text-primary mb-3">Expression Controls</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Input
            type="range"
            label="Expression Threshold"
            description={`Log2(TPM + 1) ≥ ${expressionThreshold}`}
            min="0"
            max="10"
            step="0.1"
            value={expressionThreshold}
            onChange={(e) => onThresholdChange(parseFloat(e?.target?.value))}
          />
        </div>

        <div>
          <Input
            type="number"
            label="P-value Cutoff"
            description="Statistical significance threshold"
            min="0"
            max="1"
            step="0.001"
            value={pValueCutoff}
            onChange={(e) => onPValueChange(parseFloat(e?.target?.value))}
            placeholder="0.05"
          />
        </div>

        <div>
          <Input
            type="number"
            label="FDR Cutoff"
            description="False discovery rate threshold"
            min="0"
            max="1"
            step="0.001"
            value={fdrCutoff}
            onChange={(e) => onFdrChange(parseFloat(e?.target?.value))}
            placeholder="0.1"
          />
        </div>

        <div>
          <Select
            label="Clustering Method"
            description="Gene clustering algorithm"
            options={clusteringOptions}
            value={clusteringMethod}
            onChange={onClusteringChange}
          />
        </div>
      </div>
      <div className="flex items-center space-x-4 pt-2 border-t border-border">
        <Checkbox
          label="Show only significant genes"
          description="Filter genes by statistical significance"
          checked={showOnlySignificant}
          onChange={(e) => onSignificantToggle(e?.target?.checked)}
        />
        
        <div className="flex items-center space-x-2 text-sm text-text-secondary">
          <div className="w-3 h-3 bg-success rounded-full"></div>
          <span>Upregulated</span>
          <div className="w-3 h-3 bg-error rounded-full"></div>
          <span>Downregulated</span>
          <div className="w-3 h-3 bg-text-secondary rounded-full"></div>
          <span>Not significant</span>
        </div>
      </div>
    </div>
  );
};

export default ExpressionControls;