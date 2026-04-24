import axios from 'axios';

const demoEmail = import.meta.env.VITE_DEMO_EMAIL;
const demoPassword = import.meta.env.VITE_DEMO_PASSWORD;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  timeout: 8000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('qs_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function login() {
  if (!demoEmail || !demoPassword) {
    throw new Error('Missing VITE_DEMO_EMAIL or VITE_DEMO_PASSWORD in frontend .env');
  }

  const response = await api.post('/auth/login', {
    email: demoEmail,
    password: demoPassword
  });
  return response.data.data;
}

export async function getMarket(limit = 60) {
  const response = await api.get(`/market?limit=${limit}`);
  return response.data.data;
}

export async function getStrategies() {
  const response = await api.get('/strategies');
  return response.data.data;
}

export async function runStrategies() {
  const response = await api.post('/strategies/run');
  return response.data.data;
}

export async function getRecommendation() {
  const response = await api.get('/recommendations/latest');
  return response.data.data;
}

export async function comparePlatforms() {
  const response = await api.get('/platforms/compare?amount=100000&expectedReturnPct=1.2');
  return response.data.data;
}

export async function runBacktesting(config = {}) {
  const payload = typeof config === 'string' ? { strategyName: config } : config;
  const response = await api.post('/backtesting/run', payload);
  return response.data.data;
}

export async function getPipelineTelemetry() {
  const response = await api.get('/pipeline/telemetry');
  return response.data.data;
}
