export default function BestExecutionPanel({ execution }) {
  const best = execution?.bestPlatform;

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <h3 className="mb-4 text-lg font-semibold text-white">Cost Optimization Engine</h3>
      {!best && <p className="text-sm text-slate-400">Running execution optimizer...</p>}
      {best && (
        <div className="space-y-2">
          <p className="text-sm text-slate-400">Best platform for execution</p>
          <p className="text-2xl font-bold text-accent">{best.platform}</p>
          <p className="text-sm text-slate-300">Brokerage: {best.brokerage.toFixed(2)}</p>
          <p className="text-sm text-slate-300">Net expected return: {best.netExpectedReturn.toFixed(2)}</p>
          <p className="text-xs text-slate-500">Latency {best.latencyMs}ms | Reliability {best.reliabilityScore}</p>
        </div>
      )}
    </div>
  );
}
