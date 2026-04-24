import { useEffect, useState } from 'react';
import BestExecutionPanel from '../components/BestExecutionPanel.jsx';
import PlatformComparisonTable from '../components/PlatformComparisonTable.jsx';
import { comparePlatforms } from '../services/api.js';

export default function PlatformComparisonPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await comparePlatforms();
        setResult(data);
      } catch {
        setError('Platform simulation failed');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) return <div className="rounded-xl border border-slate-700 p-6">Evaluating execution venues...</div>;
  if (error) return <div className="rounded-xl border border-rose-500/40 bg-rose-900/20 p-6 text-rose-200">{error}</div>;

  return (
    <div className="space-y-4">
      <BestExecutionPanel execution={result} />
      <PlatformComparisonTable rankings={result.rankings} />
    </div>
  );
}
