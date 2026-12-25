import test from 'node:test';
import assert from 'node:assert/strict';
import Analytics from '../src/models/Analytics.js';
import { addTodo, updateTodo, deleteTodo } from '../src/controllers/analyticsController.js';

const invoke = (handler, body, id) => new Promise((resolve, reject) => {
  const req = { user: { _id: 'owner' }, body, params: { id } };
  handler(req, { status() { return this; }, json: resolve }, reject);
});

test('personal tasks start empty and writes use the authenticated account', async t => {
  const analytics = new Analytics();
  assert.equal(analytics.todos.length, 0);
  const calls = t.mock.method(Analytics, 'findOneAndUpdate', async () => analytics);
  await invoke(addTodo, { title: '  Review notes  ', userId: 'other' });
  await invoke(updateTodo, { isCompleted: true }, 'task');
  await invoke(updateTodo, { isCompleted: false }, 'task');
  await invoke(deleteTodo, undefined, 'task');
  const changes = calls.mock.calls.map(call => call.arguments.slice(0, 2));
  const filter = { userId: 'owner', 'todos._id': 'task' };
  assert.deepEqual(changes, [
    [{ userId: 'owner' }, { $push: { todos: { title: 'Review notes', isCompleted: false } } }],
    [filter, { $set: { 'todos.$.isCompleted': true } }],
    [filter, { $set: { 'todos.$.isCompleted': false } }],
    [filter, { $pull: { todos: { _id: 'task' } } }],
  ]);
});

test('invalid input and missing tasks are rejected', async t => {
  const calls = t.mock.method(Analytics, 'findOneAndUpdate', async () => null);
  for (const title of ['  ', 'a'.repeat(201), null]) {
    await assert.rejects(invoke(addTodo, { title }), { statusCode: 400 });
  }
  await assert.rejects(invoke(updateTodo, { isCompleted: 'false' }, 'task'), { statusCode: 400 });
  assert.equal(calls.mock.callCount(), 0);
  await assert.rejects(invoke(deleteTodo, undefined, 'missing'), { statusCode: 404 });
});
