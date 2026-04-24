export default function StrategyPerformanceCards({ signals = [] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {signals.map((s) => (
        <div key={s.strategy} className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{s.strategy}</p>
          <p className="mt-2 text-xl font-bold text-white">{s.signal}</p>
          <p className="text-sm text-slate-300">Signal confidence {(s.confidence * 100).toFixed(1)}%</p>
        </div>
      ))}
    </div>
  );
}
