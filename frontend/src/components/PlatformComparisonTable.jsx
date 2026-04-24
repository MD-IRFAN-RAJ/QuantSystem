export default function PlatformComparisonTable({ rankings = [] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700/70 bg-panel/80 shadow-neon">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-900/70">
          <tr className="text-left text-slate-300">
            <th className="px-4 py-3">Platform</th>
            <th className="px-4 py-3">Fees %</th>
            <th className="px-4 py-3">Latency (ms)</th>
            <th className="px-4 py-3">Reliability</th>
            <th className="px-4 py-3">Net Return</th>
          </tr>
        </thead>
        <tbody>
          {rankings.map((r, idx) => (
            <tr key={r.platform} className="border-t border-slate-700/60 text-slate-200">
              <td className="px-4 py-3 font-medium">
                {idx === 0 ? <span className="text-accent">{r.platform}</span> : r.platform}
              </td>
              <td className="px-4 py-3">{r.brokeragePct.toFixed(3)}</td>
              <td className="px-4 py-3">{r.latencyMs}</td>
              <td className="px-4 py-3">{r.reliabilityScore}</td>
              <td className="px-4 py-3">{r.netExpectedReturn.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
