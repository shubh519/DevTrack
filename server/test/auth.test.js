const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { test } = require('node:test');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { COOKIE_NAME } = require('../src/middleware/requireAuth');

const TEST_SECRET = 'test-secret-that-is-long-enough-for-auth-tests';
process.env.JWT_SECRET = TEST_SECRET;

test('registration validates input before touching persistence', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'bad-email', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, 'Validation failed');
  assert.ok(response.body.errors.length >= 3);
});

test('registration creates a user response without returning its password', async (t) => {
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User.prototype, 'save', async function saveUser() { return this; });

  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Dev User', email: 'DEV@example.com', password: 'password123' });

  assert.equal(response.status, 201);
  assert.deepEqual(response.body.user, {
    id: response.body.user.id,
    name: 'Dev User',
    email: 'dev@example.com',
  });
  assert.equal(Object.hasOwn(response.body.user, 'password'), false);
  assert.match(response.headers['set-cookie'][0], new RegExp(`^${COOKIE_NAME}=`));
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i);
});

test('login rejects invalid credentials without issuing a token', async (t) => {
  const foundUser = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Dev User',
    email: 'dev@example.com',
    comparePassword: async () => false,
  };
  t.mock.method(User, 'findOne', () => ({ select: async () => foundUser }));

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'dev@example.com', password: 'wrong-password' });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: 'Email or password is incorrect' });
  assert.equal(response.headers['set-cookie'], undefined);
});

test('login accepts valid credentials and issues an HttpOnly session cookie', async (t) => {
  const foundUser = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Dev User',
    email: 'dev@example.com',
    comparePassword: async (password) => password === 'password123',
  };
  t.mock.method(User, 'findOne', () => ({ select: async () => foundUser }));

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'dev@example.com', password: 'password123' });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.user, {
    id: foundUser._id.toString(),
    name: foundUser.name,
    email: foundUser.email,
  });
  assert.match(response.headers['set-cookie'][0], new RegExp(`^${COOKIE_NAME}=`));
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i);
});

test('protected profile requires a valid session and returns the account profile', async (t) => {
  const unauthorized = await request(app).get('/api/auth/me');
  assert.equal(unauthorized.status, 401);

  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Dev User',
    email: 'dev@example.com',
  };
  t.mock.method(User, 'findById', () => ({ select: async () => user }));
  const token = jwt.sign({}, TEST_SECRET, { subject: user._id.toString(), expiresIn: '1m' });

  const response = await request(app)
    .get('/api/auth/me')
    .set('Cookie', `${COOKIE_NAME}=${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.user, {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  });
});

test('expired JWTs are rejected by protected routes', async () => {
  const expiredToken = jwt.sign({}, TEST_SECRET, {
    subject: new mongoose.Types.ObjectId().toString(),
    expiresIn: '-1m',
  });

  const response = await request(app)
    .get('/api/auth/me')
    .set('Cookie', `${COOKIE_NAME}=${expiredToken}`);

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: 'Authentication required' });
});

test('logout clears the authentication cookie', async () => {
  const response = await request(app).post('/api/auth/logout');

  assert.equal(response.status, 200);
  assert.match(response.headers['set-cookie'][0], /Expires=Thu, 01 Jan 1970/i);
});
