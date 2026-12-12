const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { test } = require('node:test');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const authController = require('../src/controllers/authController');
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

test('development session cookies use Lax and are not Secure', async (t) => {
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  t.after(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  const options = authController.cookieOptions();

  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, 'lax');
  assert.equal(options.secure, false);
});

test('production login and logout cookies use matching cross-site Secure options', async (t) => {
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  const foundUser = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Production User',
    email: 'production@example.com',
    comparePassword: async () => true,
  };
  t.mock.method(User, 'findOne', () => ({ select: async () => foundUser }));

  const loginResponse = await request(app)
    .post('/api/auth/login')
    .send({ email: foundUser.email, password: 'password123' });
  const logoutResponse = await request(app).post('/api/auth/logout');
  const loginCookie = loginResponse.headers['set-cookie'][0];
  const logoutCookie = logoutResponse.headers['set-cookie'][0];

  assert.equal(authController.cookieOptions().httpOnly, true);
  assert.equal(authController.cookieOptions().sameSite, 'none');
  assert.equal(authController.cookieOptions().secure, true);
  assert.equal(loginResponse.status, 200);
  assert.match(loginCookie, /HttpOnly/i);
  assert.match(loginCookie, /Secure/i);
  assert.match(loginCookie, /SameSite=None/i);
  assert.match(logoutCookie, /HttpOnly/i);
  assert.match(logoutCookie, /Secure/i);
  assert.match(logoutCookie, /SameSite=None/i);
  assert.match(logoutCookie, /Expires=Thu, 01 Jan 1970/i);
});
