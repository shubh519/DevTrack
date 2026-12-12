const assert = require('node:assert/strict');
const { test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');

test('health endpoint reports API status', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('unknown endpoints return a JSON 404', async () => {
  const response = await request(app).get('/api/not-a-route');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { message: 'Route not found' });
});

test('malformed JSON receives a client error response', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('{"email":');

  assert.equal(response.status, 400);
  assert.ok(response.body.message);
});

test('credentialed CORS accepts only the configured client origin', async (t) => {
  const previousClientUrl = process.env.CLIENT_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  process.env.CLIENT_URL = 'https://devtrack.vercel.app';
  t.after(() => {
    if (previousClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousClientUrl;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });

  const allowed = await request(app)
    .get('/api/health')
    .set('Origin', 'https://devtrack.vercel.app');
  const rejected = await request(app)
    .get('/api/health')
    .set('Origin', 'https://other.example');

  assert.equal(allowed.headers['access-control-allow-origin'], 'https://devtrack.vercel.app');
  assert.equal(allowed.headers['access-control-allow-credentials'], 'true');
  assert.equal(rejected.headers['access-control-allow-origin'], undefined);
});
