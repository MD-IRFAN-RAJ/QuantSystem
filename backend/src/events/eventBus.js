import { mockKafka } from './mockKafka.js';

export const TOPICS = {
  MARKET_TICK: 'market.tick',
  STRATEGY_SIGNAL: 'strategy.signal',
  RECOMMENDATION: 'recommendation.generated'
};

export const eventBus = {
  publish: (topic, payload) => mockKafka.publish(topic, payload),
  subscribe: (topic, handler) => mockKafka.subscribe(topic, handler)
};
