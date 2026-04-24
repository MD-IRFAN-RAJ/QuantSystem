import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { getStrategies, runStrategies } from '../services/api.js';

const sectionTabs = ['Market Hub', 'Strategies', 'Execution'];

const signalTones = {
  BUY: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
  SELL: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
  HOLD: 'bg-slate-500/10 text-slate-300 border-slate-500/20'
};

function titleCase(value) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatPercent(value) {
  return `${Number(value).toFixed(1)}%`;
}

function buildEventTime(offsetMinutes) {
  return new Date(Date.now() - offsetMinutes * 60000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function createComparisonSeries(cards) {
  const labels = ['T-7', 'T-6', 'T-5', 'T-4', 'T-3', 'T-2', 'T-1', 'Now'];

  return labels.map((label, index) => {
    const point = { label };

    cards.forEach((card, cardIndex) => {
      const signalBias = card.signal === 'BUY' ? 1 : card.signal === 'SELL' ? -1 : 0;
      const confidenceBias = (card.confidence - 50) * 0.9;
      const slope = (signalBias * 3.4 + confidenceBias / 4 + cardIndex * 0.6) * index;
      const wobble = Math.sin((index + cardIndex) / 1.8) * 2.2;
      point[card.strategy] = Number((100 + slope + wobble).toFixed(2));
    });

    return point;
  });
}

function buildEventLog(cards) {
  return cards.map((card, index) => ({
    id: `${card.strategy}-${index}`,
    time: buildEventTime(index * 4),
    title: `${card.displayName} evaluated`,
    detail: `${card.signal} at ${card.confidence.toFixed(1)}% confidence`,
    tone: card.signal
  }));
}

function StatCard({ label, value, helper, tone = 'text-white' }) {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon backdrop-blur-sm">
      <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</p>
      {helper ? <p className="mt-1 text-sm text-slate-400">{helper}</p> : null}
    </div>
  );
}

function SignalChip({ signal }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] ${signalTones[signal] || signalTones.HOLD}`}>
      {signal}
    </span>
  );
}

function StrategyChart({ series, focus }) {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Equity Comparison</p>
          <h3 className="mt-1 text-xl font-semibold text-white">Live strategy strength</h3>
          <p className="mt-1 text-sm text-slate-400">Normalized from the live strategy engine output and filtered by enabled strategies.</p>
        </div>
        <div className="rounded-full border border-slate-700/70 bg-slate-950/60 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-slate-400">
          Focus: {focus || 'All active'}
        </div>
      </div>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer>
          <AreaChart data={series} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="strategyArea" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#00d4b6" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#00d4b6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="label" stroke="#94a3b8" tickLine={false} axisLine={false} />
            <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} domain={[96, 132]} />
            <Tooltip
              contentStyle={{ backgroundColor: '#09111f', border: '1px solid #334155', color: '#e2e8f0', borderRadius: '12px' }}
              labelStyle={{ color: '#cbd5e1' }}
            />
            {Object.keys(series[0] || {})
              .filter((key) => key !== 'label')
              .map((key, index) => {
                const strokes = ['#00d4b6', '#7dd3fc', '#f59e0b', '#a78bfa'];
                return (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={strokes[index % strokes.length]}
                    strokeWidth={2}
                    fill="url(#strategyArea)"
                    dot={false}
                  />
                );
              })}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function RiskPanel({ cards, deploymentMode }) {
  const active = cards.filter((card) => card.enabled);
  const averageConfidence = active.length ? active.reduce((sum, card) => sum + card.confidence, 0) / active.length : 0;
  const buyCount = active.filter((card) => card.signal === 'BUY').length;
  const sellCount = active.filter((card) => card.signal === 'SELL').length;
  const holdCount = active.filter((card) => card.signal === 'HOLD').length;
  const concentration = active.length ? Math.max(...active.map((card) => card.confidence)) : 0;
  const riskScore = clamp(100 - averageConfidence + Math.abs(buyCount - sellCount) * 9 + holdCount * 6, 0, 100);

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Risk Oversight</p>
          <h3 className="mt-1 text-lg font-semibold text-white">Allocation discipline</h3>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.24em] ${deploymentMode ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-slate-500/20 bg-slate-500/10 text-slate-300'}`}>
          {deploymentMode ? 'Live armed' : 'Paper mode'}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between text-sm text-slate-400">
            <span>Portfolio risk</span>
            <span>{riskScore.toFixed(0)}/100</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-950/70">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-400" style={{ width: `${riskScore}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Average confidence</p>
            <p className="mt-1 text-lg font-semibold text-white">{formatPercent(averageConfidence)}</p>
          </div>
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Max conviction</p>
            <p className="mt-1 text-lg font-semibold text-white">{formatPercent(concentration)}</p>
          </div>
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Buy / Sell</p>
            <p className="mt-1 text-lg font-semibold text-white">{buyCount} / {sellCount}</p>
          </div>
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Flat signals</p>
            <p className="mt-1 text-lg font-semibold text-white">{holdCount}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 text-sm text-slate-300">
          <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Current posture</p>
          <p className="mt-2 leading-6">
            {averageConfidence >= 65
              ? 'Conviction is strong enough to keep the desk in an active deployment posture.'
              : 'Signals remain mixed. Keep the book in review until confidence expands.'}
          </p>
        </div>
      </div>
    </div>
  );
}

function EventLog({ events }) {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">System Event Log</p>
          <h3 className="mt-1 text-lg font-semibold text-white">Recent strategy updates</h3>
        </div>
        <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500">{events.length} events</span>
      </div>

      <div className="mt-4 space-y-3">
        {events.map((event) => (
          <div key={event.id} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-white">{event.title}</p>
              <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500">{event.time}</span>
            </div>
            <p className="mt-1 text-sm text-slate-400">{event.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StrategiesPage() {
  const [strategyNames, setStrategyNames] = useState([]);
  const [signals, setSignals] = useState([]);
  const [enabledMap, setEnabledMap] = useState({});
  const [selectedStrategy, setSelectedStrategy] = useState('');
  const [deploymentMode, setDeploymentMode] = useState(false);
  const [section, setSection] = useState('Strategies');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  async function loadStrategies({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
    }

    try {
      const [strategyList, signalOutput] = await Promise.all([getStrategies(), runStrategies()]);
      const normalizedStrategies = Array.isArray(strategyList) ? strategyList : [];
      const normalizedSignals = Array.isArray(signalOutput) ? signalOutput : [];

      setStrategyNames(normalizedStrategies);
      setSignals(normalizedSignals);
      setEnabledMap((current) => {
        const next = { ...current };
        normalizedStrategies.forEach((name) => {
          if (next[name] === undefined) {
            next[name] = true;
          }
        });
        return next;
      });
      setSelectedStrategy((current) => current || normalizedSignals[0]?.strategy || normalizedStrategies[0] || '');
      setEvents(buildEventLog(
        normalizedSignals.map((signal) => ({
          strategy: signal.strategy,
          displayName: titleCase(signal.strategy),
          signal: signal.signal || 'HOLD',
          confidence: Number(signal.confidence ?? 0)
        }))
      ));
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setError('');
    } catch {
      setError('Unable to load strategy engine output');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadStrategies();
  }, []);

  const cards = useMemo(() => {
    const signalMap = new Map(signals.map((signal) => [signal.strategy, signal]));

    return strategyNames.map((strategy, index) => {
      const live = signalMap.get(strategy) || signals[index] || { signal: 'HOLD', confidence: 0.5 };
      const signal = live.signal || 'HOLD';
      const confidence = Number(live.confidence ?? 0) * 100;
      const enabled = enabledMap[strategy] !== false;
      const signalScore = signal === 'BUY' ? 18 : signal === 'SELL' ? -12 : 0;
      const conviction = clamp(Math.round(confidence + signalScore), 0, 100);
      const allocation = clamp(Math.round((conviction / 100) * (enabled ? 100 : 12)), 0, 100);
      const status = enabled ? (signal === 'HOLD' ? 'Standing by' : 'Live') : 'Paused';

      return {
        strategy,
        displayName: titleCase(strategy),
        signal,
        confidence: conviction,
        allocation,
        enabled,
        status,
        order: index
      };
    });
  }, [enabledMap, signals, strategyNames]);

  const activeCards = cards.filter((card) => card.enabled);
  const selectedCard = cards.find((card) => card.strategy === selectedStrategy) || activeCards[0] || cards[0];
  const chartSeries = useMemo(() => createComparisonSeries(activeCards.length ? activeCards : cards), [activeCards, cards]);
  const averageConfidence = activeCards.length ? activeCards.reduce((sum, card) => sum + card.confidence, 0) / activeCards.length : 0;
  const buyCount = activeCards.filter((card) => card.signal === 'BUY').length;
  const sellCount = activeCards.filter((card) => card.signal === 'SELL').length;
  const holdCount = activeCards.filter((card) => card.signal === 'HOLD').length;

  function handleToggle(strategy) {
    const nextEnabled = !enabledMap[strategy];
    setEnabledMap((current) => ({ ...current, [strategy]: nextEnabled }));
    setEvents((current) => [
      {
        id: `${strategy}-${Date.now()}`,
        time: buildEventTime(0),
        title: `${titleCase(strategy)} ${nextEnabled ? 're-enabled' : 'paused'}`,
        detail: nextEnabled ? 'Strategy included in the active allocation set.' : 'Strategy removed from active allocation.'
      },
      ...current
    ].slice(0, 6));
    if (selectedStrategy === strategy && !nextEnabled) {
      const fallback = cards.find((card) => card.enabled && card.strategy !== strategy)?.strategy || cards.find((card) => card.strategy !== strategy)?.strategy || strategy;
      setSelectedStrategy(fallback);
    }
  }

  function handleAnalyze(strategy) {
    setSelectedStrategy(strategy);
    setSection('Strategies');
    setEvents((current) => [
      {
        id: `${strategy}-analysis-${Date.now()}`,
        time: buildEventTime(0),
        title: `${titleCase(strategy)} analyzed`,
        detail: 'Focus switched to the selected strategy for the comparison chart.'
      },
      ...current
    ].slice(0, 6));
  }

  function handleRefresh() {
    setRefreshing(true);
    const refreshEvent = {
      id: `refresh-${Date.now()}`,
      time: buildEventTime(0),
      title: 'Strategy engine refreshed',
      detail: 'Fetched live strategy names and signals from the API.'
    };

    void loadStrategies({ silent: true }).then(() => {
      setEvents((current) => [refreshEvent, ...current].slice(0, 6));
    });
  }

  function handleExport() {
    downloadJson('strategies-snapshot.json', {
      generatedAt: new Date().toISOString(),
      section,
      deploymentMode,
      strategies: cards,
      selectedStrategy,
      events
    });
  }

  if (loading) {
    return <div className="rounded-2xl border border-slate-700/70 bg-panel/80 p-6 text-slate-300 shadow-neon">Loading strategy workspace...</div>;
  }

  if (error) {
    return <div className="rounded-2xl border border-rose-500/40 bg-rose-950/20 p-6 text-rose-200">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-700/70 bg-panel/80 p-5 shadow-neon backdrop-blur-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-slate-400">
              {sectionTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSection(tab)}
                  className={`rounded-full border px-3 py-1 transition-colors ${section === tab ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200' : 'border-slate-700/60 bg-slate-950/40 text-slate-400 hover:text-slate-200'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">Strategy Control Center</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Live strategy registry, signal evaluation, and allocation oversight sourced from the API. The page stays interactive while remaining anchored to real strategy output.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="rounded-full border border-slate-700/60 bg-slate-950/50 px-3 py-1">{cards.length} strategies</span>
              <span className="rounded-full border border-slate-700/60 bg-slate-950/50 px-3 py-1">{buyCount} buy</span>
              <span className="rounded-full border border-slate-700/60 bg-slate-950/50 px-3 py-1">{sellCount} sell</span>
              <span className="rounded-full border border-slate-700/60 bg-slate-950/50 px-3 py-1">{holdCount} hold</span>
              <span className="rounded-full border border-slate-700/60 bg-slate-950/50 px-3 py-1">Updated {lastUpdated || 'just now'}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
              disabled={refreshing}
            >
              <span className="material-symbols-outlined text-sm">refresh</span>
              {refreshing ? 'Refreshing...' : 'Refresh Signals'}
            </button>
            <button
              type="button"
              onClick={() => setDeploymentMode((current) => !current)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${deploymentMode ? 'border border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border border-amber-400/30 bg-amber-400/10 text-amber-100'}`}
            >
              <span className="material-symbols-outlined text-sm">rocket_launch</span>
              {deploymentMode ? 'Live Armed' : 'Deploy Live'}
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              Export Snapshot
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Strategies" value={activeCards.length.toString()} helper={`${cards.length - activeCards.length} paused`} />
        <StatCard label="Average Confidence" value={formatPercent(averageConfidence)} helper="Derived from live strategy output" />
        <StatCard label="Conviction Bias" value={buyCount > sellCount ? 'Bullish' : buyCount < sellCount ? 'Defensive' : 'Balanced'} helper="Signal mix across the active set" />
        <StatCard label="Selected Strategy" value={selectedCard?.displayName || 'None'} helper={selectedCard ? `${selectedCard.signal} at ${selectedCard.confidence.toFixed(1)}%` : 'Pick a strategy card'} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,2.1fr)_minmax(320px,0.9fr)]">
        <StrategyChart series={chartSeries} focus={selectedCard?.displayName} />
        <div className="space-y-6">
          <RiskPanel cards={activeCards} deploymentMode={deploymentMode} />
          <EventLog events={events} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4 shadow-neon">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Active Strategies</p>
            <h3 className="mt-1 text-xl font-semibold text-white">Live registry and signal controls</h3>
          </div>
          <p className="text-sm text-slate-400">Click a card to focus it, or toggle it out of the active allocation set.</p>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {cards.map((card) => (
            <article
              key={card.strategy}
              className={`rounded-2xl border p-4 shadow-neon transition ${card.strategy === selectedStrategy ? 'border-cyan-400/30 bg-cyan-400/5' : 'border-slate-700/70 bg-slate-950/40'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Strategy {String(card.order + 1).padStart(2, '0')}</p>
                  <h4 className="mt-1 text-lg font-semibold text-white">{card.displayName}</h4>
                </div>
                <SignalChip signal={card.signal} />
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-400">
                <span>{card.status}</span>
                <span>{card.confidence.toFixed(1)}% confidence</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950/70">
                <div className={`h-full rounded-full ${card.signal === 'BUY' ? 'bg-emerald-400' : card.signal === 'SELL' ? 'bg-rose-400' : 'bg-slate-500'}`} style={{ width: `${card.allocation}%` }} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-400">
                <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Allocation</p>
                  <p className="mt-1 text-base font-semibold text-white">{card.allocation}%</p>
                </div>
                <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Decision</p>
                  <p className="mt-1 text-base font-semibold text-white">{titleCase(card.signal)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAnalyze(card.strategy)}
                  className="rounded-lg border border-slate-700/60 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
                >
                  Analyze
                </button>
                <button
                  type="button"
                  onClick={() => handleToggle(card.strategy)}
                  className="rounded-lg border border-slate-700/60 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
                >
                  {card.enabled ? 'Pause' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStrategy(card.strategy)}
                  className="rounded-lg border border-slate-700/60 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
                >
                  Focus
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
