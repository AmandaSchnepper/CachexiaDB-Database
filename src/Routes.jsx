import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
import NotFound from "pages/NotFound";
import GeneExpressionOverviewDashboard from './pages/gene-expression-overview-dashboard';
import SingleCellAnalysisDashboard from './pages/single-cell-analysis-dashboard';
import DatasetComparisonDashboard from './pages/dataset-comparison-dashboard';
import DifferentialExpressionAnalysisDashboard from './pages/differential-expression-analysis-dashboard';
import MicroarrayAnalysisDashboard from './pages/microarray-analysis-dashboard';

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <ScrollToTop />
      <RouterRoutes>
        {/* Define your route here */}
        <Route path="/" element={<DatasetComparisonDashboard />} />
        <Route path="/gene-expression-overview-dashboard" element={<GeneExpressionOverviewDashboard />} />
        <Route path="/single-cell-analysis-dashboard" element={<SingleCellAnalysisDashboard />} />
        <Route path="/dataset-comparison-dashboard" element={<DatasetComparisonDashboard />} />
        <Route path="/differential-expression-analysis-dashboard" element={<DifferentialExpressionAnalysisDashboard />} />
        <Route path="/microarray-analysis-dashboard" element={<MicroarrayAnalysisDashboard />} />
        <Route path="*" element={<NotFound />} />
      </RouterRoutes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;
