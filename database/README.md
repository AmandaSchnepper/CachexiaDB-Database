# CachexiaDB PostgreSQL Database

Este documento descreve a implementação completa do banco de dados PostgreSQL para o CachexiaDB, incluindo schema, scripts de importação e integração com o frontend React.

## 📋 Visão Geral

O CachexiaDB utiliza PostgreSQL como banco de dados principal para armazenar dados de expressão gênica de RNA-seq e microarray relacionados à cachexia. A arquitetura inclui:

- **PostgreSQL 12+** como banco de dados principal
- **Schema especializado** para dados genômicos
- **Scripts de importação** em Python
- **API REST** em Node.js/Express
- **Integração** com frontend React

## 🏗️ Arquitetura do Banco de Dados

### Schema Principal: `cachexia`

O banco de dados utiliza um schema dedicado `cachexia` para organizar todas as tabelas relacionadas aos dados genômicos.

### Tabelas Principais

#### 1. `genes` - Informações dos Genes
```sql
- gene_id (SERIAL PRIMARY KEY)
- gene_symbol (VARCHAR(50)) - Símbolo do gene
- gene_name (VARCHAR(255)) - Nome completo do gene
- ensembl_id (VARCHAR(50)) - ID do Ensembl
- entrez_id (VARCHAR(20)) - ID do Entrez
- chromosome (VARCHAR(10)) - Cromossomo
- start_position (BIGINT) - Posição inicial
- end_position (BIGINT) - Posição final
- strand (CHAR(1)) - Fita (+/-)
- biotype (VARCHAR(50)) - Tipo biológico
- description (TEXT) - Descrição
```

#### 2. `datasets` - Metadados dos Conjuntos de Dados
```sql
- dataset_id (SERIAL PRIMARY KEY)
- dataset_name (VARCHAR(100)) - Nome do dataset
- technology (VARCHAR(50)) - RNA-seq, Microarray, scRNA-seq
- organism (VARCHAR(50)) - Organismo
- tissue (VARCHAR(100)) - Tecido
- condition (VARCHAR(100)) - Condição experimental
- publication_doi (VARCHAR(100)) - DOI da publicação
- year (INTEGER) - Ano da publicação
- geo_accession (VARCHAR(50)) - Acesso GEO
- sample_count (INTEGER) - Número de amostras
- gene_count (INTEGER) - Número de genes
```

#### 3. `samples` - Metadados das Amostras
```sql
- sample_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- sample_name (VARCHAR(100)) - Nome da amostra
- condition (VARCHAR(100)) - Condição
- tissue (VARCHAR(100)) - Tecido
- cell_type (VARCHAR(100)) - Tipo celular
- age (INTEGER) - Idade
- sex (VARCHAR(10)) - Sexo
- batch (VARCHAR(50)) - Lote
```

#### 4. `rna_expression` - Dados de Expressão RNA-seq
```sql
- expression_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- sample_id (INTEGER) - Referência à amostra
- gene_id (INTEGER) - Referência ao gene
- normalized_count (DECIMAL(15,6)) - Contagem normalizada
- raw_count (INTEGER) - Contagem bruta
- tpm (DECIMAL(15,6)) - TPM
- fpkm (DECIMAL(15,6)) - FPKM
```

#### 5. `microarray_expression` - Dados de Expressão Microarray
```sql
- expression_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- sample_id (INTEGER) - Referência à amostra
- gene_id (INTEGER) - Referência ao gene
- intensity (DECIMAL(15,6)) - Intensidade
- normalized_intensity (DECIMAL(15,6)) - Intensidade normalizada
- probe_id (VARCHAR(100)) - ID da sonda
```

#### 6. `differential_expression` - Resultados de Expressão Diferencial
```sql
- de_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- gene_id (INTEGER) - Referência ao gene
- comparison (VARCHAR(200)) - Comparação (ex: "Cachexia_vs_Control")
- log2_fold_change (DECIMAL(10,6)) - Log2 Fold Change
- p_value (DECIMAL(15,10)) - Valor p
- adjusted_p_value (DECIMAL(15,10)) - Valor p ajustado
- base_mean (DECIMAL(15,6)) - Média base
- significance (BOOLEAN) - Significância estatística
```

#### 7. `sc_expression` - Dados de Expressão Single-Cell
```sql
- expression_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- cell_id (VARCHAR(100)) - ID da célula
- gene_id (INTEGER) - Referência ao gene
- normalized_count (DECIMAL(15,6)) - Contagem normalizada
- cell_type (VARCHAR(100)) - Tipo celular
- condition (VARCHAR(100)) - Condição
- umap_x (DECIMAL(10,6)) - Coordenada UMAP X
- umap_y (DECIMAL(10,6)) - Coordenada UMAP Y
```

#### 8. `pathway_enrichment` - Resultados de Enriquecimento de Vias
```sql
- enrichment_id (SERIAL PRIMARY KEY)
- dataset_id (INTEGER) - Referência ao dataset
- comparison (VARCHAR(200)) - Comparação
- pathway_id (VARCHAR(50)) - ID da via
- pathway_name (VARCHAR(255)) - Nome da via
- pathway_source (VARCHAR(50)) - Fonte (GO, KEGG, etc.)
- p_value (DECIMAL(15,10)) - Valor p
- adjusted_p_value (DECIMAL(15,10)) - Valor p ajustado
- enrichment_score (DECIMAL(10,6)) - Score de enriquecimento
```

## 🚀 Instalação e Configuração

### Pré-requisitos

1. **PostgreSQL 12+** instalado e rodando
2. **Python 3.8+** com pip
3. **Node.js 16+** com npm
4. **RedHat Linux** (ou compatível)

### 1. Configuração do Banco de Dados

Execute o script de configuração:

```bash
# Dar permissão de execução
chmod +x database/setup_database.sh

# Executar configuração
./database/setup_database.sh
```

Este script irá:
- Verificar a instalação do PostgreSQL
- Criar o banco de dados `cachexiadb`
- Criar o usuário `cachexia_user`
- Aplicar o schema completo
- Instalar dependências Python
- Configurar scripts de importação

### 2. Importação de Dados

#### RNA-seq Data
```bash
python database/data_import_scripts/import_rnaseq_data.py \
  --data-dir RNA-seq_data \
  --password cachexia_password_2024
```

#### Microarray Data
```bash
python database/data_import_scripts/import_microarray_data.py \
  --data-dir Microarray_data \
  --password cachexia_password_2024
```

### 3. Configuração do Backend API

```bash
# Navegar para o diretório do backend
cd database/backend_api

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com as configurações do banco

# Iniciar servidor
npm start
```

### 4. Configuração do Frontend

```bash
# No diretório raiz do projeto
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com a URL da API

# Iniciar aplicação
npm start
```

## 📊 Formatos de Dados Suportados

### RNA-seq Data

#### Expression Data (RLOG)
- **Formato**: TSV (Tab-separated values)
- **Estrutura**: Genes como linhas, amostras como colunas
- **Exemplo**: `01_RLOG_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

```
Control_Sham_muscle_1  Control_Sham_muscle_2  gene    name
9.4050212382211        9.36409726959418       ENSMUSG00000000001  Gnai3
7.09073128876186       7.18679810221713       ENSMUSG00000000028  Cdc45
```

#### Differential Expression Data (DE)
- **Formato**: TSV
- **Colunas**: gene, name, baseMean, log2FoldChange, lfcSE, stat, pvalue, padj
- **Exemplo**: `01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

```
gene                name    baseMean    log2FoldChange    pvalue      padj
ENSMUSG00000000001  Gnai3   682.565     0.235567          0.165152    0.275490
ENSMUSG00000000028  Cdc45   164.811     0.456400          0.181734    0.296420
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
DDX11L17        6.23       6.45       6.12
```

#### Differential Expression Data (DE)
- **Formato**: TXT
- **Colunas**: Gene.symbol, ID_001, adj.P.Val_GSE18832, P.Value_GSE18832, logFC_GSE18832
- **Exemplo**: `001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens.txt`

```
Gene.symbol     ID_001              adj.P.Val_GSE18832    logFC_GSE18832
ATAD3B          ENST00000308647     0.973                 -0.05
PRDM16          ENST00000270722     0.967                 0.0767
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

## 📈 Views e Funções

### Views Principais

#### `gene_expression_summary`
Resumo de expressão gênica por condição:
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
Resumo de expressão diferencial:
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
Calcula estatísticas de expressão para um dataset:
```sql
SELECT * FROM cachexia.calculate_expression_stats(1);
```

## 🔧 Manutenção e Monitoramento

### Backup do Banco
```bash
# Backup completo
pg_dump -h localhost -U cachexia_user -d cachexiadb > cachexiadb_backup.sql

# Backup apenas do schema cachexia
pg_dump -h localhost -U cachexia_user -d cachexiadb -n cachexia > cachexia_schema_backup.sql
```

### Restauração
```bash
# Restaurar backup completo
psql -h localhost -U cachexia_user -d cachexiadb < cachexiadb_backup.sql

# Restaurar apenas schema
psql -h localhost -U cachexia_user -d cachexiadb < cachexia_schema_backup.sql
```

### Monitoramento de Performance
```sql
-- Verificar tamanho das tabelas
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'cachexia'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Verificar uso de índices
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes 
WHERE schemaname = 'cachexia'
ORDER BY idx_scan DESC;
```

## 🛠️ Troubleshooting

### Problemas Comuns

#### 1. Erro de Conexão com PostgreSQL
```bash
# Verificar se o PostgreSQL está rodando
sudo systemctl status postgresql

# Iniciar se necessário
sudo systemctl start postgresql

# Verificar configuração de conexão
sudo -u postgres psql -c "SHOW listen_addresses;"
```

#### 2. Erro de Permissão
```bash
# Verificar permissões do usuário
sudo -u postgres psql -c "\du cachexia_user"

# Conceder permissões se necessário
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE cachexiadb TO cachexia_user;"
```

#### 3. Erro de Importação de Dados
```bash
# Verificar logs de importação
tail -f import_rnaseq.log
tail -f import_microarray.log

# Verificar formato dos arquivos
head -5 RNA-seq_data/*.tsv
head -5 Microarray_data/*.txt
```

#### 4. Erro de API
```bash
# Verificar logs do servidor
cd database/backend_api
npm run dev

# Verificar conectividade
curl http://localhost:3001/api/health
```

## 📚 Recursos Adicionais

### Documentação PostgreSQL
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [PostgreSQL Performance Tuning](https://www.postgresql.org/docs/current/runtime-config-query.html)

### Ferramentas Recomendadas
- **DBeaver** - Cliente gráfico para PostgreSQL
- **pgAdmin** - Interface web para administração
- **Postman** - Teste de APIs REST

### Extensões Úteis
```sql
-- Habilitar extensões para melhor performance
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Busca de texto
CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; -- UUIDs
```

## 🤝 Contribuição

Para contribuir com o desenvolvimento do banco de dados:

1. Fork o repositório
2. Crie uma branch para sua feature
3. Implemente as mudanças
4. Teste com dados reais
5. Documente as alterações
6. Submeta um Pull Request

## 📄 Licença

Este projeto está licenciado sob a MIT License - veja o arquivo LICENSE para detalhes.
