// Web Worker para processamento de dados do Volcano Plot
console.log('🌐 Web Worker iniciado!');

self.onmessage = function(e) {
  console.log('📥 Web Worker recebeu mensagem:', e.data);
  
  const { data, pValueThreshold, foldChangeThreshold, useAdjustedPValue, topGenesCount } = e.data;
  
  try {
    console.log(`🔢 Processando ${data.length} genes...`);
    
    // Process data for plotting - ULTRA OPTIMIZED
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

    console.log(`✅ Processamento concluído: ${upregulated} upregulated, ${downregulated} downregulated, ${notSignificant} not significant`);

    // Sort by Manhattan distance (like VolcaNoseR) and get top genes
    genesWithInfo.sort((a, b) => b.manhattanDistance - a.manhattanDistance);
    const topGenes = genesWithInfo.slice(0, topGenesCount);

    console.log(`🏆 Top ${topGenes.length} genes selecionados`);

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

    console.log('📊 Eixos calculados:', axisLimits);

    // Send results back
    const response = {
      plotData: result,
      statistics: { upregulated, downregulated, notSignificant },
      topGenes,
      axisLimits,
      success: true
    };
    
    console.log('📤 Enviando resposta para main thread...');
    self.postMessage(response);

  } catch (error) {
    console.error('❌ Erro no Web Worker:', error);
    self.postMessage({
      error: error.message,
      success: false
    });
  }
};
