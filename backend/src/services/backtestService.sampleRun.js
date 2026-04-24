import assert from 'node:assert/strict';
import { runSampleBacktest } from './backtestService.js';

async function main() {
  const report = await runSampleBacktest();

  assert.ok(Number.isFinite(report.profitLoss), 'profitLoss must be finite');
  assert.ok(Number.isFinite(report.sharpeRatio), 'sharpeRatio must be finite');
  assert.ok(Number.isFinite(report.maxDrawdown), 'maxDrawdown must be finite');
  assert.ok(Array.isArray(report.equityCurve) && report.equityCurve.length > 0, 'equityCurve must not be empty');
  assert.ok(Array.isArray(report.trades), 'trades must be an array');

  console.log('[backtestService sample] PASS');
  console.log(JSON.stringify({
    profitLoss: report.profitLoss,
    totalTrades: report.totalTrades,
    winRate: report.winRate,
    sharpeRatio: report.sharpeRatio,
    maxDrawdown: report.maxDrawdown,
    finalEquity: report.finalEquity
  }, null, 2));
}

main().catch((error) => {
  console.error('[backtestService sample] FAIL');
  console.error(error);
  process.exit(1);
});
