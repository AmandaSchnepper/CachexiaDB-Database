# CachexiaDB - Microarray Analysis Dashboard

## 📊 Descrição
Dashboard de análise de microarray para estudos de caquexia, com visualização de expressão diferencial através de Volcano Plots interativos.

## ✨ Funcionalidades
- **Volcano Plot Interativo**: Visualização de genes diferencialmente expressos
- **Controles Dinâmicos**: Ajuste de thresholds de p-value e fold change
- **Múltiplos Estudos**: Suporte a diferentes estudos de microarray
- **Interface Otimizada**: Performance ultra-rápida para grandes datasets
- **Backend Node.js**: API REST com PostgreSQL

## 🚀 Tecnologias
- **Frontend**: React + Vite + Tailwind CSS + Recharts
- **Backend**: Node.js + Express + PostgreSQL
- **Visualização**: Volcano Plots interativos
- **Performance**: Otimizações para datasets com 20k+ genes

## 📁 Estrutura do Projeto
```
src/
├── pages/microarray-analysis-dashboard/
│   ├── components/
│   │   ├── VolcanoPlot.jsx      # Volcano Plot otimizado
│   │   └── DatasetSelector.jsx  # Seletor de estudos
│   └── index.jsx                # Dashboard principal
├── utils/
│   └── dataService.js           # Serviço de dados otimizado
└── components/ui/                # Componentes de UI

database/backend_api/
└── server_corrected.js          # API backend otimizada
```

## 🔧 Instalação

### Frontend
```bash
npm install
npm run start
```

### Backend
```bash
cd database/backend_api
npm install
npm start
```

## 📊 Características do Volcano Plot
- **Labels Ajustadas**: Posicionamento inteligente dos nomes dos genes
- **Threshold Lines Escuras**: Linhas de referência bem visíveis
- **Seleção de Top Genes**: Baseada em p-value e magnitude do fold change
- **Eixos Dinâmicos**: Ajuste automático baseado nos dados
- **Performance Otimizada**: Renderização ultra-rápida

## 🎯 Status do Projeto
- ✅ **Volcano Plot Funcional**: Renderizando 20.551 genes
- ✅ **Interface Otimizada**: Performance drasticamente melhorada
- ✅ **Backend Estável**: Dados limpos e deduplicados
- ✅ **Sem Web Workers**: Cálculos locais otimizados

## 📈 Melhorias Implementadas
1. **Remoção de Duplicatas**: Backend processa dados antes do frontend
2. **Limpeza de Dados**: Eliminação de valores NA e inválidos
3. **Otimização de Performance**: Hooks simplificados e cálculos eficientes
4. **Interface Responsiva**: Controles instantâneos e gráfico fluido

## 🤝 Contribuição
Este projeto foi otimizado para máxima performance mantendo todas as funcionalidades do Volcano Plot original.

## 📝 Licença
Projeto acadêmico para análise de dados de microarray.
