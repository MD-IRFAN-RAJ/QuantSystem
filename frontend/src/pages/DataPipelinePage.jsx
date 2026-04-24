import { useEffect, useMemo, useState } from 'react';
import { useRealtimeFeed } from '../hooks/useRealtimeFeed.js';
import { getPipelineTelemetry } from '../services/api.js';

const pipelineNodes = [
  {
    title: 'External API',
    subtitle: 'NASDAQ / LSE',
    icon: 'cloud_sync',
    metricA: '99.99% Uptime',
    metricB: '420 Connections',
    accent: '14ms'
  },
  {
    title: 'Kafka Cluster',
    subtitle: 'Message Broker',
    icon: 'storage',
    metricA: '1.2M msg/s',
    metricB: '12 Nodes Active'
  },
  {
    title: 'Processing Layer',
    subtitle: 'Kubernetes / Go',
    icon: 'settings_input_component',
    iconB: 'calculate',
    iconC: 'filter_alt',
    iconD: 'security',
    metricA: '850ms Avg Proc',
    metricB: '82 Instances'
  },
  {
    title: 'Storage Tier',
    subtitle: 'Postgres / Redis',
    icon: 'database',
    metricA: '92% Index Hit',
    metricB: '2.4 PB Total'
  },
  {
    title: 'User Interface',
    subtitle: 'Real-time WebSocket',
    icon: 'web',
    metricA: '42ms UI Latency',
    metricB: '2.1k Sessions'
  }
];

const logStatuses = {
  SUCCESS: 'bg-[#4edea3]/10 text-[#4edea3] border-[#4edea3]/20',
  INFO: 'bg-[#adc6ff]/10 text-[#adc6ff] border-[#adc6ff]/20',
  WARNING: 'bg-[#ffb3ad]/10 text-[#ffb3ad] border-[#ffb3ad]/20'
};

export default function DataPipelinePage() {
  const { connected, marketTicks } = useRealtimeFeed();
  const [telemetry, setTelemetry] = useState(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);

  const fallbackThroughput = useMemo(() => {
    const baseline = 1.1;
    const burst = Math.min(0.9, marketTicks.length / 120);
    return `${(baseline + burst).toFixed(1)}M msg/s`;
  }, [marketTicks.length]);

  useEffect(() => {
    refreshTelemetry();
  }, []);

  async function refreshTelemetry() {
    try {
      setLoadingTelemetry(true);
      const data = await getPipelineTelemetry();
      setTelemetry(data);
    } catch {
      setTelemetry(null);
    } finally {
      setLoadingTelemetry(false);
    }
  }

  const logs = telemetry?.logs || [
    { time: '14:22:01.004', origin: 'external-api-nsq-01', event: 'Ingest Tick Data', payload: '1.4 MB', status: 'SUCCESS' },
    { time: '14:22:01.218', origin: 'kafka-cluster-main', event: 'Topic Partition Rebalance', payload: '--', status: 'INFO' },
    { time: '14:22:02.449', origin: 'calc-engine-v4', event: 'Compute RSI Delta', payload: '0.2 KB', status: 'SUCCESS' },
    { time: '14:22:03.102', origin: 'storage-pg-master', event: 'Slow Query Warning', payload: '44 MB', status: 'WARNING' }
  ];

  const mergedNodes = pipelineNodes.map((node) => {
    const liveNode = telemetry?.nodes?.find((item) => item.title === node.title);
    if (!liveNode) return node;

    return {
      ...node,
      metricA: liveNode.metricA || node.metricA,
      metricB: liveNode.metricB || node.metricB,
      accent: liveNode.accent || node.accent
    };
  });

  const throughput = telemetry?.throughputMps ? `${Number(telemetry.throughputMps).toFixed(1)}M msg/s` : fallbackThroughput;
  const latencyMs = telemetry?.latencyMs || 142;
  const partitionSeries = telemetry?.stats?.partitions || [40, 60, 80, 55, 90, 30, 65, 75];
  const alertCount = telemetry?.stats?.alerts ?? 1;
  const totalNodes = telemetry?.stats?.totalNodes ?? 16;
  const targetLatency = telemetry?.stats?.targetLatencyMs ?? 200;
  const backendHealthy = telemetry?.systemHealthy ?? connected;
  const metrics = telemetry?.metrics || {
    ingestionRate: Number((marketTicks.length * 12.4 || 168.2).toFixed(1)),
    queueDepth: 14,
    cacheHitRate: 97.8,
    errorRate: 0.4,
    latencySeries: [118, 122, 120, 117, 116, 121, 123, 120, 118, 117, 116, 115]
  };

  return (
    <div className="space-y-12 pb-20">
      <header className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface">Data Pipeline Architecture</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Real-time visualization of the Sovereign Ledger ecosystem. Decoupled microservices architecture processing over 2.4 petabytes of market data daily.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-lg bg-[#191c22] px-4 py-2">
            <span className={`h-2 w-2 rounded-full ${backendHealthy ? 'bg-[#4edea3] shadow-[0_0_10px_#4edea3]' : 'bg-[#ffb3ad]'}`} />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4edea3]">{backendHealthy ? 'System Healthy' : 'Realtime Degraded'}</span>
          </div>
          <div className="flex items-center gap-3 rounded-lg bg-[#191c22] px-4 py-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#adc6ff]">Throughput: {throughput}</span>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <MetricTile title="Ingestion Rate" value={`${metrics.ingestionRate} msg/s`} hint={`${metrics.errorRate}% error rate`} tone="good" icon="send" />
        <MetricTile title="Queue Depth" value={`${metrics.queueDepth}`} hint="Kafka partitions backpressure" tone="neutral" icon="data_usage" />
        <MetricTile title="Cache Hit Rate" value={`${metrics.cacheHitRate}%`} hint="Redis read acceleration" tone="good" icon="check_circle" />
        <MetricTile title="Alert Events" value={`${alertCount}`} hint={`${metrics.errorRate}% anomaly rate`} tone="warning" icon="warning" />
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-xl border border-[#424754]/20 bg-[#191c22] p-6">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">Live Trend</p>
              <h3 className="font-headline text-lg font-bold">Latency Over Time</h3>
            </div>
            <span className="material-symbols-outlined text-[#adc6ff]">monitor_heart</span>
          </div>

          <div className="flex h-48 items-end gap-2 rounded-lg border border-[#272a31]/60 bg-[#10131a] px-4 py-5">
            <TrendLine data={metrics.latencySeries} />
          </div>

          <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-slate-500">
            <span>Realtime sample window</span>
            <span className="text-[#4edea3]">Avg {latencyMs}ms | Target &lt;{targetLatency}ms</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-6">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">Flow Health</p>
              <h3 className="font-headline text-lg font-bold">Signal Distribution</h3>
            </div>
            <span className="material-symbols-outlined text-[#adc6ff]">stacked_bar_chart</span>
          </div>

          <div className="space-y-4">
            <MiniMetricRow label="Healthy Nodes" value={`${totalNodes - alertCount}/16`} />
            <MiniMetricRow label="Throughput" value={throughput} />
            <MiniMetricRow label="System Health" value={backendHealthy ? 'Stable' : 'Degraded'} valueClass={backendHealthy ? 'text-[#4edea3]' : 'text-[#ffb3ad]'} />
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-xl border border-[#424754]/20 bg-[#0b0e14] p-6 md:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #adc6ff 1px, transparent 0)', backgroundSize: '40px 40px' }}
        />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#adc6ff]/5 blur-[120px]" />

        <div className="relative z-10 flex flex-col items-center gap-10 xl:flex-row xl:items-start xl:gap-4">
          {mergedNodes.map((node, index) => (
            <PipelineNode key={node.title} node={node} isProcessing={node.title === 'Processing Layer'} showConnector={index !== pipelineNodes.length - 1} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="md:col-span-2 rounded-xl border border-[#424754]/20 bg-[#191c22] p-6">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">Stream Integrity</p>
              <h3 className="font-headline text-lg font-bold">Kafka Partitioning</h3>
            </div>
            <span className="material-symbols-outlined text-[#adc6ff]">analytics</span>
          </div>

          <div className="mb-6 flex h-24 items-end gap-1">
            {partitionSeries.map((v, idx) => (
              <div key={`${v}-${idx}`} className="flex-1 rounded-t bg-[#4edea3]/15 transition-all hover:bg-[#4edea3]/30" style={{ height: `${v}%` }} />
            ))}
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
            <span>Partitions 0-128</span>
            <span className="text-[#4edea3]">Optimal Balanced</span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#424754]/20 bg-[#191c22] p-6">
          <div>
            <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">Global Latency</p>
            <h3 className="font-headline text-lg font-bold">End-to-End</h3>
          </div>

          <div className="mt-4 flex flex-col items-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" fill="none">
                <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="6" className="text-[#272a31]" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeDasharray="251.2"
                  strokeDashoffset={Math.max(10, Math.min(230, (latencyMs / targetLatency) * 125.6))}
                  className="text-[#adc6ff]"
                />
              </svg>
              <span className="absolute font-mono text-xl font-bold">{latencyMs}<span className="ml-0.5 text-[10px]">ms</span></span>
            </div>
            <p className="mt-2 font-mono text-[10px] text-slate-500">Target: &lt;{targetLatency}ms</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-6">
          <div>
            <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">Infrastructure</p>
            <h3 className="font-headline text-lg font-bold">Health Grid</h3>
          </div>

          <div className="mt-6 grid grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, i) => {
              const warning = i === 9;
              const info = i === 6;
              const cls = warning ? 'bg-[#ffb3ad]' : info ? 'bg-[#adc6ff]' : 'bg-[#4edea3]';
              const glow = warning ? 'shadow-[0_0_8px_rgba(255,179,173,0.3)]' : info ? 'shadow-[0_0_8px_rgba(173,198,255,0.3)]' : 'shadow-[0_0_8px_rgba(78,222,163,0.3)]';
              return <div key={i} className={`aspect-square rounded ${cls} ${glow}`} />;
            })}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="font-mono text-[10px] text-slate-500">{totalNodes} Total Nodes</span>
            <span className="font-mono text-[10px] text-[#ffb3ad]">{alertCount} Alert{alertCount === 1 ? '' : 's'}</span>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#424754]/20 bg-[#191c22]">
        <div className="flex items-center justify-between border-b border-[#424754]/20 px-6 py-4">
          <h3 className="font-headline text-sm font-bold uppercase tracking-[0.2em]">Live Pipeline Event Log</h3>
          <button type="button" className="flex items-center gap-2 font-mono text-[10px] text-[#adc6ff] hover:opacity-80">
            <span className="material-symbols-outlined text-sm">download</span>
            Export Logs
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px]">
            <thead>
              <tr className="border-b border-[#424754]/20 text-slate-500">
                <th className="px-6 py-4 font-medium uppercase">Timestamp</th>
                <th className="px-6 py-4 font-medium uppercase">Origin</th>
                <th className="px-6 py-4 font-medium uppercase">Event Type</th>
                <th className="px-6 py-4 font-medium uppercase">Payload Size</th>
                <th className="px-6 py-4 text-right font-medium uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#424754]/15">
              {logs.map((row) => (
                <tr key={`${row.time}-${row.origin}`} className="transition-colors hover:bg-[#272a31]/35">
                  <td className="px-6 py-4 text-slate-400">{row.time}</td>
                  <td className="px-6 py-4">{row.origin}</td>
                  <td className="px-6 py-4 text-on-surface">{row.event}</td>
                  <td className="px-6 py-4 text-slate-500">{row.payload}</td>
                  <td className="px-6 py-4 text-right">
                    <span className={`rounded border px-2 py-0.5 ${logStatuses[row.status]}`}>{row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="fixed bottom-8 right-8 z-30 flex gap-4">
        <button
          type="button"
          onClick={refreshTelemetry}
          className="group flex items-center gap-3 rounded-full border border-[#424754]/30 bg-[#32353c] px-6 py-3 shadow-2xl transition-all hover:scale-105"
        >
          <span className="material-symbols-outlined text-[#adc6ff] duration-500 group-hover:rotate-180">sync</span>
          <span className="font-headline text-xs font-bold uppercase tracking-[0.18em]">{loadingTelemetry ? 'Refreshing...' : 'Refresh Topology'}</span>
        </button>
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#adc6ff] to-[#4d8eff] text-[#001a42] shadow-2xl transition-all hover:scale-110"
        >
          <span className="material-symbols-outlined">add</span>
        </button>
      </div>
    </div>
  );
}

function PipelineNode({ node, isProcessing, showConnector }) {
  return (
    <>
      <div className="group flex flex-col items-center">
        <div className="relative">
          {!isProcessing && !node.iconD && node.title !== 'Storage Tier' && node.title !== 'User Interface' && (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#adc6ff]/20 bg-[#272a31] shadow-xl transition-all duration-500 group-hover:border-[#adc6ff]/50">
              <span className="material-symbols-outlined text-3xl text-[#adc6ff]">{node.icon}</span>
            </div>
          )}

          {node.title === 'Kafka Cluster' && (
            <div className="flex h-24 w-24 rotate-45 items-center justify-center rounded-lg border border-[#adc6ff]/20 bg-[#272a31] shadow-xl transition-all duration-500 group-hover:border-[#adc6ff]/50">
              <span className="material-symbols-outlined -rotate-45 text-3xl text-[#adc6ff]">storage</span>
            </div>
          )}

          {isProcessing && (
            <div className="grid grid-cols-2 gap-2">
              {[node.icon, node.iconB, node.iconC, node.iconD].map((ico, idx) => (
                <div
                  key={ico}
                  className="flex h-10 w-10 items-center justify-center rounded border border-[#adc6ff]/30 bg-[#272a31] transition-transform group-hover:scale-110"
                  style={{ transitionDelay: `${idx * 75}ms` }}
                >
                  <span className="material-symbols-outlined text-xl text-[#adc6ff]">{ico}</span>
                </div>
              ))}
            </div>
          )}

          {node.title === 'Storage Tier' && (
            <div className="relative flex h-24 w-20 flex-col justify-between">
              <div className="z-30 -mb-4 h-6 w-full rounded-full border border-[#adc6ff]/20 bg-[#272a31]" />
              <div className="z-20 flex flex-1 items-center justify-center border-x border-[#adc6ff]/20 bg-[#272a31]">
                <span className="material-symbols-outlined text-3xl text-[#adc6ff]">database</span>
              </div>
              <div className="z-10 -mt-4 h-6 w-full rounded-full border border-[#adc6ff]/20 bg-[#272a31]" />
            </div>
          )}

          {node.title === 'User Interface' && (
            <div className="h-16 w-24 overflow-hidden rounded-xl border-2 border-[#adc6ff] bg-[#272a31] shadow-[0_0_30px_rgba(173,198,255,0.2)]">
              <div className="flex h-2 w-full items-center gap-1 bg-[#adc6ff] px-2">
                <span className="h-1 w-1 rounded-full bg-[#001a42]" />
                <span className="h-1 w-1 rounded-full bg-[#001a42]" />
                <span className="h-1 w-1 rounded-full bg-[#001a42]" />
              </div>
              <div className="space-y-1 p-2">
                <div className="h-1 w-full rounded bg-[#adc6ff]/20" />
                <div className="h-1 w-2/3 rounded bg-[#adc6ff]/20" />
                <div className="mt-2 flex gap-1">
                  <div className="h-4 w-4 rounded bg-[#4edea3]/20" />
                  <div className="h-4 w-4 rounded bg-[#adc6ff]/20" />
                </div>
              </div>
            </div>
          )}

          {node.accent && (
            <div className="absolute -right-4 -top-4 rounded border border-[#4edea3]/20 bg-[#32353c] px-2 py-1 font-mono text-[10px] text-[#4edea3]">
              {node.accent}
            </div>
          )}
        </div>

        <div className={`mt-4 text-center ${node.title === 'Kafka Cluster' ? 'md:mt-8' : ''}`}>
          <p className="font-headline text-sm font-bold">{node.title}</p>
          <p className="mt-1 font-mono text-[10px] uppercase text-slate-500">{node.subtitle}</p>
        </div>

        <div className="mt-6 space-y-1 text-center">
          <div className="font-mono text-[10px] text-[#4edea3]">{node.metricA}</div>
          <div className="font-mono text-[10px] text-slate-500">{node.metricB}</div>
        </div>
      </div>

      {showConnector && (
        <div className="relative h-px min-w-[70px] flex-1 bg-[#424754]/30 xl:mt-10">
          <div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 bg-gradient-to-r from-[#adc6ff]/0 via-[#adc6ff]/40 to-[#adc6ff]/0" />
          <span className="material-symbols-outlined absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm text-[#adc6ff]/60">arrow_forward_ios</span>
        </div>
      )}
    </>
  );
}

function MetricTile({ title, value, hint, tone, icon }) {
  const toneClass = tone === 'good' ? 'text-[#4edea3]' : tone === 'warning' ? 'text-[#ffb3ad]' : 'text-[#adc6ff]';

  return (
    <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-5">
      <div className="mb-4 flex items-start justify-between">
        <p className="font-headline text-[10px] uppercase tracking-[0.2em] text-slate-500">{title}</p>
        <span className={`material-symbols-outlined text-lg ${toneClass}`}>{icon}</span>
      </div>
      <div className="font-mono text-2xl font-bold text-on-surface">{value}</div>
      <div className={`mt-2 font-mono text-[10px] uppercase tracking-[0.16em] ${toneClass}`}>{hint}</div>
    </div>
  );
}

function MiniMetricRow({ label, value, valueClass = 'text-[#adc6ff]' }) {
  return (
    <div className="flex items-center justify-between border-b border-[#272a31]/60 pb-3 last:border-0 last:pb-0">
      <span className="text-slate-400">{label}</span>
      <span className={`font-mono text-sm font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}

function TrendLine({ data }) {
  const width = 100;
  const height = 100;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const normalized = max === min ? 50 : ((value - min) / (max - min)) * 82 + 9;
    const y = height - normalized;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id="latencyGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4edea3" />
          <stop offset="100%" stopColor="#adc6ff" />
        </linearGradient>
      </defs>
      <polyline
        points={points}
        fill="none"
        stroke="url(#latencyGradient)"
        strokeWidth="2.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {data.map((value, index) => {
        const x = (index / (data.length - 1)) * width;
        const normalized = max === min ? 50 : ((value - min) / (max - min)) * 82 + 9;
        const y = height - normalized;
        return <circle key={`${value}-${index}`} cx={x} cy={y} r="1.8" fill="#adc6ff" />;
      })}
    </svg>
  );
}
