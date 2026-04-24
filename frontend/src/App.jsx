import { Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import AppLayout from './layouts/AppLayout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import StrategiesPage from './pages/StrategiesPage.jsx';
import BacktestingPage from './pages/BacktestingPage.jsx';
import PlatformComparisonPage from './pages/PlatformComparisonPage.jsx';
import DataPipelinePage from './pages/DataPipelinePage.jsx';
import { login } from './services/api.js';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function boot() {
      try {
        const session = await login();
        localStorage.setItem('qs_token', session.token);
      } catch {
        setError('Unable to authenticate demo session. Start backend + seed database first.');
      } finally {
        setLoading(false);
      }
    }

    boot();
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-300">Bootstrapping QuantSystem UI...</div>;
  }

  if (error) {
    return <div className="p-8 text-rose-300">{error}</div>;
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/strategies" element={<StrategiesPage />} />
        <Route path="/data-pipeline" element={<DataPipelinePage />} />
        <Route path="/backtesting" element={<BacktestingPage />} />
        <Route path="/platform-comparison" element={<PlatformComparisonPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}
