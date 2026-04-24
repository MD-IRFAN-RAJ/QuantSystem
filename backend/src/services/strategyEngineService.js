const STRATEGIES = {
  momentum: (ticks) => {
    if (ticks.length < 5) return { signal: 'HOLD', confidence: 0.5 };
    const delta = ticks[0].price - ticks[4].price;
    if (delta > 120) return { signal: 'BUY', confidence: 0.72 };
    if (delta < -120) return { signal: 'SELL', confidence: 0.7 };
    return { signal: 'HOLD', confidence: 0.55 };
  },
  meanReversion: (ticks) => {
    if (ticks.length < 10) return { signal: 'HOLD', confidence: 0.5 };
    const avg = ticks.slice(0, 10).reduce((acc, t) => acc + Number(t.price), 0) / 10;
    const latest = Number(ticks[0].price);
    if (latest < avg * 0.995) return { signal: 'BUY', confidence: 0.68 };
    if (latest > avg * 1.005) return { signal: 'SELL', confidence: 0.68 };
    return { signal: 'HOLD', confidence: 0.52 };
  },
  volatilityBreakout: (ticks) => {
    if (ticks.length < 15) return { signal: 'HOLD', confidence: 0.5 };
    const prices = ticks.slice(0, 15).map((t) => Number(t.price));
    const max = Math.max(...prices);
    const min = Math.min(...prices);
    const latest = prices[0];
    if (latest >= max * 0.999) return { signal: 'BUY', confidence: 0.74 };
    if (latest <= min * 1.001) return { signal: 'SELL', confidence: 0.74 };
    return { signal: 'HOLD', confidence: 0.57 };
  }
};

export function evaluateStrategies(ticks) {
  return Object.entries(STRATEGIES).map(([name, run]) => {
    const result = run(ticks);
    return {
      strategy: name,
      signal: result.signal,
      confidence: result.confidence
    };
  });
}

export function listStrategies() {
  return Object.keys(STRATEGIES);
}
