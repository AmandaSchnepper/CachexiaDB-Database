import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const CellTypeProportions = ({ selectedCondition, onCellTypeSelect }) => {
  // Mock cell type proportion data
  const proportionData = useMemo(() => {
    const cellTypes = [
      { name: 'Muscle Fiber', color: '#E74C3C' },
      { name: 'Satellite Cell', color: '#3498DB' },
      { name: 'Fibroblast', color: '#2ECC71' },
      { name: 'Macrophage', color: '#F39C12' },
      { name: 'Endothelial', color: '#9B59B6' },
      { name: 'Pericyte', color: '#1ABC9C' }
    ];

    const controlData = [
      { name: 'Muscle Fiber', value: 45, count: 1125 },
      { name: 'Satellite Cell', value: 15, count: 375 },
      { name: 'Fibroblast', value: 12, count: 300 },
      { name: 'Macrophage', value: 8, count: 200 },
      { name: 'Endothelial', value: 12, count: 300 },
      { name: 'Pericyte', value: 8, count: 200 }
    ];

    const cachexiaData = [
      { name: 'Muscle Fiber', value: 35, count: 875 }, // Decreased
      { name: 'Satellite Cell', value: 20, count: 500 }, // Increased
      { name: 'Fibroblast', value: 18, count: 450 }, // Increased
      { name: 'Macrophage', value: 15, count: 375 }, // Increased
      { name: 'Endothelial', value: 8, count: 200 }, // Decreased
      { name: 'Pericyte', value: 4, count: 100 } // Decreased
    ];

    return {
      control: controlData?.map(item => ({
        ...item,
        color: cellTypes?.find(ct => ct?.name === item?.name)?.color || '#666'
      })),
      cachexia: cachexiaData?.map(item => ({
        ...item,
        color: cellTypes?.find(ct => ct?.name === item?.name)?.color || '#666'
      })),
      comparison: cellTypes?.map(ct => {
        const control = controlData?.find(c => c?.name === ct?.name);
        const cachexia = cachexiaData?.find(c => c?.name === ct?.name);
        return {
          name: ct?.name,
          control: control?.value || 0,
          cachexia: cachexia?.value || 0,
          change: ((cachexia?.value || 0) - (control?.value || 0)),
          color: ct?.color
        };
      })
    };
  }, []);

  const currentData = selectedCondition === 'Control' ? proportionData?.control :
                     selectedCondition === 'Cachexia' ? proportionData?.cachexia :
                     proportionData?.comparison;

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload?.length) {
      const data = payload?.[0]?.payload;
      return (
        <div className="bg-surface border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-text-primary">{data?.name}</p>
          {data?.value !== undefined && (
            <>
              <p className="text-sm text-text-secondary">Percentage: {data?.value}%</p>
              <p className="text-sm text-text-secondary">Count: {data?.count?.toLocaleString()}</p>
            </>
          )}
          {data?.control !== undefined && (
            <>
              <p className="text-sm text-success">Control: {data?.control}%</p>
              <p className="text-sm text-error">Cachexia: {data?.cachexia}%</p>
              <p className={`text-sm font-medium ${data?.change > 0 ? 'text-error' : 'text-success'}`}>
                Change: {data?.change > 0 ? '+' : ''}{data?.change}%
              </p>
            </>
          )}
        </div>
      );
    }
    return null;
  };

  const handleCellTypeClick = (data) => {
    if (onCellTypeSelect) {
      onCellTypeSelect(data?.name);
    }
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">Cell Type Proportions</h3>
          <p className="text-sm text-text-secondary">
            {selectedCondition === 'All' ?'Comparative analysis across conditions'
              : `Distribution in ${selectedCondition} condition`
            }
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="PieChart"
            iconSize={16}
          >
            Pie Chart
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName="BarChart3"
            iconSize={16}
          >
            Bar Chart
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="bg-muted rounded-lg p-4">
          <h4 className="font-medium text-text-primary mb-4 text-center">
            {selectedCondition === 'All' ? 'Control vs Cachexia' : `${selectedCondition} Distribution`}
          </h4>
          
          {selectedCondition !== 'All' ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={currentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    onClick={handleCellTypeClick}
                    className="cursor-pointer"
                  >
                    {currentData?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry?.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proportionData?.comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
                    label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="control" fill="var(--color-success)" name="Control" />
                  <Bar dataKey="cachexia" fill="var(--color-error)" name="Cachexia" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Statistics Panel */}
        <div className="bg-muted rounded-lg p-4">
          <h4 className="font-medium text-text-primary mb-4">Cell Type Statistics</h4>
          
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {(selectedCondition === 'All' ? proportionData?.comparison : currentData)?.map((item, index) => (
              <div 
                key={index} 
                className="bg-surface rounded-lg p-3 cursor-pointer hover:bg-border transition-colors"
                onClick={() => handleCellTypeClick(item)}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: item?.color }}
                    />
                    <span className="font-medium text-text-primary text-sm">{item?.name}</span>
                  </div>
                  {selectedCondition !== 'All' && (
                    <span className="text-lg font-bold text-text-primary">{item?.value}%</span>
                  )}
                </div>
                
                {selectedCondition === 'All' ? (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="text-success">Control: {item?.control}%</div>
                    <div className="text-error">Cachexia: {item?.cachexia}%</div>
                    <div className={`col-span-2 font-medium ${
                      item?.change > 0 ? 'text-error' : item?.change < 0 ? 'text-success' : 'text-text-secondary'
                    }`}>
                      Change: {item?.change > 0 ? '+' : ''}{item?.change}%
                      {Math.abs(item?.change) > 5 && (
                        <Icon 
                          name={item?.change > 0 ? "TrendingUp" : "TrendingDown"} 
                          size={12} 
                          className="inline ml-1" 
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-text-secondary">
                    Count: {item?.count?.toLocaleString()} cells
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Summary Statistics */}
      <div className="mt-6 pt-4 border-t border-border">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-text-primary">
              {selectedCondition === 'All' ? '6' : currentData?.length}
            </p>
            <p className="text-sm text-text-secondary">Cell Types</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">
              {selectedCondition === 'Control' ? '2,500' :
               selectedCondition === 'Cachexia' ? '2,500' : '5,000'}
            </p>
            <p className="text-sm text-text-secondary">Total Cells</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-accent">
              {selectedCondition === 'All' 
                ? Math.max(...proportionData?.comparison?.map(item => Math.abs(item?.change)))?.toFixed(1) + '%'
                : Math.max(...currentData?.map(item => item?.value))?.toFixed(1) + '%'
              }
            </p>
            <p className="text-sm text-text-secondary">
              {selectedCondition === 'All' ? 'Max Change' : 'Dominant Type'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-success">
              {selectedCondition === 'All' 
                ? proportionData?.comparison?.filter(item => Math.abs(item?.change) > 5)?.length
                : currentData?.filter(item => item?.value > 10)?.length
              }
            </p>
            <p className="text-sm text-text-secondary">
              {selectedCondition === 'All' ? 'Significant Changes' : 'Major Types'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CellTypeProportions;