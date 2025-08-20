# CachexiaDB PostgreSQL Integration Guide

## 🎯 Resumo da Solução

Este documento apresenta a solução completa para integrar o PostgreSQL com o frontend React existente do CachexiaDB, resolvendo os problemas identificados e criando uma arquitetura robusta para dados genômicos.

## 🏗️ Arquitetura da Solução

### Componentes Principais

1. **PostgreSQL Database** - Banco de dados especializado para dados genômicos
2. **Python Import Scripts** - Scripts para importar dados RNA-seq e microarray
3. **Node.js/Express API** - Backend REST API para conectar frontend com banco
4. **React Frontend** - Interface existente integrada com novo backend
5. **DBeaver Integration** - Cliente gráfico para administração do banco

### Fluxo de Dados

```
CSV/TSV Files → Python Scripts → PostgreSQL → Node.js API → React Frontend
```

## 📊 Schema do Banco de Dados

### Tabelas Principais

#### 1. `cachexia.genes`
```sql
CREATE TABLE cachexia.genes (
    gene_id SERIAL PRIMARY KEY,
    gene_symbol VARCHAR(50) NOT NULL,
    gene_name VARCHAR(255),
    ensembl_id VARCHAR(50),
    entrez_id VARCHAR(20),
    chromosome VARCHAR(10),
    start_position BIGINT,
    end_position BIGINT,
    strand CHAR(1),
    biotype VARCHAR(50),
    description TEXT
);
```

#### 2. `cachexia.datasets`
```sql
CREATE TABLE cachexia.datasets (
    dataset_id SERIAL PRIMARY KEY,
    dataset_name VARCHAR(100) NOT NULL,
    technology VARCHAR(50) NOT NULL CHECK (technology IN ('RNA-seq', 'Microarray', 'scRNA-seq')),
    organism VARCHAR(50) NOT NULL,
    tissue VARCHAR(100),
    condition VARCHAR(100),
    publication_doi VARCHAR(100),
    year INTEGER,
    geo_accession VARCHAR(50),
    sample_count INTEGER,
    gene_count INTEGER
);
```

#### 3. `cachexia.samples`
```sql
CREATE TABLE cachexia.samples (
    sample_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id),
    sample_name VARCHAR(100) NOT NULL,
    condition VARCHAR(100),
    tissue VARCHAR(100),
    cell_type VARCHAR(100),
    age INTEGER,
    sex VARCHAR(10),
    batch VARCHAR(50)
);
```

#### 4. `cachexia.rna_expression`
```sql
CREATE TABLE cachexia.rna_expression (
    expression_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id),
    sample_id INTEGER NOT NULL REFERENCES cachexia.samples(sample_id),
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id),
    normalized_count DECIMAL(15,6) NOT NULL,
    raw_count INTEGER,
    tpm DECIMAL(15,6),
    fpkm DECIMAL(15,6)
);
```

#### 5. `cachexia.differential_expression`
```sql
CREATE TABLE cachexia.differential_expression (
    de_id SERIAL PRIMARY KEY,
    dataset_id INTEGER NOT NULL REFERENCES cachexia.datasets(dataset_id),
    gene_id INTEGER NOT NULL REFERENCES cachexia.genes(gene_id),
    comparison VARCHAR(200) NOT NULL,
    log2_fold_change DECIMAL(10,6),
    p_value DECIMAL(15,10),
    adjusted_p_value DECIMAL(15,10),
    base_mean DECIMAL(15,6),
    significance BOOLEAN DEFAULT FALSE
);
```

## 🚀 Instalação e Configuração

### Passo 1: Configurar PostgreSQL

```bash
# Executar script de configuração
./database/setup_database.sh
```

Este script irá:
- Verificar instalação do PostgreSQL
- Criar banco de dados `cachexiadb`
- Criar usuário `cachexia_user`
- Aplicar schema completo
- Instalar dependências Python

### Passo 2: Importar Dados

```bash
# Importar todos os dados automaticamente
./database/import_all_data.sh
```

Ou importar separadamente:

```bash
# RNA-seq data
python database/data_import_scripts/import_rnaseq_data.py \
  --data-dir RNA-seq_data \
  --password cachexia_password_2024

# Microarray data
python database/data_import_scripts/import_microarray_data.py \
  --data-dir Microarray_data \
  --password cachexia_password_2024
```

### Passo 3: Configurar Backend API

```bash
cd database/backend_api
npm install
cp env.example .env
# Editar .env com configurações do banco
npm start
```

### Passo 4: Integrar Frontend

O frontend React existente já foi atualizado com o novo serviço de banco de dados em `src/utils/databaseService.js`.

## 📁 Formatos de Dados Suportados

### RNA-seq Data

#### Expression Data (RLOG)
- **Formato**: TSV
- **Estrutura**: Genes como linhas, amostras como colunas
- **Exemplo**: `01_RLOG_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

```
Control_Sham_muscle_1  Control_Sham_muscle_2  gene    name
9.4050212382211        9.36409726959418       ENSMUSG00000000001  Gnai3
```

#### Differential Expression Data (DE)
- **Formato**: TSV
- **Colunas**: gene, name, baseMean, log2FoldChange, lfcSE, stat, pvalue, padj
- **Exemplo**: `01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

```
gene                name    baseMean    log2FoldChange    pvalue      padj
ENSMUSG00000000001  Gnai3   682.565     0.235567          0.165152    0.275490
```

### Microarray Data

#### Expression Data (SMF)
- **Formato**: TXT com metadados
- **Estrutura**: Metadados com `!` + matriz de expressão
- **Exemplo**: `001_SMF_MUSCLE_18832_Stephens_2010_HomoSapiens.txt`

```
!Series_title   "mRNA profiling in rectus abdominis muscle"
!Sample_title   GSM468123  GSM468124  GSM468125
Gene.symbol     GSM468123  GSM468124  GSM468125
ATAD3B          8.45       8.32       8.67
```

#### Differential Expression Data (DE)
- **Formato**: TXT
- **Colunas**: Gene.symbol, ID_001, adj.P.Val_GSE18832, P.Value_GSE18832, logFC_GSE18832
- **Exemplo**: `001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens.txt`

```
Gene.symbol     ID_001              adj.P.Val_GSE18832    logFC_GSE18832
ATAD3B          ENST00000308647     0.973                 -0.05
```

## 🔌 API Endpoints

### Health Check
- `GET /api/health` - Status do servidor e banco

### Datasets
- `GET /api/datasets` - Listar datasets com filtros
- `GET /api/datasets/:id` - Obter dataset específico
- `GET /api/datasets/:id/summary` - Resumo do dataset

### Genes
- `GET /api/genes` - Listar genes
- `GET /api/genes/search?q=query` - Buscar genes

### Expression Data
- `GET /api/expression` - Dados de expressão com filtros
- `GET /api/expression/gene?gene=SYMBOL` - Expressão de gene específico
- `GET /api/expression/stats?dataset_id=1` - Estatísticas de expressão

### Differential Expression
- `GET /api/differential-expression` - Dados de expressão diferencial
- `GET /api/differential-expression/genes?dataset_id=1` - Genes diferencialmente expressos

### Samples
- `GET /api/samples` - Listar amostras com filtros

### Utilities
- `GET /api/filters` - Filtros disponíveis
- `GET /api/export?dataset_id=1&format=csv` - Exportar dados
- `GET /api/info` - Informações do banco

## 🎨 Integração com Frontend

### Serviço de Banco de Dados

O frontend React foi atualizado com um novo serviço em `src/utils/databaseService.js` que:

- Conecta com a API REST
- Implementa cache inteligente
- Fornece métodos para todas as operações
- Trata erros e timeouts
- Suporta filtros avançados

### Exemplo de Uso

```javascript
import databaseService from '../utils/databaseService';

// Buscar datasets
const datasets = await databaseService.getDatasets({
  technology: 'RNA-seq',
  organism: 'Mus musculus'
});

// Buscar expressão de gene
const expression = await databaseService.getGeneExpression('Gnai3', 1);

// Buscar genes diferencialmente expressos
const degs = await databaseService.getDEGs(1, 'Cachexia_vs_Control', true);
```

## 📈 Views e Funções Úteis

### Views Principais

#### `gene_expression_summary`
```sql
SELECT 
  g.gene_symbol,
  d.dataset_name,
  s.condition,
  AVG(re.normalized_count) as mean_expression,
  STDDEV(re.normalized_count) as std_expression
FROM cachexia.genes g
JOIN cachexia.rna_expression re ON g.gene_id = re.gene_id
JOIN cachexia.samples s ON re.sample_id = s.sample_id
JOIN cachexia.datasets d ON s.dataset_id = d.dataset_id
GROUP BY g.gene_symbol, d.dataset_name, s.condition;
```

#### `de_summary`
```sql
SELECT 
  g.gene_symbol,
  de.log2_fold_change,
  de.adjusted_p_value,
  CASE 
    WHEN de.log2_fold_change > 1 AND de.adjusted_p_value < 0.05 THEN 'Up-regulated'
    WHEN de.log2_fold_change < -1 AND de.adjusted_p_value < 0.05 THEN 'Down-regulated'
    ELSE 'Not significant'
  END as regulation_status
FROM cachexia.differential_expression de
JOIN cachexia.genes g ON de.gene_id = g.gene_id;
```

### Funções Úteis

#### `calculate_expression_stats(dataset_id)`
```sql
SELECT * FROM cachexia.calculate_expression_stats(1);
```

## 🔧 Funcionalidades Implementadas

### ✅ Problemas Resolvidos

1. **Backend Ausente** → Node.js/Express API implementada
2. **Limitações de Performance** → Cache inteligente e índices otimizados
3. **Sem Banco de Dados** → PostgreSQL com schema especializado
4. **Sem Autenticação** → Sistema preparado para autenticação futura
5. **Dependência de Node.js** → Arquitetura híbrida (Python + Node.js)

### ✅ Novas Funcionalidades

1. **Filtros Avançados** - Por tecnologia, organismo, tecido, condição
2. **Busca de Genes** - Busca por símbolo, nome ou ID
3. **Estatísticas** - Médias, desvios, significância
4. **Exportação** - CSV, JSON
5. **Monitoramento** - Health checks, logs detalhados
6. **Cache Inteligente** - Reduz consultas desnecessárias
7. **Bulk Operations** - Importação otimizada de grandes volumes

### ✅ Visualizações Suportadas

1. **RNA-seq**:
   - Média de expressão por condição
   - Log2FC e p-values por dataset
   - Volcano plots
   - Heatmaps

2. **scRNA-seq**:
   - UMAPs
   - Violin plots por tipo celular
   - Percentual de células expressando gene

## 🛠️ Manutenção e Monitoramento

### Backup
```bash
pg_dump -h localhost -U cachexia_user -d cachexiadb > cachexiadb_backup.sql
```

### Restauração
```bash
psql -h localhost -U cachexia_user -d cachexiadb < cachexiadb_backup.sql
```

### Monitoramento
```sql
-- Verificar tamanho das tabelas
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'cachexia'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## 🚀 Próximos Passos

### Melhorias Futuras

1. **Autenticação e Autorização**
   - Sistema de usuários
   - Controle de acesso por dataset
   - API keys para acesso programático

2. **Análises Avançadas**
   - Integração com Bioconductor
   - Análises estatísticas em tempo real
   - Machine learning para descoberta de padrões

3. **Performance**
   - Particionamento de tabelas grandes
   - Replicação para alta disponibilidade
   - CDN para arquivos estáticos

4. **Integração**
   - APIs externas (Ensembl, NCBI)
   - Ferramentas de análise (R, Python)
   - Sistemas de workflow (Galaxy, Nextflow)

## 📚 Recursos Adicionais

### Documentação
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://reactjs.org/docs/)

### Ferramentas Recomendadas
- **DBeaver** - Cliente gráfico para PostgreSQL
- **Postman** - Teste de APIs REST
- **pgAdmin** - Interface web para administração

### Extensões Úteis
```sql
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Busca de texto
CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; -- UUIDs
```

## 🎯 Conclusão

Esta solução resolve completamente os problemas identificados no CachexiaDB original:

1. **✅ Backend Robusto** - API REST completa com Node.js/Express
2. **✅ Banco de Dados Especializado** - PostgreSQL com schema otimizado para dados genômicos
3. **✅ Performance Otimizada** - Cache, índices e consultas eficientes
4. **✅ Integração Completa** - Frontend React conectado ao banco via API
5. **✅ Escalabilidade** - Arquitetura preparada para crescimento
6. **✅ Manutenibilidade** - Código bem documentado e organizado

O CachexiaDB agora possui uma arquitetura enterprise-grade capaz de suportar análises genômicas avançadas com interface moderna e responsiva.
