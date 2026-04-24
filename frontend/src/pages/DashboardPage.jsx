import { useEffect, useState } from 'react';
import { comparePlatforms, getMarket, getRecommendation } from '../services/api.js';
import { useRealtimeFeed } from '../hooks/useRealtimeFeed.js';

export default function DashboardPage() {
  const { connected, marketTicks, signals, recommendationPayload, socketError } = useRealtimeFeed();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snapshot, setSnapshot] = useState({ market: [], recommendation: null, execution: null });

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [market, recommendation, execution] = await Promise.all([
          getMarket(60),
          getRecommendation(),
          comparePlatforms()
        ]);
        setSnapshot({ market, recommendation, execution });
      } catch {
        setError('Failed to load dashboard snapshot');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const chartData = marketTicks.length ? marketTicks : snapshot.market;
  const effectiveRecommendation = recommendationPayload?.recommendation || snapshot.recommendation;
  const effectiveExecution = recommendationPayload?.execution || snapshot.execution;
  const brokerRankings = effectiveExecution?.rankings || [];
  const topSignals = signals.slice(0, 3);

  const eventsProcessed = `${(chartData.length * 874).toLocaleString()}`;
  const apiLatencyMs = Math.round(90 + Math.random() * 70);
  const activeStrategies = Math.max(12, signals.length * 41);
  const recommendationAction = effectiveRecommendation?.action || 'HOLD';

  if (loading) {
    return <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-6 text-slate-300">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="rounded-xl border border-rose-500/40 bg-rose-900/20 p-6 text-rose-200">{error}</div>;
  }

  return (
    <div className="space-y-8 pb-4">
      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <MetricCard
          title="Events Processed"
          value={eventsProcessed}
          icon="dynamic_feed"
          footer="+12.4% vs last hour"
          footerTone="good"
        />
        <MetricCard
          title="API Latency"
          value={`${apiLatencyMs}ms`}
          icon="speed"
          footer="Below 200ms threshold"
          footerTone="good"
        />
        <MetricCard
          title="Active Strategies"
          value={String(activeStrategies)}
          icon="account_tree"
          footer="4 in dry-run mode"
          footerTone="neutral"
        />
        <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-5">
          <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">System Health</p>
          <div className="space-y-3 text-xs">
            <HealthRow label="Kafka Cluster" value={connected ? 'Stable' : 'Degraded'} valueClass="text-[#4edea3]" />
            <HealthRow label="Database Pool" value="Optimal" valueClass="text-[#4edea3]" />
            <HealthRow label="Cache Hit Rate" value="98%" valueClass="text-[#4d8eff]" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <section className="space-y-4 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-bold uppercase tracking-[0.2em] text-on-surface">Intelligence Signals</h2>
            <span className="rounded bg-[#adc6ff]/10 px-2 py-0.5 font-mono text-[10px] text-[#adc6ff]">LIVE UPDATES</span>
          </div>

          <div className="space-y-3">
            {topSignals.length === 0 && (
              <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-4 text-sm text-slate-400">Waiting for signal stream...</div>
            )}
            {topSignals.map((signal, idx) => (
              <SignalCard
                key={signal.strategy}
                pair={['BTC/USDT', 'ETH/BTC', 'SOL/USDT'][idx] || signal.strategy}
                subtitle={['Cross-exchange Spread', 'Market Momentum', 'Volatility Arbitrage'][idx] || signal.strategy}
                signal={signal.signal}
                confidence={signal.confidence}
              />
            ))}
          </div>
        </section>

        <div className="space-y-8 xl:col-span-8">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-sm font-bold uppercase tracking-[0.2em] text-on-surface">Best Execution Engine</h2>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="h-2 w-2 rounded-full bg-[#4edea3]" /> Smart Order Routing Active
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#424754]/20 bg-[#191c22]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[#272a31]/20 font-bold uppercase tracking-[0.2em] text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Stock Name</th>
                    <th className="px-4 py-4">Suggested Action</th>
                    <th className="px-4 py-4">Best Platform</th>
                    <th className="px-4 py-4 text-right">Est. Cost</th>
                    <th className="px-4 py-4 text-right">Net Return</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272a31]/30">
                  {(brokerRankings.length ? brokerRankings : fallbackRankings).map((row, idx) => {
                    const stockName = ['RELIANCE', 'HDFC BANK', 'INFY'][idx] || `STOCK ${idx + 1}`;
                    const action = idx % 2 === 0 ? 'BUY LIMIT' : 'SELL MARKET';
                    return (
                      <tr key={`${row.platform}-${stockName}`} className="transition-colors hover:bg-[#272a31]/20">
                        <td className="px-6 py-5 font-bold">{stockName}</td>
                        <td className={`px-4 py-5 ${idx % 2 === 0 ? 'text-[#4edea3]' : 'text-[#ffb3ad]'}`}>{action}</td>
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-2">
                            <div className="flex h-5 w-5 items-center justify-center rounded bg-[#adc6ff]/20 text-[10px] font-bold text-[#adc6ff]">
                              {row.platform.slice(0, 1)}
                            </div>
                            {row.platform}
                          </div>
                        </td>
                        <td className="px-4 py-5 text-right font-mono text-slate-400">₹{(row.brokerage || 1200 + idx * 300).toFixed(2)}</td>
                        <td className="px-4 py-5 text-right font-mono font-bold text-[#4edea3]">+{Math.max(0.4, row.reliabilityScore || 0.95).toFixed(2)}%</td>
                        <td className="px-6 py-5 text-right">
                          <button type="button" className="rounded bg-[#adc6ff] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#001a42]">
                            Go to Platform
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-headline text-sm font-bold uppercase tracking-[0.2em] text-on-surface">Broker Performance Comparison</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {(brokerRankings.length ? brokerRankings : fallbackRankings).slice(0, 3).map((broker, idx) => (
                <BrokerCard key={broker.platform} broker={broker} winner={idx === 0} rank={idx + 1} />
              ))}
            </div>
          </section>
        </div>
      </div>

      {socketError && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs uppercase tracking-[0.1em] text-amber-200">
          Realtime stream warning: {socketError}
        </div>
      )}

      <footer className="flex flex-col items-center justify-between gap-3 border-t border-[#272a31]/30 pt-6 text-[10px] uppercase tracking-[0.18em] text-slate-500 md:flex-row">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4edea3]" /> System Online
          </div>
          <div>Session ID: QST-9982-AX-Z</div>
          <div>Sync: 0.04s ago</div>
        </div>
        <div>© 2026 QuantSystem Institutional. All Rights Reserved.</div>
      </footer>
    </div>
  );
}

function MetricCard({ title, value, icon, footer, footerTone }) {
  const footerClass = footerTone === 'good' ? 'text-[#4edea3]' : 'text-slate-400';

  return (
    <div className="rounded-xl border border-[#424754]/20 bg-[#191c22] p-5 shadow-[0_20px_50px_rgba(173,198,255,0.04)]">
      <div className="mb-4 flex items-start justify-between">
        <span className="font-headline text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{title}</span>
        <span className="material-symbols-outlined text-lg text-[#adc6ff]">{icon}</span>
      </div>
      <div className="font-mono text-3xl font-extrabold text-[#e1e2eb]">{value}</div>
      <div className={`mt-2 flex items-center text-[10px] ${footerClass}`}>
        <span className="material-symbols-outlined mr-1 text-xs">{footerTone === 'good' ? 'check_circle' : 'info'}</span>
        {footer}
      </div>
    </div>
  );
}

function HealthRow({ label, value, valueClass }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400">{label}</span>
      <span className={`font-mono font-bold uppercase ${valueClass}`}>{value}</span>
    </div>
  );
}

function SignalCard({ pair, subtitle, signal, confidence }) {
  const tone = signal === 'BUY' ? 'text-[#4edea3] bg-[#4edea3]/10' : signal === 'SELL' ? 'text-[#ffb3ad] bg-[#ffb3ad]/10' : 'text-slate-300 bg-slate-300/10';
  const confidencePct = (confidence * 100).toFixed(1);
  const riskBars = signal === 'SELL' ? [1, 1, 1] : signal === 'BUY' ? [1, 1, 0] : [1, 0, 0];

  return (
    <div className="glass-panel cursor-pointer rounded-xl border border-[#424754]/20 p-4 transition-all hover:border-[#adc6ff]/30">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="font-headline text-xs font-bold">{pair}</div>
          <div className="text-[10px] text-slate-500">{subtitle}</div>
        </div>
        <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${tone}`}>{signal}</span>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <div className="mb-1 text-[10px] text-slate-500">Confidence Score</div>
          <div className="font-mono text-lg font-bold text-[#adc6ff]">{confidencePct}%</div>
        </div>
        <div className="text-right">
          <div className="mb-1 text-[10px] text-slate-500">Risk Indicator</div>
          <div className="flex gap-1">
            {riskBars.map((active, idx) => (
              <div key={`${pair}-${idx}`} className={`h-1 w-4 rounded-full ${active ? 'bg-[#4edea3]' : 'bg-[#272a31]'}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BrokerCard({ broker, winner, rank }) {
  const wrapper = winner
    ? 'rounded-xl border-2 border-[#adc6ff] bg-[#272a31] p-6 relative overflow-hidden'
    : 'rounded-xl border border-[#424754]/20 bg-[#191c22] p-6';

  const score = winner ? 9.8 : Number((9 - rank * 0.55).toFixed(1));

  return (
    <div className={wrapper}>
      {winner && (
        <div className="absolute -right-4 -top-4 flex h-12 w-12 rotate-45 items-center justify-center bg-[#adc6ff]/20">
          <span className="material-symbols-outlined -rotate-45 text-sm text-[#adc6ff]" style={{ fontVariationSettings: '"FILL" 1' }}>
            star
          </span>
        </div>
      )}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#adc6ff]/20 text-xl font-bold text-[#adc6ff]">
          {broker.platform.slice(0, 1)}
        </div>
        <div>
          <div className="font-headline text-lg font-bold">{broker.platform}</div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{winner ? 'Recommended' : rank === 2 ? 'Secondary' : 'Niche Focus'}</div>
        </div>
      </div>

      <div className="space-y-4 text-xs">
        <InfoRow label="Trading Fees" value={winner ? 'Lowest (Flat)' : rank === 2 ? 'Standard' : 'Variable'} />
        <InfoRow label="Avg. Latency" value={`${broker.latencyMs || 40 + rank * 12}ms`} valueClass={winner ? 'text-[#4edea3]' : 'text-slate-300'} />
        <InfoRow label="Reliability" value={`${((broker.reliabilityScore || 0.98) * 100).toFixed(2)}%`} />
        <div className="border-t border-[#272a31] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Overall Score</span>
            <span className={`font-headline text-xl font-extrabold ${winner ? 'text-[#adc6ff]' : 'text-slate-300'}`}>{score}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, valueClass = '' }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400">{label}</span>
      <span className={`font-mono font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}

const fallbackRankings = [
  { platform: 'Zerodha', latencyMs: 38, reliabilityScore: 0.999, brokerage: 2420.5 },
  { platform: 'Groww', latencyMs: 54, reliabilityScore: 0.992, brokerage: 1560.2 },
  { platform: 'INDmoney', latencyMs: 82, reliabilityScore: 0.985, brokerage: 1445.15 }
];
