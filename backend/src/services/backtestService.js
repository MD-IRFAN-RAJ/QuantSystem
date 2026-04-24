import { logger } from '../config/logger.js';
import { getRecentMarketData } from './marketDataService.js';

const SHORT_MA_PERIOD = 5;
const LONG_MA_PERIOD = 20;
const DEFAULT_INITIAL_BALANCE = 100000;
const DEFAULT_LIMIT = 500;
const TRADING_DAYS = 252;

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePoint(point) {
  if (!point || typeof point !== 'object') {
    return null;
  }

  const price = toNumber(point.price);
  const timestamp = point.timestamp || point.ts || point.recorded_at;

  if (!price || !timestamp) {
    return null;
  }

  return {
    timestamp: new Date(timestamp).toISOString(),
    price
  };
}

function normalizePriceArray(prices = []) {
  if (!Array.isArray(prices)) {
    return [];
  }

  return prices
    .map((price, index) => ({
      timestamp: new Date(Date.now() + index * 1000).toISOString(),
      price: toNumber(price)
    }))
    .filter((point) => point.price && Number.isFinite(point.price));
}

function sortAndSanitize(data) {
  const sorted = [...data]
    .filter((point) => point && point.price > 0 && point.timestamp)
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const unique = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const prev = unique[unique.length - 1];
    const curr = sorted[i];

    if (!prev || prev.timestamp !== curr.timestamp) {
      unique.push(curr);
      continue;
    }

    unique[unique.length - 1] = curr;
  }

  return unique;
}

function assertHistoricalData(data) {
  if (!Array.isArray(data) || data.length < 2) {
    throw new Error('Insufficient historical data. Need at least 2 valid points.');
  }

  for (let i = 0; i < data.length; i += 1) {
    const point = data[i];
    if (!point.timestamp || !Number.isFinite(point.price) || point.price <= 0) {
      throw new Error(`Invalid market point at index ${i}.`);
    }
  }
}

function sma(prices, endIndex, period) {
  if (endIndex - period + 1 < 0) {
    return null;
  }

  let sum = 0;
  for (let i = endIndex - period + 1; i <= endIndex; i += 1) {
    sum += prices[i];
  }

  return sum / period;
}

export async function loadHistoricalData({ historicalData, prices, limit = DEFAULT_LIMIT } = {}) {
  let normalized = [];

  if (Array.isArray(historicalData) && historicalData.length) {
    normalized = historicalData.map(normalizePoint).filter(Boolean);
  } else if (Array.isArray(prices) && prices.length) {
    normalized = normalizePriceArray(prices);
  } else {
    const rows = await getRecentMarketData(limit);
    normalized = rows
      .map((row) => ({
        timestamp: row.recorded_at,
        price: toNumber(row.price)
      }))
      .filter((point) => point.price && point.timestamp);
  }

  const data = sortAndSanitize(normalized);
  assertHistoricalData(data);

  logger.info('Loaded historical data for backtest', {
    points: data.length,
    from: data[0].timestamp,
    to: data[data.length - 1].timestamp
  });

  return data;
}

export function runStrategy(data, { shortPeriod = SHORT_MA_PERIOD, longPeriod = LONG_MA_PERIOD } = {}) {
  const prices = data.map((point) => point.price);
  const signals = [];

  for (let i = 0; i < data.length; i += 1) {
    const currentShort = sma(prices, i, shortPeriod);
    const currentLong = sma(prices, i, longPeriod);

    if (currentShort === null || currentLong === null || i === 0) {
      signals.push('HOLD');
      continue;
    }

    const prevShort = sma(prices, i - 1, shortPeriod);
    const prevLong = sma(prices, i - 1, longPeriod);

    if (prevShort === null || prevLong === null) {
      signals.push('HOLD');
      continue;
    }

    const crossedAbove = prevShort <= prevLong && currentShort > currentLong;
    const crossedBelow = prevShort >= prevLong && currentShort < currentLong;

    if (crossedAbove) {
      signals.push('BUY');
    } else if (crossedBelow) {
      signals.push('SELL');
    } else {
      signals.push('HOLD');
    }
  }

  return signals;
}

export function executeTrade(signal, state, { timestamp, price }) {
  const nextState = { ...state };
  let trade = null;

  if (signal === 'BUY' && nextState.cash > 0) {
    const quantity = nextState.cash / price;
    if (quantity > 0) {
      nextState.holdings += quantity;
      nextState.cash = 0;
      nextState.lastEntryPrice = price;
      trade = {
        side: 'BUY',
        timestamp,
        price: Number(price.toFixed(2)),
        quantity: Number(quantity.toFixed(8)),
        realizedPnl: 0
      };
    }
  }

  if (signal === 'SELL' && nextState.holdings > 0) {
    const proceeds = nextState.holdings * price;
    const costBasis = nextState.holdings * (nextState.lastEntryPrice || price);
    const realizedPnl = proceeds - costBasis;

    trade = {
      side: 'SELL',
      timestamp,
      price: Number(price.toFixed(2)),
      quantity: Number(nextState.holdings.toFixed(8)),
      realizedPnl: Number(realizedPnl.toFixed(2))
    };

    nextState.cash += proceeds;
    nextState.holdings = 0;
    nextState.lastEntryPrice = null;
  }

  nextState.equity = nextState.cash + nextState.holdings * price;

  return {
    state: nextState,
    trade
  };
}

export function calculateMetrics(trades, equityCurve, { initialBalance, riskFreeRate = 0 } = {}) {
  const finalEquity = equityCurve.length ? equityCurve[equityCurve.length - 1].equity : initialBalance;
  const profitLoss = Number((finalEquity - initialBalance).toFixed(2));

  const closedTrades = trades.filter((trade) => trade.side === 'SELL');
  const wins = closedTrades.filter((trade) => trade.realizedPnl > 0).length;
  const winRate = closedTrades.length ? Number(((wins / closedTrades.length) * 100).toFixed(2)) : 0;

  const returns = [];
  for (let i = 1; i < equityCurve.length; i += 1) {
    const prev = equityCurve[i - 1].equity;
    const curr = equityCurve[i].equity;
    if (prev > 0) {
      returns.push((curr - prev) / prev);
    }
  }

  const avgReturn = returns.length
    ? returns.reduce((sum, value) => sum + value, 0) / returns.length
    : 0;

  const variance = returns.length
    ? returns.reduce((sum, value) => sum + (value - avgReturn) ** 2, 0) / returns.length
    : 0;

  const stdDev = Math.sqrt(variance);
  const sharpeRatio = stdDev > 0
    ? Number((((avgReturn - riskFreeRate / TRADING_DAYS) / stdDev) * Math.sqrt(TRADING_DAYS)).toFixed(4))
    : 0;

  let peak = equityCurve.length ? equityCurve[0].equity : initialBalance;
  let maxDrawdown = 0;

  for (let i = 0; i < equityCurve.length; i += 1) {
    const equity = equityCurve[i].equity;
    if (equity > peak) {
      peak = equity;
    }

    if (peak > 0) {
      const drawdown = (peak - equity) / peak;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
  }

  return {
    profitLoss,
    totalTrades: trades.length,
    winRate,
    sharpeRatio,
    maxDrawdown: Number((maxDrawdown * 100).toFixed(2)),
    finalEquity: Number(finalEquity.toFixed(2))
  };
}

export async function runBacktest(input = {}) {
  const initialBalance = Number(input.initialBalance ?? input.initialCapital ?? DEFAULT_INITIAL_BALANCE);
  if (!Number.isFinite(initialBalance) || initialBalance <= 0) {
    throw new Error('initialBalance must be a positive number.');
  }

  const data = await loadHistoricalData(input);
  const signals = runStrategy(data, input);

  let state = {
    cash: initialBalance,
    holdings: 0,
    equity: initialBalance,
    lastEntryPrice: null
  };

  const trades = [];
  const equityCurve = [];

  for (let i = 0; i < data.length; i += 1) {
    const point = data[i];
    const signal = signals[i] || 'HOLD';

    const { state: nextState, trade } = executeTrade(signal, state, point);
    state = nextState;

    equityCurve.push({
      timestamp: point.timestamp,
      equity: Number(state.equity.toFixed(2)),
      cash: Number(state.cash.toFixed(2)),
      holdings: Number(state.holdings.toFixed(8)),
      price: Number(point.price.toFixed(2)),
      signal
    });

    if (trade) {
      trades.push({
        ...trade,
        equityAfterTrade: Number(state.equity.toFixed(2))
      });
    }

    logger.debug('Backtest step', {
      index: i,
      timestamp: point.timestamp,
      price: point.price,
      signal,
      cash: state.cash,
      holdings: state.holdings,
      equity: state.equity
    });
  }

  if (state.holdings > 0) {
    const lastPoint = data[data.length - 1];
    const { state: settledState, trade } = executeTrade('SELL', state, lastPoint);
    state = settledState;
    if (trade) {
      trades.push({
        ...trade,
        forcedExit: true,
        equityAfterTrade: Number(state.equity.toFixed(2))
      });
    }
    equityCurve[equityCurve.length - 1] = {
      ...equityCurve[equityCurve.length - 1],
      equity: Number(state.equity.toFixed(2)),
      cash: Number(state.cash.toFixed(2)),
      holdings: 0,
      signal: 'SELL'
    };
  }

  const metrics = calculateMetrics(trades, equityCurve, {
    initialBalance,
    riskFreeRate: Number(input.riskFreeRate ?? 0)
  });

  const result = {
    ...metrics,
    equityCurve,
    trades,
    strategy: input.strategyName || 'movingAverageCross',
    pnl: metrics.profitLoss,
    tradeCount: metrics.totalTrades,
    tradeLogs: trades
  };

  logger.info('Backtest completed', {
    strategy: result.strategy,
    points: data.length,
    profitLoss: result.profitLoss,
    sharpeRatio: result.sharpeRatio,
    maxDrawdown: result.maxDrawdown,
    totalTrades: result.totalTrades
  });

  return result;
}

export async function runSampleBacktest() {
  const syntheticData = Array.from({ length: 120 }, (_, i) => ({
    timestamp: new Date(Date.now() + i * 60000).toISOString(),
    price: 100 + Math.sin(i / 7) * 4 + i * 0.15
  }));

  const report = await runBacktest({
    historicalData: syntheticData,
    initialBalance: 10000
  });

  if (!Number.isFinite(report.profitLoss) || !Array.isArray(report.trades) || !Array.isArray(report.equityCurve)) {
    throw new Error('Sample backtest validation failed.');
  }

  return report;
}
