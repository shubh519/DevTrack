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
