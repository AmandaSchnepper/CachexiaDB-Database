import React, { useState } from 'react';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import Icon from '../../../components/AppIcon';

const DatasetSelector = ({ selectedDatasets, onDatasetChange, onRefresh }) => {
  const [isLoading, setIsLoading] = useState(false);

  const datasetOptions = [
    { 
      value: 'GSE123456', 
      label: 'Muscle Cachexia RNA-seq (n=48)',
      description: 'Skeletal muscle biopsies from cancer cachexia patients'
    },
    { 
      value: 'GSE789012', 
      label: 'Cardiac Tissue scRNA-seq (n=12,450 cells)',
      description: 'Single-cell analysis of cardiac tissue in cachexia'
    },
    { 
      value: 'GSE345678', 
      label: 'Adipose Tissue Bulk RNA-seq (n=32)',
      description: 'Subcutaneous adipose tissue expression profiling'
    },
    { 
      value: 'GSE901234', 
      label: 'Liver Metabolism Study (n=24)',
      description: 'Hepatic gene expression in metabolic dysfunction'
    },
    { 
      value: 'GSE567890', 
      label: 'Multi-tissue Comparison (n=96)',
      description: 'Cross-tissue analysis of cachexia progression'
    }
  ];

  const handleRefresh = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    onRefresh?.();
    setIsLoading(false);
  };

  return (
    <div className="flex items-center space-x-4">
      <div className="flex-1 max-w-md">
        <Select
          label="Active Datasets"
          description="Select datasets for comparative analysis"
          options={datasetOptions}
          value={selectedDatasets}
          onChange={onDatasetChange}
          multiple
          searchable
          clearable
          placeholder="Choose datasets..."
        />
      </div>
      <div className="flex items-center space-x-2 pt-6">
        <Button
          variant="outline"
          size="sm"
          iconName="RefreshCw"
          iconPosition="left"
          loading={isLoading}
          onClick={handleRefresh}
        >
          Refresh
        </Button>
        
        <div className="flex items-center space-x-2 px-3 py-2 bg-muted rounded-lg">
          <Icon name="Database" size={16} className="text-text-secondary" />
          <span className="text-sm font-medium text-text-primary">
            {selectedDatasets?.length} selected
          </span>
        </div>
      </div>
    </div>
  );
};

export default DatasetSelector;