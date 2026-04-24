# QuantSystem

## 1. Project Overview
QuantSystem is a production-style, real-time trading intelligence platform designed around distributed event processing and low-latency decisioning. It ingests market ticks, evaluates multiple strategies, computes risk-adjusted recommendations, and optimizes broker/platform execution paths in near real time.

This repository demonstrates architecture expected in serious fintech systems: modular services, asynchronous processing, caching, authentication, observability, and containerized deployment.

## 2. Architecture Explanation
QuantSystem follows a service-oriented architecture with event-driven internals:

- `Market Data Pipeline`: Generates/injects market ticks continuously.
- `Event Streaming Layer`: Kafka-like topic model (simulated event bus) decouples producers and consumers.
- `Strategy Engine`: Runs multiple independent algorithms per tick stream.
- `Recommendation Engine`: Merges signal consensus + dynamic risk scoring.
- `Cost Optimization Engine`: Computes brokerage/latency/reliability tradeoffs and selects best platform.
- `Backtesting Engine`: Replays historical prices and outputs Sharpe ratio, PnL, and trade logs.
- `API Layer`: Versioned REST APIs (`/api/v1`) with JWT auth, rate limiting, and centralized error handling.
- `Realtime Push Layer`: WebSocket server broadcasting ticks, strategy signals, and recommendation updates.
- `Data Layer`: PostgreSQL as source of truth, Redis for hot-path caching.

## 3. Tech Stack

### Frontend
- React + Vite
- Tailwind CSS
- Recharts
- Native WebSocket client

### Backend
- Node.js + Express.js
- Event-stream simulation (`services/kafka-simulation/mockKafka.js`)
- Redis caching (`ioredis`)
- WebSocket server (`ws`)
- Winston structured logging

### Data
- PostgreSQL (primary relational DB)
- Redis (cache and latest snapshot storage)

### DevOps
- Dockerfiles for frontend and backend
- Docker Compose stack (app + frontend + postgres + redis)

## 4. Features
- Real-time market data ingestion and asynchronous event propagation
- Multi-strategy evaluation (`momentum`, `meanReversion`, `volatilityBreakout`)
- Risk-scored recommendation output (`BUY` / `SELL` / `HOLD` + confidence)
- Platform comparison module (Groww, INDmoney, Zerodha simulation)
- Cost optimization engine selecting best execution venue
- Backtesting engine with Sharpe ratio, PnL, and trade logs
- JWT-protected APIs with versioning and rate limiting
- Realtime dashboard with live charting and signal panels

## 5. System Design (Text Diagram)
```text
                 +-----------------------+
                 |   Market Data Source  |
                 +-----------+-----------+
                             |
                             v
                +--------------------------+
                |  Event Bus (Kafka style) |
                +------+-----------+-------+
                       |           |
                       v           v
          +----------------+   +---------------------+
          | Strategy Engine|   | Platform Comparison |
          +--------+-------+   +----------+----------+
                   |                      |
                   v                      v
          +----------------+    +----------------------+
          | Recommendation |    | Cost Optimization    |
          | Engine (Risk)  |    | Engine               |
          +--------+-------+    +----------+-----------+
                   |                       |
                   +-----------+-----------+
                               v
                    +-----------------------+
                    | REST API + WebSocket  |
                    +-----------+-----------+
                                |
          +---------------------+----------------------+
          |                                            |
          v                                            v
+------------------------+                 +-------------------------+
| React Fintech Dashboard|                 | PostgreSQL + Redis Cache|
+------------------------+                 +-------------------------+
```

## 6. Setup Instructions

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- Redis 7+

### Step-by-step
1. Clone/open this repository and move into the root folder.
2. Start PostgreSQL and Redis locally.
3. Create backend env:
   - Copy `backend/.env.example` to `backend/.env` and adjust values.
4. Initialize database:
   - Run `database/schema.sql`
   - Run `database/seed.sql`
5. Install backend dependencies:
   - `cd backend`
   - `npm install`
6. Start backend:
   - `npm run dev`
7. Install frontend dependencies:
   - `cd ../frontend`
   - `npm install`
8. Create frontend env:
   - Copy `frontend/.env.example` to `frontend/.env`
9. Start frontend:
   - `npm run dev`
10. Open `http://localhost:5173`

## 7. Docker Setup
From `docker` folder:

```bash
cd docker
docker compose up --build
```

Services:
- Backend API + WebSocket: `http://localhost:8080`
- Frontend: `http://localhost:5173`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## 8. API Documentation (Sample Endpoints)
Base URL: `/api/v1`

### Auth
- `POST /auth/register`
- `POST /auth/login`

### Market + Strategy
- `GET /market?limit=60`
- `GET /strategies`
- `POST /strategies/run`

### Intelligence
- `GET /recommendations/latest`
- `GET /platforms/compare?amount=100000&expectedReturnPct=1.2`
- `POST /backtesting/run`

### Health
- `GET /health`

> Most endpoints require `Authorization: Bearer <token>` from login.

## 9. Screenshots (Placeholders)
- `docs/screenshots/dashboard.png`
- `docs/screenshots/strategies.png`
- `docs/screenshots/backtesting.png`
- `docs/screenshots/platform-comparison.png`

## 10. Key Achievements
- Event-driven architecture with decoupled streaming and compute modules
- Realtime updates over WebSocket with push-based UI refresh
- Risk-aware recommendation engine combining strategy confidence + market stress metrics
- Execution optimizer balancing brokerage, latency, and reliability
- Scalable service layering (controllers/services/middlewares/routes)
- Production-oriented security and performance primitives (JWT, rate limit, Redis)

## 11. Future Improvements
- Replace mock stream bus with real Kafka + consumer groups
- Add order management and broker integration adapters
- Add RBAC and refresh-token rotation
- Add Prometheus/OpenTelemetry tracing and SLO dashboards
- Add Monte Carlo and walk-forward backtesting
- Add CI/CD with integration tests and performance benchmarks

---

## Repository Structure
```text
quant-system/
  backend/
  frontend/
  services/
    kafka-simulation/
  database/
    schema.sql
    seed.sql
  docker/
    docker-compose.yml
```
