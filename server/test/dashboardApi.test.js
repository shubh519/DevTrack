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

test('dashboard statistics and recent records are scoped to the signed-in user', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Dashboard Owner',
    email: 'owner@example.com',
  };
  const cookie = `${COOKIE_NAME}=${jwt.sign({}, TEST_SECRET, {
    subject: user._id.toString(),
    expiresIn: '1m',
  })}`;
  const recentProjects = [{ _id: new mongoose.Types.ObjectId(), title: 'Current project' }];
  const recentTasks = [{ _id: new mongoose.Types.ObjectId(), title: 'Current task' }];
  t.mock.method(User, 'findById', () => ({ select: async () => user }));
  t.mock.method(Project, 'countDocuments', async (filter) => {
    assert.deepEqual(filter, { owner: user._id });
    return 3;
  });
  t.mock.method(Task, 'countDocuments', async (filter) => {
    assert.equal(filter.owner, user._id);
    if (filter.status === 'Completed') return 4;
    if (filter.status === 'Todo') return 2;
    if (filter.dueDate) return 1;
    return 8;
  });
  t.mock.method(Project, 'find', (filter) => {
    assert.deepEqual(filter, { owner: user._id });
    return { sort: () => ({ limit: async () => recentProjects }) };
  });
  t.mock.method(Task, 'find', (filter) => {
    assert.deepEqual(filter, { owner: user._id });
    return { sort: () => ({ limit: () => ({ populate: async () => recentTasks }) }) };
  });
  t.mock.method(Task, 'aggregate', async ([matchStage]) => {
    assert.deepEqual(matchStage, { $match: { owner: user._id } });
    return [
      { _id: 'Todo', count: 2 },
      { _id: 'In Progress', count: 2 },
      { _id: 'Completed', count: 4 },
    ];
  });

  const response = await request(app).get('/api/dashboard').set('Cookie', cookie);

  assert.equal(response.status, 200);
  assert.equal(response.body.projectCount, 3);
  assert.equal(response.body.taskCount, 8);
  assert.equal(response.body.completedTasks, 4);
  assert.equal(response.body.pendingTasks, 2);
  assert.equal(response.body.overdueTasks, 1);
  assert.deepEqual(response.body.taskStatusOverview, {
    Todo: 2,
    'In Progress': 2,
    Completed: 4,
  });
  assert.equal(response.body.recentProjects[0].title, 'Current project');
  assert.equal(response.body.recentTasks[0].title, 'Current task');
});
