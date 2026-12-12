const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { test } = require('node:test');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');
const User = require('../src/models/User');
const { COOKIE_NAME } = require('../src/middleware/requireAuth');

const TEST_SECRET = 'test-secret-that-is-long-enough-for-auth-tests';
process.env.JWT_SECRET = TEST_SECRET;

function authenticateAs(t) {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Project Owner',
    email: 'owner@example.com',
  };
  const token = jwt.sign({}, TEST_SECRET, { subject: user._id.toString(), expiresIn: '1m' });
  t.mock.method(User, 'findById', () => ({ select: async () => user }));
  return { cookie: `${COOKIE_NAME}=${token}`, user };
}

test('project list is limited to the authenticated owner', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const projects = [{ _id: new mongoose.Types.ObjectId(), title: 'My project' }];
  t.mock.method(Project, 'find', (filter) => {
    assert.deepEqual(filter, { owner: user._id });
    return { sort: async () => projects };
  });

  const response = await request(app).get('/api/projects').set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.equal(response.body.projects[0]._id, projects[0]._id.toString());
  assert.equal(response.body.projects[0].title, projects[0].title);
});

test('project creation assigns ownership from the session and rejects owner overrides', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const created = { _id: new mongoose.Types.ObjectId(), title: 'DevTrack' };
  t.mock.method(Project, 'create', async (data) => {
    assert.equal(data.owner, user._id);
    assert.equal(data.title, 'DevTrack');
    return created;
  });

  const valid = await request(app)
    .post('/api/projects')
    .set('Cookie', cookie)
    .send({ title: 'DevTrack' });
  const override = await request(app)
    .post('/api/projects')
    .set('Cookie', cookie)
    .send({ title: 'Other', owner: new mongoose.Types.ObjectId().toString() });

  assert.equal(valid.status, 201);
  assert.equal(valid.body.project._id, created._id.toString());
  assert.equal(valid.body.project.title, created.title);
  assert.equal(override.status, 400);
});

test('invalid project identifiers are rejected before database access', async (t) => {
  const { cookie } = authenticateAs(t);

  const response = await request(app).get('/api/projects/not-an-id').set('Cookie', cookie);

  assert.equal(response.status, 400);
  assert.equal(response.body.message, 'Validation failed');
});

test('project reads do not disclose records owned by another user', async (t) => {
  const { cookie } = authenticateAs(t);
  t.mock.method(Project, 'findOne', async () => null);

  const response = await request(app)
    .get(`/api/projects/${new mongoose.Types.ObjectId()}`)
    .set('Cookie', cookie);

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { message: 'Project not found' });
});

test('project details return the requested project for its owner', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const projectId = new mongoose.Types.ObjectId();
  const project = { _id: projectId, title: 'Owned project' };
  t.mock.method(Project, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: projectId.toString(), owner: user._id });
    return project;
  });

  const response = await request(app)
    .get(`/api/projects/${projectId}`)
    .set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.equal(response.body.project.title, project.title);
});

test('project update changes only the authenticated user project', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const projectId = new mongoose.Types.ObjectId();
  const project = { _id: projectId, title: 'Updated title' };
  t.mock.method(Project, 'findOneAndUpdate', async (filter, update, options) => {
    assert.deepEqual(filter, { _id: projectId.toString(), owner: user._id });
    assert.deepEqual(update, { $set: { title: 'Updated title' } });
    assert.equal(options.runValidators, true);
    return project;
  });

  const response = await request(app)
    .patch(`/api/projects/${projectId}`)
    .set('Cookie', cookie)
    .send({ title: 'Updated title' });

  assert.equal(response.status, 200);
  assert.equal(response.body.project.title, 'Updated title');
});

test('project deletion also removes its owned tasks', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const project = { _id: new mongoose.Types.ObjectId() };
  t.mock.method(Project, 'findOneAndDelete', async (filter) => {
    assert.deepEqual(filter, { _id: project._id.toString(), owner: user._id });
    return project;
  });
  t.mock.method(Task, 'deleteMany', async (filter) => {
    assert.deepEqual(filter, { project: project._id, owner: user._id });
    return { deletedCount: 2 };
  });

  const response = await request(app)
    .delete(`/api/projects/${project._id}`)
    .set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { message: 'Project and its tasks deleted' });
});
