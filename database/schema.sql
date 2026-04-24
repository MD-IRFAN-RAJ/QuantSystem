CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS market_data (
  id UUID PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  price NUMERIC(16, 4) NOT NULL,
  volume NUMERIC(16, 6) NOT NULL,
  recorded_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendations (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(10) NOT NULL CHECK (action IN ('BUY', 'SELL', 'HOLD')),
  confidence_score NUMERIC(5, 3) NOT NULL,
  risk_score NUMERIC(5, 3) NOT NULL,
  reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  strategy_id UUID REFERENCES strategies(id) ON DELETE SET NULL,
  recommendation_id BIGINT REFERENCES recommendations(id) ON DELETE SET NULL,
  symbol VARCHAR(20) NOT NULL,
  side VARCHAR(10) NOT NULL CHECK (side IN ('BUY', 'SELL')),
  quantity NUMERIC(16, 6) NOT NULL,
  price NUMERIC(16, 4) NOT NULL,
  platform VARCHAR(50) NOT NULL,
  executed_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_metrics (
  id BIGSERIAL PRIMARY KEY,
  platform_name VARCHAR(50) NOT NULL,
  brokerage_pct NUMERIC(8, 4) NOT NULL,
  latency_ms INT NOT NULL,
  reliability_score NUMERIC(5, 3) NOT NULL,
  snapshot_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_market_data_symbol_recorded_at ON market_data(symbol, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_recommendations_created_at ON recommendations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_user_executed_at ON trades(user_id, executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_platform_metrics_snapshot ON platform_metrics(platform_name, snapshot_at DESC);
CREATE INDEX IF NOT EXISTS idx_strategies_user_active ON strategies(user_id, is_active);
