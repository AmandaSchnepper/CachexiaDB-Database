import React, { useState } from 'react';
import Select from '../../../components/ui/Select';

import Button from '../../../components/ui/Button';
import Icon from '../../../components/AppIcon';

const DatasetSelector = ({ selectedDatasets, onDatasetChange, availableDatasets }) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [normalizationMethod, setNormalizationMethod] = useState('tpm');
  const [correlationAlgorithm, setCorrelationAlgorithm] = useState('pearson');
  const [qualityThreshold, setQualityThreshold] = useState(0.8);

  const normalizationOptions = [
    { value: 'tpm', label: 'TPM (Transcripts Per Million)' },
    { value: 'fpkm', label: 'FPKM (Fragments Per Kilobase Million)' },
    { value: 'cpm', label: 'CPM (Counts Per Million)' },
    { value: 'log2', label: 'Log2 Transformed' }
  ];

  const correlationOptions = [
    { value: 'pearson', label: 'Pearson Correlation' },
    { value: 'spearman', label: 'Spearman Correlation' },
    { value: 'kendall', label: 'Kendall Tau' }
  ];

  const datasetOptions = availableDatasets?.map(dataset => ({
    value: dataset?.id,
    label: `${dataset?.name} (${dataset?.samples} samples)`,
    description: `Batch: ${dataset?.batch} | Type: ${dataset?.type}`
  }));

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Icon name="Database" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Dataset Selection</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          iconName={showAdvanced ? "ChevronUp" : "ChevronDown"}
          iconPosition="right"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          Advanced Options
        </Button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <Select
            label="Select Datasets"
            description="Choose datasets for comparison analysis"
            multiple
            searchable
            clearable
            options={datasetOptions}
            value={selectedDatasets}
            onChange={onDatasetChange}
            className="mb-4"
          />
          
          <div className="flex items-center justify-between text-sm text-text-secondary">
            <span>{selectedDatasets?.length} datasets selected</span>
            <span>Total samples: {availableDatasets?.filter(d => selectedDatasets?.includes(d?.id))?.reduce((sum, d) => sum + d?.samples, 0)}</span>
          </div>
        </div>

        {showAdvanced && (
          <div className="space-y-4">
            <Select
              label="Normalization Method"
              options={normalizationOptions}
              value={normalizationMethod}
              onChange={setNormalizationMethod}
            />
            
            <Select
              label="Correlation Algorithm"
              options={correlationOptions}
              value={correlationAlgorithm}
              onChange={setCorrelationAlgorithm}
            />
            
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Quality Threshold: {qualityThreshold}
              </label>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={qualityThreshold}
                onChange={(e) => setQualityThreshold(parseFloat(e?.target?.value))}
                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-text-secondary mt-1">
                <span>0.5</span>
                <span>1.0</span>
              </div>
            </div>
          </div>
        )}
      </div>
      {selectedDatasets?.length > 0 && (
        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h4 className="text-sm font-medium text-text-primary mb-3">Selected Dataset Summary</h4>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-text-secondary">RNA-seq:</span>
              <span className="ml-2 font-medium text-text-primary">
                {availableDatasets?.filter(d => selectedDatasets?.includes(d?.id) && d?.type === 'RNA-seq')?.length}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">scRNA-seq:</span>
              <span className="ml-2 font-medium text-text-primary">
                {availableDatasets?.filter(d => selectedDatasets?.includes(d?.id) && d?.type === 'scRNA-seq')?.length}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">Batches:</span>
              <span className="ml-2 font-medium text-text-primary">
                {new Set(availableDatasets.filter(d => selectedDatasets.includes(d.id)).map(d => d.batch))?.size}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">Conditions:</span>
              <span className="ml-2 font-medium text-text-primary">
                {new Set(availableDatasets.filter(d => selectedDatasets.includes(d.id)).map(d => d.condition))?.size}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatasetSelector;