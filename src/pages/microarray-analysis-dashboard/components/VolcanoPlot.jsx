import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine, LabelList } from 'recharts';

const VolcanoPlot = ({ data }) => {
  const [pValueThreshold, setPValueThreshold] = useState(0.05);
  const [foldChangeThreshold, setFoldChangeThreshold] = useState(1.0);
  const [useAdjustedPValue, setUseAdjustedPValue] = useState(true);
  const [topGenesCount, setTopGenesCount] = useState(10);
  
  // Web Worker state
  const [processedData, setProcessedData] = useState({
    plotData: [],
    statistics: { upregulated: 0, downregulated: 0, notSignificant: 0 },
    topGenes: [],
    axisLimits: { xMin: -2, xMax: 2, yMin: 0, yMax: 5 }
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const workerRef = useRef(null);

  // Initialize Web Worker
  useEffect(() => {
    console.log('🔧 Inicializando Web Worker...');
    
    if (typeof Worker !== 'undefined') {
      try {
        // Try different paths for the worker
        const workerPaths = [
          '/workers/volcanoPlotWorker.js',
          './workers/volcanoPlotWorker.js',
          'workers/volcanoPlotWorker.js',
          `${window.location.origin}/workers/volcanoPlotWorker.js`
        ];
        
        let workerCreated = false;
        
        for (const path of workerPaths) {
          try {
            console.log(`🔄 Tentando criar Web Worker em: ${path}`);
            workerRef.current = new Worker(path);
            console.log('✅ Web Worker criado com sucesso!');
            workerCreated = true;
            break;
          } catch (pathError) {
            console.log(`❌ Falha no caminho ${path}:`, pathError.message);
          }
        }
        
        if (!workerCreated) {
          throw new Error('Não foi possível criar Web Worker em nenhum caminho');
        }
        
        workerRef.current.onmessage = function(e) {
          console.log('📥 Resposta recebida do Web Worker:', e.data);
          if (e.data.success) {
            setProcessedData(e.data);
            console.log('✅ Dados processados pelo Web Worker');
          } else {
            console.error('❌ Erro do Web Worker:', e.data.error);
          }
          setIsProcessing(false);
        };

        workerRef.current.onerror = function(error) {
          console.error('❌ Erro no Web Worker:', error);
          setIsProcessing(false);
        };
      } catch (error) {
        console.error('❌ Falha ao criar Web Worker:', error);
        workerRef.current = null;
      }
    } else {
      console.warn('⚠️ Web Workers não suportados neste navegador');
      workerRef.current = null;
    }

    return () => {
      if (workerRef.current) {
        console.log('🔄 Terminando Web Worker...');
        workerRef.current.terminate();
      }
    };
  }, []);

  // Process data with Web Worker
  useEffect(() => {
    if (!data || data.length === 0 || !workerRef.current) {
      console.log('🔄 Usando fallback processing (sem Web Worker)');
      setProcessedData({
        plotData: [],
        statistics: { upregulated: 0, downregulated: 0, notSignificant: 0 },
        topGenes: [],
        axisLimits: { xMin: -2, xMax: 2, yMin: 0, yMax: 5 }
      });
      return;
    }

    console.log('🚀 Enviando dados para Web Worker...');
    setIsProcessing(true);
    
    // Send data to worker
    workerRef.current.postMessage({
      data,
      pValueThreshold,
      foldChangeThreshold,
      useAdjustedPValue,
      topGenesCount
    });
  }, [data, pValueThreshold, foldChangeThreshold, useAdjustedPValue, topGenesCount]);

  // Fallback processing if Web Worker fails
  const fallbackProcessing = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        plotData: [],
        statistics: { upregulated: 0, downregulated: 0, notSignificant: 0 },
        topGenes: [],
        axisLimits: { xMin: -2, xMax: 2, yMin: 0, yMax: 5 }
      };
    }

    const result = [];
    let upregulated = 0;
    let downregulated = 0;
    let notSignificant = 0;
    
    // Create array with gene information for ranking
    const genesWithInfo = [];
    
    for (let i = 0; i < data.length; i++) {
      const gene = data[i];
      const pValue = useAdjustedPValue ? gene.adjustedPValue : gene.pValue;
      const log2FC = gene.log2FoldChange;
      
      // Skip invalid data
      if (!pValue || !log2FC || isNaN(pValue) || isNaN(log2FC)) {
        notSignificant++;
        continue;
      }

      // Determine significance
      let significance = 'notSignificant';
      if (Math.abs(log2FC) >= foldChangeThreshold && pValue <= pValueThreshold) {
        significance = log2FC > 0 ? 'upregulated' : 'downregulated';
        if (log2FC > 0) {
          upregulated++;
        } else {
          downregulated++;
        }
      } else {
        notSignificant++;
      }

      const plotPoint = {
        x: log2FC,
        y: -Math.log10(Math.max(pValue, 1e-300)),
        significance,
        geneSymbol: gene.geneSymbol || `Gene_${i}`,
        pValue: pValue,
        log2FC: log2FC
      };

      result.push(plotPoint);
      
      // Add to ranking array if significant
      if (significance !== 'notSignificant') {
        genesWithInfo.push({
          ...plotPoint,
          manhattanDistance: Math.abs(log2FC) + Math.abs(-Math.log10(Math.max(pValue, 1e-300))),
          euclideanDistance: Math.sqrt(Math.pow(log2FC, 2) + Math.pow(-Math.log10(Math.max(pValue, 1e-300)), 2))
        });
      }
    }

    // Sort by Manhattan distance (like VolcaNoseR) and get top genes
    genesWithInfo.sort((a, b) => b.manhattanDistance - a.manhattanDistance);
    const topGenes = genesWithInfo.slice(0, topGenesCount);

    // Calculate axis limits
    let xMin = Infinity, xMax = -Infinity;
    let yMax = -Infinity;

    for (let i = 0; i < result.length; i++) {
      const gene = result[i];
      if (gene.x < xMin) xMin = gene.x;
      if (gene.x > xMax) xMax = gene.x;
      if (gene.y > yMax) yMax = gene.y;
    }

    const axisLimits = {
      xMin: Math.floor(xMin * 1.1 * 10) / 10,
      xMax: Math.ceil(xMax * 1.1 * 10) / 10,
      yMin: 0,
      yMax: Math.ceil(yMax * 1.1 * 10) / 10
    };

    return {
      plotData: result,
      statistics: { upregulated, downregulated, notSignificant },
      topGenes,
      axisLimits
    };
  }, [data, pValueThreshold, foldChangeThreshold, useAdjustedPValue, topGenesCount]);

  // Use Web Worker data or fallback
  const { plotData, statistics, topGenes, axisLimits } = workerRef.current ? processedData : fallbackProcessing;

  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="text-center text-gray-500">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
          <p className="text-gray-600">Please select a study with differential expression data.</p>
        </div>
      </div>
    );
  }

  // Filter data by significance for separate rendering
  const notSignificantData = plotData.filter(gene => gene.significance === 'notSignificant');
  const downregulatedData = plotData.filter(gene => gene.significance === 'downregulated');
  const upregulatedData = plotData.filter(gene => gene.significance === 'upregulated');

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Controls */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Volcano Plot Controls</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label htmlFor="pValueThreshold" className="block text-sm font-medium text-gray-700 mb-2">
              P-value Threshold
            </label>
            <input
              id="pValueThreshold"
              type="number"
              min="0.001"
              max="0.1"
              step="0.001"
              value={pValueThreshold}
              onChange={(e) => setPValueThreshold(parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="foldChangeThreshold" className="block text-sm font-medium text-gray-700 mb-2">
              Log2 Fold Change Threshold
            </label>
            <input
              id="foldChangeThreshold"
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={foldChangeThreshold}
              onChange={(e) => setFoldChangeThreshold(parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              P-value Type
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={useAdjustedPValue}
                  onChange={() => setUseAdjustedPValue(true)}
                  className="mr-2"
                />
                Adjusted
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={!useAdjustedPValue}
                  onChange={() => setUseAdjustedPValue(false)}
                  className="mr-2"
                />
                Raw
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="topGenesCount" className="block text-sm font-medium text-gray-700 mb-2">
              Number of Labeled Genes
            </label>
            <select
              id="topGenesCount"
              value={topGenesCount}
              onChange={(e) => setTopGenesCount(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value={5}>5 genes</option>
              <option value={10}>10 genes</option>
              <option value={15}>15 genes</option>
              <option value={20}>20 genes</option>
              <option value={30}>30 genes</option>
              <option value={50}>50 genes</option>
            </select>
          </div>
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
              <span className="text-sm text-blue-700">Processing data with Web Worker...</span>
            </div>
          </div>
        )}
      </div>

      {/* Volcano Plot */}
      <div className="h-[600px] w-full mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart
            margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            
            <XAxis 
              type="number"
              dataKey="x"
              domain={[axisLimits.xMin, axisLimits.xMax]}
              label={{ 
                value: 'Log2 Fold Change', 
                position: 'insideBottom', 
                offset: -30 
              }}
              stroke="#64748B"
              tickFormatter={(value) => value.toFixed(1)}
            />
            
            <YAxis 
              type="number"
              dataKey="y"
              domain={[axisLimits.yMin, axisLimits.yMax]}
              label={{ 
                value: '-Log10 P-value', 
                angle: -90, 
                position: 'insideLeft' 
              }}
              stroke="#64748B"
              tickFormatter={(value) => value.toFixed(1)}
            />

            {/* Threshold lines - DARK */}
            <ReferenceLine 
              x={foldChangeThreshold} 
              stroke="#1F2937" 
              strokeWidth={3}
              strokeDasharray="5 5"
              label={{ 
                value: `FC = ${foldChangeThreshold}`, 
                position: 'top',
                fill: '#1F2937'
              }}
            />
            <ReferenceLine 
              x={-foldChangeThreshold} 
              stroke="#1F2937" 
              strokeWidth={3}
              strokeDasharray="5 5"
              label={{ 
                value: `FC = -${foldChangeThreshold}`, 
                position: 'top',
                fill: '#1F2937'
              }}
            />
            <ReferenceLine 
              y={-Math.log10(pValueThreshold)} 
              stroke="#1F2937" 
              strokeWidth={3}
              strokeDasharray="5 5"
              label={{ 
                value: `P = ${pValueThreshold}`, 
                position: 'right',
                fill: '#1F2937'
              }}
            />

            {/* Points - Not significant (background) */}
            <Scatter 
              data={notSignificantData}
              fill="#9CA3AF"
              opacity={0.6}
            />

            {/* Points - Downregulated (blue) */}
            <Scatter 
              data={downregulatedData}
              fill="#2563EB"
              opacity={0.8}
            />

            {/* Points - Upregulated (red) */}
            <Scatter 
              data={upregulatedData}
              fill="#DC2626"
              opacity={0.8}
            />

            {/* Top Genes with Labels */}
            <Scatter 
              data={topGenes}
              fill="transparent"
              stroke="#1F2937"
              strokeWidth={2}
              r={6}
            >
              <LabelList 
                dataKey="geneSymbol" 
                position="right"
                offset={10}
                fontSize={12}
                fontWeight="600"
                fill="#1F2937"
              />
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Statistics */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-red-600">
              {statistics.upregulated.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Upregulated</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {statistics.downregulated.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Downregulated</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-600">
              {statistics.notSignificant.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Not Significant</div>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600">
            <strong>Filters Applied:</strong> {useAdjustedPValue ? 'Adjusted' : 'Raw'} P-value ≤ {pValueThreshold}, 
            |Log2 Fold Change| ≥ {foldChangeThreshold}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Total Significant: {(statistics.upregulated + statistics.downregulated).toLocaleString()} genes
          </p>
          <p className="text-sm text-gray-400 mt-1">
            Plot showing {plotData.length.toLocaleString()} genes | Top {topGenes.length} genes labeled
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {workerRef.current ? 'Using Web Worker for optimal performance' : 'Using fallback processing'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default VolcanoPlot;