import { EventEmitter } from 'events';

class MockKafka {
  constructor() {
    this.emitter = new EventEmitter();
  }

  publish(topic, payload) {
    this.emitter.emit(topic, {
      topic,
      payload,
      publishedAt: new Date().toISOString()
    });
  }

  subscribe(topic, listener) {
    this.emitter.on(topic, listener);
    return () => this.emitter.off(topic, listener);
  }
}

export const mockKafka = new MockKafka();
