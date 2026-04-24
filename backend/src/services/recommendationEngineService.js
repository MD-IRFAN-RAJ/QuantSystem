import { query } from '../config/db.js';

function computeRiskScore({ volatility, drawdown }) {
  const risk = Math.min(1, Math.max(0, 0.6 * volatility + 0.4 * drawdown));
  return Number(risk.toFixed(3));
}

export function buildRecommendation(strategyResults, marketStats) {
  const weights = { BUY: 1, HOLD: 0, SELL: -1 };
  const weightedSignal = strategyResults.reduce((acc, item) => {
    return acc + weights[item.signal] * item.confidence;
  }, 0);

  const riskScore = computeRiskScore(marketStats);
  const adjusted = weightedSignal * (1 - riskScore);

  let action = 'HOLD';
  if (adjusted > 0.5) action = 'BUY';
  if (adjusted < -0.5) action = 'SELL';

  const confidence = Math.min(0.95, Math.max(0.5, Math.abs(adjusted) / 2 + 0.5));

  return {
    action,
    confidence: Number(confidence.toFixed(3)),
    riskScore
  };
}

export async function persistRecommendation({ userId, action, confidence, riskScore, reason }) {
  const result = await query(
    'INSERT INTO recommendations (user_id, action, confidence_score, risk_score, reason) VALUES ($1, $2, $3, $4, $5) RETURNING id, user_id, action, confidence_score, risk_score, reason, created_at',
    [userId || null, action, confidence, riskScore, reason]
  );

  return result.rows[0];
}
