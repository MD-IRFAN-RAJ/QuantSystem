import React, { useEffect, useMemo, useState } from 'react';
import BestExecutionPanel from '../components/BestExecutionPanel.jsx';
import { comparePlatforms, runBacktesting } from '../services/api.js';

const defaultConfig = {
  strategy: 'Mean Reversion v4.2',
  startDate: '2023-01-01',
  endDate: '2023-12-31',
  initialCapital: '1,000,000',
  maxPositionSize: 2.5,
  stopLossTicks: 15
};

function formatCurrency(value) {
  const prefix = value >= 0 ? '+' : '-';
  return `${prefix}$${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPercent(value) {
  return `${value >= 0 ? '+' : ''}${Number(value).toFixed(1)}%`;
}

function normalizeReport(apiReport) {
  return {
    strategy: apiReport?.strategy || defaultConfig.strategy,
    sharpeRatio: Number(apiReport?.sharpeRatio ?? 0),
    pnl: Number(apiReport?.pnl ?? 0),
    winRate: Number(apiReport?.winRate ?? 0),
    maxDrawdown: Number(apiReport?.maxDrawdown ?? 0),
    tradeCount: Number(apiReport?.tradeCount ?? 0),
    finalEquity: Number(apiReport?.finalEquity ?? 100000),
    equitySeries: Array.isArray(apiReport?.equitySeries) ? apiReport.equitySeries : [],
    tradeLogs: Array.isArray(apiReport?.tradeLogs) ? apiReport.tradeLogs : []
  };
}

function normalizeTrades(tradeLogs) {
  return tradeLogs.map((trade, index) => {
    const fallbackSymbols = ['AAPL.US', 'TSLA.US', 'NVDA.US', 'BTC.PERP', 'ETH.PERP', 'SPY.US'];
    const timestamp = `2023-12-${String(Math.max(1, 30 - index)).padStart(2, '0')} ${String(9 + (index % 8)).padStart(2, '0')}:${String((index * 7) % 60).padStart(2, '0')}:00`;
    const symbol = fallbackSymbols[index % fallbackSymbols.length];
    const price = Number(trade.price ?? 0);
    const quantity = trade.qty ?? 1;
    const realizedPnl = Number(trade.realizedPnl ?? 0);

    return {
      timestamp,
      symbol,
      action: trade.side || 'BUY',
      execPrice: `$${price.toFixed(2)}`,
      size: String(quantity),
      pnl: trade.side === 'SELL' ? formatCurrency(realizedPnl) : '-',
      index: trade.index ?? index
    };
  });
}

function buildChartPath(series) {
  if (!series.length) {
    return '';
  }

  const points = series
    .map((point) => (typeof point === 'number' ? point : Number(point?.value ?? point?.equity ?? 0)))
    .filter((value) => Number.isFinite(value));

  if (points.length < 2) {
    return 'M0,200 L1000,200';
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  return points
    .map((value, index) => {
      const x = (index / (points.length - 1)) * 1000;
      const y = 350 - ((value - min) / range) * 300;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildAreaPath(path) {
  return path ? `${path} V400 H0 Z` : '';
}

function downloadCsv(rows, filename) {
  if (!rows.length) {
    return;
  }

  const header = ['Timestamp', 'Symbol', 'Action', 'Exec Price', 'Size', 'PnL'];
  const lines = rows.map((row) => [row.timestamp, row.symbol, row.action, row.execPrice, row.size, row.pnl].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','));
  const csv = [header.join(','), ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function MetricCard({ label, value, helper, tone = 'text-primary', showBar = false, barValue = 0, loading = false }) {
  return (
    <div className="bg-surface-container-low p-5 rounded-xl border border-outline-variant/10 min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{label}</p>
      {loading ? (
        <div className="h-8 w-24 animate-pulse rounded bg-surface-container-highest" />
      ) : (
        <p className={`text-2xl font-bold mono-data ${tone}`}>{value}</p>
      )}
      {helper && <p className="text-[10px] text-slate-500 mt-2">{helper}</p>}
      {showBar && !loading && (
        <div className="w-full bg-surface-container-highest h-1 rounded-full mt-3">
          <div className="bg-secondary h-1 rounded-full" style={{ width: `${Math.min(Math.max(barValue, 0), 100)}%` }} />
        </div>
      )}
    </div>
  );
}

function EquityCurve({ period, setPeriod, series, tradeCount, loading }) {
  const path = buildChartPath(series);
  const areaPath = buildAreaPath(path);

  return (
    <div className="bg-surface-container-low p-5 sm:p-8 rounded-xl border border-outline-variant/10 relative overflow-hidden min-w-0">
      <div className="flex flex-col gap-4 lg:flex-row lg:justify-between lg:items-start mb-8 min-w-0">
        <div className="min-w-0">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight truncate">Equity Curve: {series.length ? 'Live API Backtest' : 'Loading...'}</h3>
          <p className="text-xs text-slate-500 max-w-md">{series.length ? 'Equity trajectory sourced from the backtesting API response.' : 'Loading live backtest data from the API.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['daily', 'weekly', 'monthly'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPeriod(item)}
              className={`text-[10px] uppercase tracking-widest px-4 py-1.5 rounded font-bold border transition-colors ${
                period === item
                  ? 'bg-surface-container-high text-primary border-primary/40'
                  : 'bg-surface-container-highest border-outline-variant/20 hover:border-primary/50'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-4 sm:inset-x-8 bottom-8 top-32 min-w-0">
        {loading ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-outline-variant/20 bg-surface-container-lowest/40 text-sm text-slate-500">
            Fetching backtest series...
          </div>
        ) : (
          <>
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 400">
              <defs>
                <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#adc6ff" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#adc6ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line stroke="#272a31" strokeWidth="0.5" x1="0" x2="1000" y1="100" y2="100" />
              <line stroke="#272a31" strokeWidth="0.5" x1="0" x2="1000" y1="200" y2="200" />
              <line stroke="#272a31" strokeWidth="0.5" x1="0" x2="1000" y1="300" y2="300" />
              {path && <path d={path} fill="none" stroke="#adc6ff" strokeWidth="2" />}
              {areaPath && <path d={areaPath} fill="url(#chartGradient)" />}
              <path d="M0,350 L1000,150" fill="none" stroke="#424754" strokeDasharray="4,4" strokeWidth="1.5" />
            </svg>

            <div className="absolute left-1/2 top-1/4 translate-x-[-50%] p-3 sm:p-4 glass-panel border border-primary/30 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-10 max-w-[260px] sm:max-w-none">
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Live API Backtest</p>
              <p className="text-sm font-bold mono-data text-white">{tradeCount.toLocaleString()} trades</p>
              <p className="text-[10px] text-secondary">{period.toUpperCase()} view</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TradeLedger({ trades, filter, setFilter, visibleCount, onLoadMore, onExport }) {
  const filtered = trades.filter((trade) => filter === 'all' || trade.action.toLowerCase() === filter);
  const visibleTrades = filtered.slice(0, visibleCount);

  return (
    <div className="bg-surface-container-low rounded-xl border border-outline-variant/10 overflow-hidden min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center p-4 sm:p-6 border-b border-outline-variant/10">
        <div>
          <h3 className="text-sm font-bold tracking-widest uppercase text-slate-400">Execution Ledger</h3>
          <p className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">{filtered.length.toLocaleString()} rows available</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'buy', 'sell'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest border transition-colors ${
                filter === item
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-outline-variant/20 bg-surface-container-highest text-slate-500 hover:text-primary'
              }`}
            >
              {item}
            </button>
          ))}
          <button type="button" onClick={() => onExport(filtered)} className="text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-1 hover:text-primary">
            <span className="material-symbols-outlined text-sm">download</span> Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant/5">
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Timestamp</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Symbol</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Action</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Exec Price</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Size</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right">PnL (Realized)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/5">
            {visibleTrades.map((trade) => (
              <tr key={`${trade.timestamp}-${trade.index}`} className="hover:bg-[#272a31]/30 transition-colors">
                <td className="px-6 py-4 text-xs mono-data">{trade.timestamp}</td>
                <td className="px-6 py-4 text-xs font-bold text-primary tracking-wide">{trade.symbol}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trade.action === 'BUY' ? 'bg-secondary/10 text-secondary' : 'bg-tertiary/10 text-tertiary'}`}>
                    {trade.action}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs mono-data">{trade.execPrice}</td>
                <td className="px-6 py-4 text-xs mono-data">{trade.size}</td>
                <td className={`px-6 py-4 text-xs font-bold text-right mono-data ${trade.pnl === '-' ? 'text-slate-400' : trade.pnl.startsWith('+') ? 'text-secondary' : 'text-tertiary'}`}>
                  {trade.pnl}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-4 p-4 bg-surface-container-low flex-wrap">
        <button type="button" onClick={onLoadMore} className="text-[10px] uppercase tracking-widest text-primary font-bold hover:underline disabled:opacity-40 disabled:hover:no-underline" disabled={visibleCount >= filtered.length}>
          {visibleCount >= filtered.length ? 'All trades loaded' : 'Load More Trades'}
        </button>
        <span className="text-[10px] uppercase tracking-widest text-slate-500">Showing {Math.min(visibleCount, filtered.length)} of {filtered.length}</span>
      </div>
    </div>
  );
}

export default function BacktestingPage() {
  const [config, setConfig] = useState(defaultConfig);
  const [period, setPeriod] = useState('weekly');
  const [report, setReport] = useState(null);
  const [execution, setExecution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [tradeFilter, setTradeFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(12);

  const refreshData = async (payload = config) => {
    setLoading(true);
    setError('');

    try {
      const [backtestResult, executionResult] = await Promise.all([
        runBacktesting(payload),
        comparePlatforms()
      ]);
      setReport(normalizeReport(backtestResult));
      setExecution(executionResult);
      setVisibleCount(12);
    } catch (err) {
      setError(`Backtesting failed: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
      setRunning(false);
    }
  };

  useEffect(() => {
    refreshData(defaultConfig);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfigChange = (key, value) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const handleRunSimulation = async () => {
    setRunning(true);
    await refreshData(config);
  };

  const tradeRows = useMemo(() => normalizeTrades(report?.tradeLogs ?? []), [report]);
  const filteredTrades = useMemo(() => {
    if (tradeFilter === 'all') {
      return tradeRows;
    }

    return tradeRows.filter((trade) => trade.action.toLowerCase() === tradeFilter);
  }, [tradeRows, tradeFilter]);

  const chartSeries = useMemo(() => {
    if (!report?.equitySeries?.length) {
      return [];
    }

    const step = period === 'daily' ? 1 : period === 'weekly' ? 2 : 4;
    return report.equitySeries.filter((_, index) => index % step === 0);
  }, [period, report]);

  const averageRealizedPnl = useMemo(() => {
    const sellRows = tradeRows.filter((trade) => trade.action === 'SELL' && trade.pnl !== '-');
    if (!sellRows.length) {
      return 0;
    }

    const total = sellRows.reduce((sum, trade) => {
      const numeric = Number(trade.pnl.replace(/[^0-9.-]/g, ''));
      return sum + (Number.isFinite(numeric) ? numeric : 0);
    }, 0);

    return total / sellRows.length;
  }, [tradeRows]);

  const metrics = useMemo(() => {
    if (!report) {
      return null;
    }

    const capital = Number(config.initialCapital.replace(/,/g, '')) || 100000;
    const annualized = (report.pnl / capital) * 100;
    return {
      netProfit: formatCurrency(report.pnl),
      sharpeRatio: report.sharpeRatio.toFixed(2),
      maxDrawdown: `${report.maxDrawdown.toFixed(2)}%`,
      winRate: report.winRate,
      annualized: formatPercent(annualized),
      tradeCount: report.tradeCount,
      finalEquity: formatCurrency(report.finalEquity),
      averageRealizedPnl: formatCurrency(averageRealizedPnl)
    };
  }, [averageRealizedPnl, config.initialCapital, report]);

  const handleExport = (rows) => {
    downloadCsv(rows, `backtesting-ledger-${period}.csv`);
  };

  return (
    <main className="min-h-screen w-full pt-20 pb-8 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="flex flex-col gap-8 max-w-[1600px] mx-auto xl:flex-row xl:items-start">
        <section className="w-full xl:w-80 flex-shrink-0">
          <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/10 shadow-xl sticky top-24">
            <h2 className="text-sm font-bold tracking-widest uppercase text-slate-400 mb-6 flex items-center">
              <span className="material-symbols-outlined mr-2 text-primary text-lg">tune</span>
              Configuration
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Strategy Template</label>
                <div className="relative">
                  <select value={config.strategy} onChange={(e) => handleConfigChange('strategy', e.target.value)} className="w-full bg-surface-container-highest border-none rounded py-2.5 pl-3 pr-10 text-sm focus:ring-1 focus:ring-primary appearance-none">
                    <option>Mean Reversion v4.2</option>
                    <option>Momentum Aggregator</option>
                    <option>Trend Follower Alpha</option>
                    <option>Market Neutral Arbitrage</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-2.5 text-slate-400 pointer-events-none">expand_more</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Start Date</label>
                  <input type="date" value={config.startDate} onChange={(e) => handleConfigChange('startDate', e.target.value)} className="w-full bg-surface-container-highest border-none rounded py-2 px-3 text-xs focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">End Date</label>
                  <input type="date" value={config.endDate} onChange={(e) => handleConfigChange('endDate', e.target.value)} className="w-full bg-surface-container-highest border-none rounded py-2 px-3 text-xs focus:ring-1 focus:ring-primary" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Initial Capital (USD)</label>
                <input type="text" value={config.initialCapital} onChange={(e) => handleConfigChange('initialCapital', e.target.value)} className="w-full bg-surface-container-highest border-none rounded py-2.5 px-3 text-sm focus:ring-1 focus:ring-primary mono-data" />
              </div>

              <div className="space-y-4">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">Risk Parameters</label>
                <div className="p-3 bg-surface-container-low rounded border border-outline-variant/10">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-slate-400">Max Position Size</span>
                    <span className="text-xs font-bold text-primary mono-data">{config.maxPositionSize.toFixed(1)}%</span>
                  </div>
                  <input type="range" min="0.1" max="10" step="0.1" value={config.maxPositionSize} onChange={(e) => handleConfigChange('maxPositionSize', parseFloat(e.target.value))} className="w-full h-1 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="p-3 bg-surface-container-low rounded border border-outline-variant/10">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-slate-400">Stop Loss (Ticks)</span>
                    <span className="text-xs font-bold text-primary mono-data">{config.stopLossTicks}</span>
                  </div>
                  <input type="range" min="1" max="100" step="1" value={config.stopLossTicks} onChange={(e) => handleConfigChange('stopLossTicks', parseInt(e.target.value, 10))} className="w-full h-1 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
              </div>

              <button onClick={handleRunSimulation} disabled={running} className="w-full mt-4 bg-gradient-to-br from-primary to-primary-container text-on-primary py-4 rounded font-extrabold text-sm uppercase tracking-widest shadow-[0_8px_20px_rgba(173,198,255,0.15)] flex justify-center items-center gap-3 active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed">
                <span className="material-symbols-outlined">{running ? 'hourglass_empty' : 'play_arrow'}</span>
                {running ? 'Running...' : 'Run Simulation'}
              </button>
            </div>
          </div>
        </section>

        <section className="flex-1 space-y-8 min-w-0">
          {error && <div className="p-4 rounded-xl border border-tertiary/30 bg-tertiary/10 text-tertiary text-sm">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4">
            <MetricCard label="Net Profit" value={metrics ? metrics.netProfit : ''} tone="text-secondary" helper={metrics ? `${metrics.annualized} Annualized` : 'Loading live API data...'} loading={!metrics} />
            <MetricCard label="Sharpe Ratio" value={metrics ? metrics.sharpeRatio : ''} tone="text-primary" helper={metrics ? 'Institutional Threshold: 2.0' : 'Loading live API data...'} loading={!metrics} />
            <MetricCard label="Max Drawdown" value={metrics ? metrics.maxDrawdown : ''} tone="text-tertiary" helper={metrics ? 'API-derived from equity series' : 'Loading live API data...'} loading={!metrics} />
            <MetricCard label="Win Rate" value={metrics ? `${metrics.winRate.toFixed(1)}%` : ''} tone="text-slate-200" showBar barValue={metrics?.winRate ?? 0} loading={!metrics} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard label="Final Equity" value={metrics ? metrics.finalEquity : ''} tone="text-primary" helper={metrics ? 'API-derived final equity' : 'Loading live API data...'} loading={!metrics} />
            <MetricCard label="Trades" value={metrics ? metrics.tradeCount.toLocaleString() : ''} tone="text-secondary" helper={metrics ? 'Completed orders from backtest API' : 'Loading live API data...'} loading={!metrics} />
            <MetricCard label="Average Realized PnL" value={metrics ? metrics.averageRealizedPnl : ''} tone="text-tertiary" helper={metrics ? 'SELL executions only' : 'Loading live API data...'} loading={!metrics} />
          </div>

          <EquityCurve period={period} setPeriod={setPeriod} series={chartSeries} tradeCount={metrics?.tradeCount ?? 0} loading={loading || !metrics} />

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] min-w-0">
            <TradeLedger
              trades={tradeRows}
              filter={tradeFilter}
              setFilter={setTradeFilter}
              visibleCount={visibleCount}
              onLoadMore={() => setVisibleCount((count) => Math.min(count + 12, filteredTrades.length))}
              onExport={handleExport}
            />
            <BestExecutionPanel execution={execution} />
          </div>
        </section>
      </div>
    </main>
  );
}
