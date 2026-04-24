INSERT INTO users (email, password_hash, full_name)
VALUES ('demo@quantsystem.ai', '$2a$10$UGtw7K5EvErPADWGrLuXY.WUbHKiRFvf9ildk7WsItgTOCrORMcpa', 'Demo Trader')
ON CONFLICT (email) DO NOTHING;

WITH demo_user AS (
  SELECT id FROM users WHERE email = 'demo@quantsystem.ai' LIMIT 1
)
INSERT INTO strategies (user_id, name, type, parameters)
SELECT id, 'Momentum Alpha', 'momentum', '{"window": 5, "threshold": 0.004}'::jsonb FROM demo_user
UNION ALL
SELECT id, 'Mean Reversion Beta', 'meanReversion', '{"window": 10, "band": 0.005}'::jsonb FROM demo_user;

INSERT INTO platform_metrics (platform_name, brokerage_pct, latency_ms, reliability_score)
VALUES
  ('Groww', 0.1200, 46, 0.962),
  ('INDmoney', 0.0900, 54, 0.948),
  ('Zerodha', 0.0800, 39, 0.971);
