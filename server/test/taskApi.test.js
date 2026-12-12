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
    name: 'Task Owner',
    email: 'owner@example.com',
  };
  const token = jwt.sign({}, TEST_SECRET, { subject: user._id.toString(), expiresIn: '1m' });
  t.mock.method(User, 'findById', () => ({ select: async () => user }));
  return { cookie: `${COOKIE_NAME}=${token}`, user };
}

test('task filters are combined with ownership and requested sorting', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const projectId = new mongoose.Types.ObjectId();
  const tasks = [{ title: 'Review API' }];
  t.mock.method(Task, 'find', (filter) => {
    assert.deepEqual(filter, {
      owner: user._id,
      project: projectId.toString(),
      priority: 'High',
      status: 'Todo',
      title: { $regex: 'API', $options: 'i' },
    });
    return {
      sort: (sort) => {
        assert.deepEqual(sort, { dueDate: 1 });
        return { populate: async () => tasks };
      },
    };
  });

  const response = await request(app)
    .get('/api/tasks')
    .query({
      projectId: projectId.toString(),
      priority: 'High',
      status: 'Todo',
      search: 'API',
      sortBy: 'dueDate',
      sortOrder: 'asc',
    })
    .set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.tasks, tasks);
});

test('invalid task filters are rejected', async (t) => {
  const { cookie } = authenticateAs(t);

  const response = await request(app)
    .get('/api/tasks')
    .query({ priority: 'urgent' })
    .set('Cookie', cookie);

  assert.equal(response.status, 400);
  assert.equal(response.body.message, 'Validation failed');
});

test('task creation requires a project owned by the current user', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const project = { _id: new mongoose.Types.ObjectId() };
  t.mock.method(Project, 'findOne', async (filter) => {
    assert.deepEqual(filter, {
      _id: project._id.toString(),
      owner: user._id,
    });
    return project;
  });
  t.mock.method(Task, 'create', async (data) => {
    assert.equal(data.owner, user._id);
    assert.equal(data.project, project._id);
    return { ...data, _id: new mongoose.Types.ObjectId() };
  });

  const response = await request(app)
    .post('/api/tasks')
    .set('Cookie', cookie)
    .send({ projectId: project._id.toString(), title: 'Build API' });

  assert.equal(response.status, 201);
  assert.equal(response.body.task.owner.toString(), user._id.toString());
});

test('task updates cannot modify tasks from another account', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const taskId = new mongoose.Types.ObjectId();
  t.mock.method(Task, 'findOneAndUpdate', (filter) => {
    assert.deepEqual(filter, { _id: taskId.toString(), owner: user._id });
    return { populate: async () => null };
  });

  const response = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .set('Cookie', cookie)
    .send({ status: 'Completed' });

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { message: 'Task not found' });
});

test('task status can be updated by its owner', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const taskId = new mongoose.Types.ObjectId();
  const task = { _id: taskId, owner: user._id, status: 'Completed' };
  t.mock.method(Task, 'findOneAndUpdate', (filter, update, options) => {
    assert.deepEqual(filter, { _id: taskId.toString(), owner: user._id });
    assert.deepEqual(update, { $set: { status: 'Completed' } });
    assert.equal(options.runValidators, true);
    return { populate: async () => task };
  });

  const response = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .set('Cookie', cookie)
    .send({ status: 'Completed' });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.status, 'Completed');
});

test('task update rejects an empty body', async (t) => {
  const { cookie } = authenticateAs(t);

  const response = await request(app)
    .patch(`/api/tasks/${new mongoose.Types.ObjectId()}`)
    .set('Cookie', cookie)
    .send({});

  assert.equal(response.status, 400);
});

test('task details are limited to the authenticated owner', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const taskId = new mongoose.Types.ObjectId();
  const task = { _id: taskId, title: 'Owned task' };
  t.mock.method(Task, 'findOne', (filter) => {
    assert.deepEqual(filter, { _id: taskId.toString(), owner: user._id });
    return { populate: async () => task };
  });

  const response = await request(app)
    .get(`/api/tasks/${taskId}`)
    .set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.equal(response.body.task.title, task.title);
});

test('task deletion is restricted to the authenticated owner', async (t) => {
  const { cookie, user } = authenticateAs(t);
  const taskId = new mongoose.Types.ObjectId();
  t.mock.method(Task, 'findOneAndDelete', async (filter) => {
    assert.deepEqual(filter, { _id: taskId.toString(), owner: user._id });
    return { _id: taskId };
  });

  const response = await request(app)
    .delete(`/api/tasks/${taskId}`)
    .set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { message: 'Task deleted' });
});
