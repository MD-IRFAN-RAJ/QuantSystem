const cardStyle =
  'rounded-2xl border border-slate-700/60 bg-panel/80 p-4 shadow-neon backdrop-blur-sm transition hover:-translate-y-0.5';

export default function OverviewCards({ connected, recommendation, bestExecution }) {
  const confidence = recommendation?.confidence_score || recommendation?.confidence || 0;
  const action = recommendation?.action || 'HOLD';

  const cards = [
    {
      title: 'Realtime Stream',
      value: connected ? 'ONLINE' : 'OFFLINE',
      extra: connected ? 'Kafka simulation active' : 'Trying to reconnect'
    },
    {
      title: 'Suggested Action',
      value: action,
      extra: `Confidence ${(confidence * 100).toFixed(1)}%`
    },
    {
      title: 'Best Execution',
      value: bestExecution?.platform || 'Pending',
      extra: bestExecution ? `Latency ${bestExecution.latencyMs}ms` : 'Evaluating brokers'
    }
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((card) => (
        <div key={card.title} className={cardStyle}>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{card.title}</p>
          <p className="mt-2 text-2xl font-bold text-white">{card.value}</p>
          <p className="mt-1 text-sm text-slate-400">{card.extra}</p>
        </div>
      ))}
    </div>
  );
}
