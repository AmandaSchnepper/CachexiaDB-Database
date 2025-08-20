import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../AppIcon';
import Button from './Button';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const navigationItems = [
    {
      label: 'Overview',
      path: '/gene-expression-overview-dashboard',
      icon: 'BarChart3',
      tooltip: 'Dataset exploration and expression pattern discovery'
    },
    {
      label: 'Single Cell',
      path: '/single-cell-analysis-dashboard',
      icon: 'Microscope',
      tooltip: 'scRNA-seq analysis with dimensionality reduction'
    },
    {
      label: 'RNA-Seq',
      path: '/differential-expression-analysis-dashboard',
      icon: 'TrendingUp',
      tooltip: 'Statistical comparison of expression changes'
    },
    {
      label: 'Microarray',
      path: '/microarray-analysis-dashboard',
      icon: 'Database',
      tooltip: 'Microarray data analysis and visualization'
    },
    {
      label: 'Comparison',
      path: '/dataset-comparison-dashboard',
      icon: 'GitCompare',
      tooltip: 'Cross-study validation and quality assessment'
    }
  ];

  const handleNavigation = (path) => {
    navigate(path);
  };

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (searchQuery?.trim()) {
      console.log('Searching for:', searchQuery);
    }
  };

  const isActiveTab = (path) => {
    return location?.pathname === path;
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface border-b border-border">
      <div className="flex items-center h-16 px-6">
        {/* Logo Section */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
            <Icon name="Database" size={20} color="white" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-semibold text-text-primary leading-tight">
              CachexiaDB
            </h1>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center ml-12 space-x-1">
          {navigationItems?.map((item) => (
            <button
              key={item?.path}
              onClick={() => handleNavigation(item?.path)}
              className={`
                relative flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium
                transition-all duration-150 ease-out group
                ${isActiveTab(item?.path)
                  ? 'bg-primary/10 text-primary border border-primary/20' :'text-text-secondary hover:text-text-primary hover:bg-muted'
                }
              `}
              title={item?.tooltip}
            >
              <Icon 
                name={item?.icon} 
                size={16} 
                color={isActiveTab(item?.path) ? 'var(--color-primary)' : 'currentColor'} 
              />
              <span>{item?.label}</span>
              {isActiveTab(item?.path) && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </nav>

        {/* Right Section */}
        <div className="flex items-center ml-auto space-x-4">
          {/* Global Search */}
          <div className="relative">
            <form onSubmit={handleSearchSubmit} className="flex items-center">
              <div className={`
                relative flex items-center transition-all duration-300 ease-in-out
                ${isSearchExpanded ? 'w-80' : 'w-64'}
              `}>
                <Icon 
                  name="Search" 
                  size={16} 
                  className="absolute left-3 text-text-secondary pointer-events-none" 
                />
                <input
                  type="text"
                  placeholder="Search genes, datasets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e?.target?.value)}
                  onFocus={() => setIsSearchExpanded(true)}
                  onBlur={() => setIsSearchExpanded(false)}
                  className="
                    w-full pl-10 pr-4 py-2 text-sm bg-muted border border-border rounded-lg
                    focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary
                    transition-all duration-150 ease-out
                  "
                />
              </div>
            </form>
          </div>

          {/* Dataset Context Indicator */}
          <div className="flex items-center space-x-2 px-3 py-2 bg-muted rounded-lg">
            <Icon name="Database" size={16} className="text-text-secondary" />
            <span className="text-sm font-medium text-text-primary">3 datasets</span>
            <Button
              variant="ghost"
              size="xs"
              iconName="ChevronDown"
              iconSize={14}
              className="h-6 px-2"
            >
              Active
            </Button>
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              iconName="Bell"
              iconSize={18}
              className="text-text-secondary hover:text-text-primary"
            />
            <Button
              variant="ghost"
              size="icon"
              iconName="Settings"
              iconSize={18}
              className="text-text-secondary hover:text-text-primary"
            />
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <Icon name="User" size={16} color="white" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;