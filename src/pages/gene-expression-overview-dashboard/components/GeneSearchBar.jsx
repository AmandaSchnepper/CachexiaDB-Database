import React, { useState, useRef, useEffect } from 'react';
import Input from '../../../components/ui/Input';
import Icon from '../../../components/AppIcon';

const GeneSearchBar = ({ onGeneSelect, selectedGenes = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef(null);

  // Mock gene database for autocomplete
  const geneDatabase = [
    { symbol: 'ACTA1', name: 'Actin Alpha 1', type: 'Structural protein', expression: 'High' },
    { symbol: 'MYH1', name: 'Myosin Heavy Chain 1', type: 'Motor protein', expression: 'Medium' },
    { symbol: 'TNNT3', name: 'Troponin T3', type: 'Regulatory protein', expression: 'High' },
    { symbol: 'CKM', name: 'Creatine Kinase M', type: 'Metabolic enzyme', expression: 'High' },
    { symbol: 'MSTN', name: 'Myostatin', type: 'Growth factor', expression: 'Low' },
    { symbol: 'IGF1', name: 'Insulin-like Growth Factor 1', type: 'Growth factor', expression: 'Medium' },
    { symbol: 'FOXO1', name: 'Forkhead Box O1', type: 'Transcription factor', expression: 'Medium' },
    { symbol: 'MURF1', name: 'Muscle RING Finger 1', type: 'E3 ligase', expression: 'High' },
    { symbol: 'ATROGIN1', name: 'Atrogin-1/MAFbx', type: 'E3 ligase', expression: 'High' },
    { symbol: 'PPARA', name: 'Peroxisome Proliferator Activated Receptor Alpha', type: 'Nuclear receptor', expression: 'Medium' }
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef?.current && !searchRef?.current?.contains(event?.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e) => {
    const query = e?.target?.value;
    setSearchQuery(query);

    if (query?.length > 1) {
      const filtered = geneDatabase?.filter(gene =>
        gene?.symbol?.toLowerCase()?.includes(query?.toLowerCase()) ||
        gene?.name?.toLowerCase()?.includes(query?.toLowerCase())
      )?.slice(0, 8);
      setSuggestions(filtered);
      setIsOpen(true);
    } else {
      setSuggestions([]);
      setIsOpen(false);
    }
  };

  const handleGeneSelect = (gene) => {
    if (!selectedGenes?.find(g => g?.symbol === gene?.symbol)) {
      onGeneSelect([...selectedGenes, gene]);
    }
    setSearchQuery('');
    setSuggestions([]);
    setIsOpen(false);
  };

  const removeGene = (geneSymbol) => {
    onGeneSelect(selectedGenes?.filter(g => g?.symbol !== geneSymbol));
  };

  const getExpressionColor = (expression) => {
    switch (expression) {
      case 'High': return 'text-success';
      case 'Medium': return 'text-warning';
      case 'Low': return 'text-error';
      default: return 'text-text-secondary';
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative" ref={searchRef}>
        <Input
          type="search"
          placeholder="Search genes (e.g., ACTA1, MYH1, MSTN)..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="w-full"
        />
        
        {isOpen && suggestions?.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-card border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto">
            {suggestions?.map((gene) => (
              <button
                key={gene?.symbol}
                onClick={() => handleGeneSelect(gene)}
                className="w-full px-4 py-3 text-left hover:bg-muted transition-colors duration-150 border-b border-border last:border-b-0"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-text-primary">{gene?.symbol}</div>
                    <div className="text-sm text-text-secondary">{gene?.name}</div>
                    <div className="text-xs text-text-secondary">{gene?.type}</div>
                  </div>
                  <div className={`text-sm font-medium ${getExpressionColor(gene?.expression)}`}>
                    {gene?.expression}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {selectedGenes?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedGenes?.map((gene) => (
            <div
              key={gene?.symbol}
              className="flex items-center space-x-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
            >
              <span className="font-medium">{gene?.symbol}</span>
              <button
                onClick={() => removeGene(gene?.symbol)}
                className="hover:bg-primary/20 rounded-full p-0.5 transition-colors duration-150"
              >
                <Icon name="X" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GeneSearchBar;