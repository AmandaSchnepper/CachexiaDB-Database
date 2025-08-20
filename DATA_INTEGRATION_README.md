# Data Integration Guide

This document describes how the database now integrates real Microarray and RNA-seq data from the provided data folders.

## Overview

The database has been updated to automatically recognize and load data from the following folders:
- `Microarray_data/` - Contains microarray differential expression and expression data
- `RNA-seq_data/` - Contains RNA-seq differential expression and expression data
- `Microarray_metadata/` - Contains sample annotation for microarray data
- `RNA-seq_metadata/` - Contains sample annotation for RNA-seq data

## Data Structure

### Microarray Data
- **DE files** (`*_DE_*`): Differential expression results
  - Format: Tab-separated values (.txt)
  - Columns: `Gene.symbol`, `ID_001`, `adj.P.Val_GSE18832`, `P.Value_GSE18832`, `logFC_GSE18832`
  - Example: `001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens.txt`

- **SMF files** (`*_SMF_*`): Normalized expression data
  - Format: Tab-separated values with metadata headers (.txt)
  - Structure: Metadata lines starting with `!` followed by expression matrix
  - Example: `001_SMF_MUSCLE_18832_Stephens_2010_HomoSapiens.txt`

### RNA-seq Data
- **DE files** (`*_DE_*`): Differential expression results
  - Format: Tab-separated values (.tsv)
  - Columns: `gene`, `name`, `baseMean`, `log2FoldChange`, `lfcSE`, `stat`, `pvalue`, `padj`
  - Example: `01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

- **RLOG files** (`*_RLOG_*`): Normalized expression data
  - Format: Tab-separated values (.tsv)
  - Structure: Gene IDs in first column, sample expression values in subsequent columns
  - Example: `01_RLOG_MUSCLE_200123310_Zimmers_2021_MusMusculus.tsv`

## Available Datasets

### Microarray Datasets
1. **Stephens 2010 - Muscle Cancer Cachexia**
   - Dataset ID: `001_DE_MUSCLE_18832_Stephens_2010_HomoSapiens`
   - Organism: Homo sapiens
   - Tissue: Muscle
   - Condition: Cancer vs Control
   - Samples: 21

2. **Judge 2019 - Muscle Aging**
   - Dataset ID: `002_DE_MUSCLE_130563_Judge_2019_HomoSapiens`
   - Organism: Homo sapiens
   - Tissue: Muscle
   - Condition: Aging

3. **Bonetto 2011 - Muscle Cachexia**
   - Dataset ID: `003_DE_MUSCLE_24112_Bonetto_2011_MusMusculus`
   - Organism: Mus musculus
   - Tissue: Muscle
   - Condition: Cachexia

### RNA-seq Datasets
1. **Zimmers 2021 - Cancer Cachexia (Muscle)**
   - Dataset ID: `01_DE_MUSCLE_200123310_Zimmers_2021_MusMusculus`
   - Organism: Mus musculus
   - Tissue: Muscle
   - Condition: Cancer Cachexia

2. **Zimmers 2021 - Cancer Cachexia (Adipose)**
   - Dataset ID: `02_DE_ADIPOSE_200123310_Zimmers_2021_MusMusculus`
   - Organism: Mus musculus
   - Tissue: Adipose
   - Condition: Cancer Cachexia

3. **Talbert 2019 - Cancer Cachexia (Human Muscle)**
   - Dataset ID: `03_DE_MUSCLE_200133523_Talbert_2019_HomoSapiens`
   - Organism: Homo sapiens
   - Tissue: Muscle
   - Condition: Cancer Cachexia

4. **Talbert 2019 - C26 Model (Mouse)**
   - Dataset ID: `R04_DE_C26_200133524_Talbert_2019_MusMusculus`
   - Organism: Mus musculus
   - Tissue: Muscle
   - Condition: C26 Cancer Cachexia

5. **Talbert 2019 - KPC Model (Mouse)**
   - Dataset ID: `R05_DE_KPC_200133524_Talbert_2019_MusMusculus`
   - Organism: Mus musculus
   - Tissue: Muscle
   - Condition: KPC Cancer Cachexia

## Technical Implementation

### Data Service (`src/utils/dataService.js`)

The data loading functionality is implemented in a centralized service that provides:

1. **Data Parsing Functions**:
   - `parseMicroarrayDE()` - Parses microarray differential expression data
   - `parseMicroarraySMF()` - Parses microarray expression data with metadata
   - `parseRNASeqDE()` - Parses RNA-seq differential expression data
   - `parseRNASeqRLOG()` - Parses RNA-seq expression data

2. **Data Loading Functions**:
   - `loadDataset()` - Loads specific dataset by type and category
   - `getAvailableDatasets()` - Returns list of all available datasets
   - `getDatasetInfo()` - Returns metadata for a specific dataset
   - `transformDataForVisualization()` - Transforms raw data for visualization components

3. **Caching**:
   - Data is cached in memory to avoid repeated file loading
   - Cache keys are based on data type, category, and dataset ID

### Updated Components

#### Microarray Analysis Dashboard
- **Location**: `src/pages/microarray-analysis-dashboard/`
- **Features**:
  - Dataset selection (DE vs SMF data)
  - Real data loading with fallback to mock data
  - Error handling and loading states
  - Volcano plots for DE data
  - Expression heatmaps for both DE and SMF data
  - Gene ranking panels
  - Pathway enrichment analysis

#### RNA-seq Analysis Dashboard
- **Location**: `src/pages/differential-expression-analysis-dashboard/`
- **Features**:
  - Dataset selection from available RNA-seq datasets
  - Real data loading with fallback to mock data
  - Error handling and loading states
  - Volcano plots
  - MA plots
  - Gene ranking panels
  - Pathway enrichment analysis

## Adding New Data

To add new datasets to the database:

1. **Place data files** in the appropriate folder:
   - Microarray data: `Microarray_data/`
   - RNA-seq data: `RNA-seq_data/`

2. **Follow naming convention**:
   - Microarray: `XXX_DE_DESCRIPTION_ORGANISM.txt` or `XXX_SMF_DESCRIPTION_ORGANISM.txt`
   - RNA-seq: `XXX_DE_DESCRIPTION_ORGANISM.tsv` or `XXX_RLOG_DESCRIPTION_ORGANISM.tsv`

3. **Update dataset registry** in `src/utils/dataService.js`:
   ```javascript
   export const getAvailableDatasets = () => {
     const datasets = {
       microarray: {
         DE: [
           // Add new DE dataset IDs here
         ],
         SMF: [
           // Add new SMF dataset IDs here
         ]
       },
       rnaseq: {
         DE: [
           // Add new DE dataset IDs here
         ],
         RLOG: [
           // Add new RLOG dataset IDs here
         ]
       }
     };
     return datasets;
   };
   ```

4. **Add dataset information** in `getDatasetInfo()` function:
   ```javascript
   export const getDatasetInfo = (datasetId) => {
     // Add new dataset info here
     if (datasetId.includes('NEW_DATASET')) {
       return {
         title: 'New Dataset Title',
         description: 'Dataset description',
         organism: 'Organism name',
         tissue: 'Tissue type',
         condition: 'Experimental condition',
         samples: 0 // Will be updated when data is loaded
       };
     }
   };
   ```

## Error Handling

The system includes comprehensive error handling:

1. **File Loading Errors**: If real data files cannot be loaded, the system falls back to mock data
2. **Parsing Errors**: Invalid data formats are handled gracefully
3. **Network Errors**: Fetch errors are caught and displayed to users
4. **Missing Data**: NA values and missing entries are handled appropriately

## Performance Considerations

1. **Data Caching**: Loaded data is cached to improve performance
2. **Lazy Loading**: Data is only loaded when needed
3. **Progressive Loading**: Large files are parsed incrementally
4. **Memory Management**: Cache can be cleared if needed

## Testing

A test file `test-data-loading.html` is provided to verify data loading functionality:

1. Start a local server: `python -m http.server 3000`
2. Open `test-data-loading.html` in a browser
3. Check the console and page output for data loading results

## Future Enhancements

1. **Excel Metadata Support**: Add support for parsing Excel metadata files
2. **Real-time Data Updates**: Implement automatic data refresh
3. **Advanced Filtering**: Add more sophisticated data filtering options
4. **Data Validation**: Add data quality checks and validation
5. **Export Formats**: Support additional export formats (Excel, JSON, etc.)
6. **Batch Processing**: Support for processing multiple datasets simultaneously

## Troubleshooting

### Common Issues

1. **"Failed to load dataset" error**:
   - Check that data files exist in the correct folders
   - Verify file naming conventions
   - Check file permissions

2. **"npm command not found" error**:
   - Install Node.js and npm
   - Add Node.js to system PATH
   - Use alternative package managers (yarn, pnpm)

3. **Data not displaying correctly**:
   - Check browser console for JavaScript errors
   - Verify data file format matches expected structure
   - Check for encoding issues in data files

### Debug Mode

Enable debug logging by setting:
```javascript
localStorage.setItem('debug', 'true');
```

This will show detailed information about data loading and parsing in the browser console. 