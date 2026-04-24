import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts';

export default function RealtimeChart({ ticks }) {
  const data = ticks
    .slice()
    .reverse()
    .map((t) => ({
      time: new Date(t.ts || t.recorded_at).toLocaleTimeString(),
      price: Number(t.price)
    }));

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <h3 className="mb-4 text-lg font-semibold text-white">Real-Time Price Stream</h3>
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="time" stroke="#9ca3af" minTickGap={20} />
            <YAxis stroke="#9ca3af" domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{ backgroundColor: '#09111f', border: '1px solid #334155', color: '#e2e8f0' }}
            />
            <Line type="monotone" dataKey="price" stroke="#00d4b6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
