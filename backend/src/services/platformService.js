const PLATFORM_BASELINES = [
  { name: 'Groww', brokeragePct: 0.12, latencyMs: 46, reliability: 0.962 },
  { name: 'INDmoney', brokeragePct: 0.09, latencyMs: 54, reliability: 0.948 },
  { name: 'Zerodha', brokeragePct: 0.08, latencyMs: 39, reliability: 0.971 }
];

export function simulatePlatformMetrics() {
  return PLATFORM_BASELINES.map((p) => {
    const jitter = 1 + (Math.random() - 0.5) * 0.1;
    return {
      platform: p.name,
      brokeragePct: Number((p.brokeragePct * jitter).toFixed(3)),
      latencyMs: Math.max(20, Math.round(p.latencyMs * jitter)),
      reliabilityScore: Number(Math.min(0.999, p.reliability * (2 - jitter)).toFixed(3))
    };
  });
}

export function computeBestExecution({ amount, expectedReturnPct }, metrics) {
  const scored = metrics.map((m) => {
    const brokerage = amount * (m.brokeragePct / 100);
    const gross = amount * (expectedReturnPct / 100);
    const latencyPenalty = (m.latencyMs / 1000) * 0.2 * amount * 0.001;
    const reliabilityPenalty = (1 - m.reliabilityScore) * amount * 0.002;
    const netExpectedReturn = gross - brokerage - latencyPenalty - reliabilityPenalty;

    return {
      ...m,
      brokerage: Number(brokerage.toFixed(2)),
      netExpectedReturn: Number(netExpectedReturn.toFixed(2)),
      score: Number((netExpectedReturn * m.reliabilityScore).toFixed(2))
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    bestPlatform: scored[0],
    rankings: scored
  };
}
