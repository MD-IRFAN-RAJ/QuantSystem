const badge = {
  BUY: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  SELL: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  HOLD: 'bg-amber-500/20 text-amber-200 border-amber-400/40'
};

export default function SignalPanel({ signals = [] }) {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <h3 className="mb-4 text-lg font-semibold text-white">Strategy Signals</h3>
      <div className="space-y-3">
        {signals.length === 0 && <p className="text-sm text-slate-400">Waiting for signal stream...</p>}
        {signals.map((s) => (
          <div key={s.strategy} className="flex items-center justify-between rounded-xl border border-slate-700 p-3">
            <div>
              <p className="font-medium text-slate-100">{s.strategy}</p>
              <p className="text-xs text-slate-400">Confidence {(s.confidence * 100).toFixed(1)}%</p>
            </div>
            <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${badge[s.signal]}`}>
              {s.signal}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
