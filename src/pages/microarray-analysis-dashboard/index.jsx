import React, { useState, useEffect } from 'react';
import Header from '../../components/ui/Header';
import DatasetSelector from './components/DatasetSelector';
import VolcanoPlot from './components/VolcanoPlot';
import databaseService from '../../utils/dataService';

const MicroarrayAnalysisDashboard = () => {
  const [selectedStudy, setSelectedStudy] = useState(null);
  const [data, setData] = useState(null);
  const [studies, setStudies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Carregar estudos uma única vez
  useEffect(() => {
    const loadStudies = async () => {
      try {
        const microarrayStudies = await databaseService.getMicroarrayStudies();
        setStudies(microarrayStudies || []);
        
        if (microarrayStudies && microarrayStudies.length > 0) {
          setSelectedStudy(microarrayStudies[0]);
        }
      } catch (error) {
        setError('Failed to load microarray studies');
      }
    };
    
    loadStudies();
  }, []);

  // Carregar dados quando estudo muda
  useEffect(() => {
    if (!selectedStudy) return;
    
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const deData = await databaseService.getDifferentialExpression({ 
          study_id: selectedStudy.study_id 
        });
        
        if (!deData || deData.length === 0) {
          setError('No differential expression data available for this study');
          setData(null);
        } else {
          setData(deData);
        }
      } catch (error) {
        setError(`Failed to load study data: ${error.message}`);
        setData(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [selectedStudy]);

  // Tratar mudança de estudo - SIMPLIFICADO
  const handleStudyChange = (studyId) => {
    const study = studies.find(s => s.study_id === parseInt(studyId));
    if (study) {
      setSelectedStudy(study);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <p className="mt-2 text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && !data) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading study data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Cabeçalho da página */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Microarray Analysis Dashboard
          </h1>
          <p className="text-gray-600">
            Analyze microarray gene expression data and differential expression results
          </p>
        </div>

        {/* Seleção de estudo */}
        <div className="mb-6">
          <DatasetSelector
            datasets={studies.map(study => ({
              id: study.study_id,
              name: study.study_name,
              type: 'Study',
              organism: study.organism,
              tissue: study.tissue
            }))}
            selectedDataset={selectedStudy?.study_id?.toString() || ''}
            onDatasetChange={handleStudyChange}
          />
        </div>

        {/* Informações do estudo */}
        {selectedStudy && (
          <div className="mb-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Study Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Study Name:</span>
                <p className="text-sm text-gray-900">{selectedStudy.study_name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Technology:</span>
                <p className="text-sm text-gray-900">{selectedStudy.technology}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Organism:</span>
                <p className="text-sm text-gray-900">{selectedStudy.organism}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Tissue:</span>
                <p className="text-sm text-gray-900">{selectedStudy.tissue}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Year:</span>
                <p className="text-sm text-gray-900">{selectedStudy.year}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Data Records:</span>
                <p className="text-sm text-gray-900">{data?.length || 0}</p>
              </div>
            </div>
          </div>
        )}

        {/* Volcano Plot */}
        {data && (
          <div className="bg-white rounded-lg shadow">
            <VolcanoPlot data={data} />
          </div>
        )}

        {/* Mensagem quando não há dados */}
        {!data && !isLoading && selectedStudy && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
            <p className="text-yellow-800">
              No data available for the selected study. Please try another study or contact support.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MicroarrayAnalysisDashboard; 