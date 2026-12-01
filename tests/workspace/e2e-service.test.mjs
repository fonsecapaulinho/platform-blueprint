import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from '../helpers/load-ts.mjs';

const { e2eService } = loadTs('src/shared/data/e2e-service.ts');
const { ServiceError } = loadTs('src/shared/data/mock-transport.ts');

test('the E2E adapter only permits its development loopback endpoint', () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    assert.throws(() => e2eService('test', { get() {} }, 'http://127.0.0.1:3103'), /loopback/);
    process.env.NODE_ENV = 'development';
    for (const endpoint of ['http://example.com:3103', 'http://127.0.0.1:3104', 'http://user:pass@127.0.0.1:3103']) {
      assert.throws(() => e2eService('test', { get() {} }, endpoint), /loopback/);
    }
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test('the E2E adapter forwards results and service errors', async () => {
  const previousEnv = process.env.NODE_ENV;
  const previousFetch = globalThis.fetch;
  try {
    process.env.NODE_ENV = 'development';
    let response = { ok: true, value: { id: 'one' } };
    globalThis.fetch = async (url, options) => {
      assert.equal(url.href, 'http://127.0.0.1:3103/');
      assert.deepEqual(JSON.parse(options.body), { service: 'test', method: 'get', args: ['one'] });
      return { status: 200, json: async () => response };
    };
    const service = e2eService('test', { get() {} }, 'http://127.0.0.1:3103');
    assert.deepEqual(await service.get('one'), { id: 'one' });
    response = { ok: false, code: 'conflict', message: 'Already submitted.' };
    await assert.rejects(service.get('one'), error => error instanceof ServiceError && error.code === 'conflict');
    response = { ok: false, code: 'invalid', message: 'Unexpected.' };
    await assert.rejects(service.get('one'), /E2E service failed/);
    assert.throws(() => service.unknown, /Unknown E2E service method/);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
  }
});
