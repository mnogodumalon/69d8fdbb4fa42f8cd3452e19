import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import KameraVerwaltungPage from '@/pages/KameraVerwaltungPage';
import BildarchivPage from '@/pages/BildarchivPage';
import PublicFormKameraVerwaltung from '@/pages/public/PublicForm_KameraVerwaltung';
import PublicFormBildarchiv from '@/pages/public/PublicForm_Bildarchiv';

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ActionsProvider>
          <Routes>
            <Route path="public/69d8fda4a073da2147ec6aad" element={<PublicFormKameraVerwaltung />} />
            <Route path="public/69d8fda99d1fa40cd3fd3674" element={<PublicFormBildarchiv />} />
            <Route element={<Layout />}>
              <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
              <Route path="kamera-verwaltung" element={<KameraVerwaltungPage />} />
              <Route path="bildarchiv" element={<BildarchivPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Routes>
        </ActionsProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}
