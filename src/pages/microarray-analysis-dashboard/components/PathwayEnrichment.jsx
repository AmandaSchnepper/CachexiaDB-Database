import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const PathwayEnrichment = ({ selectedGenes, onPathwayClick }) => {
  const [selectedDatabase, setSelectedDatabase] = useState('GO_BP');
  const [sortBy, setSortBy] = useState('pValue');

  // Mock pathway enrichment data
  const pathwayData = useMemo(() => {
    const databases = {
      'GO_BP': [
        {
          id: 'GO:0006412',
          name: 'Translation',
          description: 'The cellular metabolic process in which a protein is formed',
          pValue: 2.3e-15,
          adjustedPValue: 4.1e-13,
          geneCount: 45,
          totalGenes: 312,
          enrichmentScore: 8.2,
          genes: ['RPL3', 'RPL4', 'RPS6', 'EIF4E', 'EIF2S1']
        },
        {
          id: 'GO:0006614',
          name: 'SRP-dependent cotranslational protein targeting to membrane',
          description: 'The targeting of proteins to a membrane that occurs during translation',
          pValue: 1.8e-12,
          adjustedPValue: 1.6e-10,
          geneCount: 28,
          totalGenes: 89,
          enrichmentScore: 7.9,
          genes: ['SRP9', 'SRP14', 'SRP19', 'SEC61A1', 'SSR1']
        },
        {
          id: 'GO:0042254',
          name: 'Ribosome biogenesis',
          description: 'A cellular process that results in the biosynthesis of constituent macromolecules',
          pValue: 5.2e-10,
          adjustedPValue: 3.1e-8,
          geneCount: 32,
          totalGenes: 156,
          enrichmentScore: 6.8,
          genes: ['RRP9', 'NOP2', 'FBL', 'DKC1', 'NHP2']
        },
        {
          id: 'GO:0006413',
          name: 'Translational initiation',
          description: 'The process preceding formation of the peptide bond',
          pValue: 8.7e-9,
          adjustedPValue: 3.9e-7,
          geneCount: 22,
          totalGenes: 98,
          enrichmentScore: 6.2,
          genes: ['EIF4G1', 'EIF4E', 'EIF2S1', 'EIF3A', 'EIF1AX']
        },
        {
          id: 'GO:0000184',
          name: 'Nuclear-transcribed mRNA catabolic process',
          description: 'The chemical reactions and pathways resulting in the breakdown of mRNA',
          pValue: 2.1e-8,
          adjustedPValue: 7.5e-7,
          geneCount: 19,
          totalGenes: 87,
          enrichmentScore: 5.9,
          genes: ['XRN1', 'DCP2', 'EDC3', 'LSM1', 'PAT1']
        }
      ],
      'KEGG': [
        {
          id: 'hsa03010',
          name: 'Ribosome',
          description: 'Ribosomal proteins and ribosome biogenesis',
          pValue: 1.2e-18,
          adjustedPValue: 1.4e-16,
          geneCount: 52,
          totalGenes: 137,
          enrichmentScore: 9.1,
          genes: ['RPL3', 'RPL4', 'RPS6', 'RPS3', 'RPL7']
        },
        {
          id: 'hsa04141',
          name: 'Protein processing in endoplasmic reticulum',
          description: 'Protein folding and quality control in the ER',
          pValue: 3.4e-12,
          adjustedPValue: 2.0e-10,
          geneCount: 38,
          totalGenes: 165,
          enrichmentScore: 7.6,
          genes: ['HSPA5', 'CALR', 'CANX', 'ERO1A', 'PDIA3']
        },
        {
          id: 'hsa03013',
          name: 'RNA transport',
          description: 'Nuclear import and export of RNA molecules',
          pValue: 7.8e-10,
          adjustedPValue: 3.1e-8,
          geneCount: 29,
          totalGenes: 142,
          enrichmentScore: 6.5,
          genes: ['EIF4E', 'EIF4G1', 'PABPC1', 'XPO1', 'RAN']
        }
      ],
      'Reactome': [
        {
          id: 'R-HSA-72613',
          name: 'Eukaryotic Translation Initiation',
          description: 'Formation of the 43S pre-initiation complex',
          pValue: 4.5e-14,
          adjustedPValue: 6.7e-12,
          geneCount: 41,
          totalGenes: 108,
          enrichmentScore: 8.5,
          genes: ['EIF4E', 'EIF4G1', 'EIF2S1', 'EIF3A', 'EIF1AX']
        },
        {
          id: 'R-HSA-72764',
          name: 'Eukaryotic Translation Elongation',
          description: 'Elongation of the nascent polypeptide chain',
          pValue: 1.2e-11,
          adjustedPValue: 8.9e-10,
          geneCount: 35,
          totalGenes: 87,
          enrichmentScore: 7.8,
          genes: ['EEF1A1', 'EEF2', 'EEF1B2', 'EEF1G', 'EEF1D']
        }
      ]
    };

    return databases?.[selectedDatabase] || [];
  }, [selectedDatabase]);

  const sortedPathways = useMemo(() => {
    return [...pathwayData]?.sort((a, b) => {
      switch (sortBy) {
        case 'pValue':
          return a?.pValue - b?.pValue;
        case 'enrichmentScore':
          return b?.enrichmentScore - a?.enrichmentScore;
        case 'geneCount':
          return b?.geneCount - a?.geneCount;
        default:
          return 0;
      }
    });
  }, [pathwayData, sortBy]);

  const chartData = sortedPathways?.slice(0, 10)?.map(pathway => ({
    ...pathway,
    negLogP: -Math.log10(pathway?.pValue),
    displayName: pathway?.name?.length > 30 ? pathway?.name?.substring(0, 30) + '...' : pathway?.name
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload?.length) {
      const data = payload?.[0]?.payload;
      return (
        <div className="bg-card border border-border rounded-lg p-4 shadow-lg max-w-sm">
          <div className="font-semibold text-text-primary mb-2">{data?.name}</div>
          <div className="text-sm text-text-secondary mb-3">{data?.description}</div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">P-value:</span>
              <span className="font-medium text-text-primary">{data?.pValue?.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Genes:</span>
              <span className="font-medium text-text-primary">{data?.geneCount}/{data?.totalGenes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Enrichment:</span>
              <span className="font-medium text-text-primary">{data?.enrichmentScore?.toFixed(1)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const databases = [
    { value: 'GO_BP', label: 'GO Biological Process', icon: 'GitBranch' },
    { value: 'KEGG', label: 'KEGG Pathways', icon: 'Network' },
    { value: 'Reactome', label: 'Reactome', icon: 'Workflow' }
  ];

  const sortOptions = [
    { value: 'pValue', label: 'P-value', icon: 'TrendingDown' },
    { value: 'enrichmentScore', label: 'Enrichment Score', icon: 'BarChart3' },
    { value: 'geneCount', label: 'Gene Count', icon: 'Hash' }
  ];

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="Network" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-text-primary">Pathway Enrichment</h3>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm text-text-secondary">
            {selectedGenes?.length} genes selected
          </span>
        </div>
      </div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-text-primary">Database:</span>
          {databases?.map(db => (
            <Button
              key={db?.value}
              variant={selectedDatabase === db?.value ? "default" : "outline"}
              size="sm"
              iconName={db?.icon}
              iconPosition="left"
              onClick={() => setSelectedDatabase(db?.value)}
            >
              {db?.label}
            </Button>
          ))}
        </div>
        
        <div className="w-px h-6 bg-border mx-2"></div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-text-primary">Sort by:</span>
          {sortOptions?.map(option => (
            <Button
              key={option?.value}
              variant={sortBy === option?.value ? "default" : "ghost"}
              size="sm"
              iconName={option?.icon}
              iconPosition="left"
              onClick={() => setSortBy(option?.value)}
            >
              {option?.label}
            </Button>
          ))}
        </div>
      </div>
      {/* Enrichment Chart */}
      <div className="h-80 mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="horizontal"
            margin={{ top: 20, right: 30, left: 200, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis 
              type="number" 
              label={{ value: '-Log10 P-value', position: 'insideBottom', offset: -10 }}
              stroke="#64748B"
            />
            <YAxis 
              type="category" 
              dataKey="displayName" 
              width={180}
              stroke="#64748B"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="negLogP" 
              fill="#2563EB"
              onClick={(data) => onPathwayClick && onPathwayClick(data)}
              className="cursor-pointer"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Pathway Details */}
      <div className="space-y-3">
        <h4 className="text-md font-semibold text-text-primary">Top Enriched Pathways</h4>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {sortedPathways?.slice(0, 5)?.map((pathway, index) => (
            <div
              key={pathway?.id}
              className="p-3 bg-muted/50 rounded-lg border border-border hover:bg-muted cursor-pointer transition-colors"
              onClick={() => onPathwayClick && onPathwayClick(pathway)}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-text-primary truncate">
                    {pathway?.name}
                  </div>
                  <div className="text-sm text-text-secondary mt-1">
                    {pathway?.description}
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="text-sm font-medium text-text-primary">
                    #{index + 1}
                  </div>
                  <div className="text-xs text-text-secondary">
                    {pathway?.pValue?.toExponential(1)}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  <span className="text-text-secondary">
                    Genes: <span className="font-medium text-text-primary">{pathway?.geneCount}</span>
                  </span>
                  <span className="text-text-secondary">
                    Score: <span className="font-medium text-text-primary">{pathway?.enrichmentScore?.toFixed(1)}</span>
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {pathway?.genes?.slice(0, 3)?.map(gene => (
                    <span
                      key={gene}
                      className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full"
                    >
                      {gene}
                    </span>
                  ))}
                  {pathway?.genes?.length > 3 && (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                      +{pathway?.genes?.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PathwayEnrichment; 