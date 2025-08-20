import React from 'react';
import Select from '../../../components/ui/Select';

const DatasetSelector = ({ 
  datasets, 
  selectedDataset, 
  onDatasetChange
}) => {
  const datasetOptions = datasets?.map(dataset => ({
    value: dataset?.id?.toString(),
    label: `${dataset?.name} (${dataset?.organism}, ${dataset?.tissue})`,
    description: `Technology: ${dataset?.type}`
  })) || [];

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="mb-6">
        <div className="flex items-center space-x-3 mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Study Selection</h3>
        </div>
      </div>
      
      <div>
        <Select
          label="Select Study"
          description="Choose a microarray study for analysis"
          options={datasetOptions}
          value={selectedDataset}
          onChange={onDatasetChange}
          className="mb-4"
        />
        
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>{datasets?.length || 0} studies available</span>
          <span>Selected: {datasets?.find(d => d.id?.toString() === selectedDataset)?.name || 'None'}</span>
        </div>
      </div>
    </div>
  );
};

export default DatasetSelector;