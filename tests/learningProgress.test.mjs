import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiFetch } from '../client/src/config/api.js';
import {
  getLearnerSolvedSlugs,
  hasTracedLesson,
  mergeSubmissionHistory,
  saveLessonProgress,
  saveOnlineSolve,
  syncAccountProgress,
} from '../client/src/utils/learningProgress.js';

function setUpStorage(context) {
  const values = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return storage;
}

test('a rejected session clears only its own account and preserves editor drafts', async (context) => {
  const storage = setUpStorage(context);
  const draft = 'draft:binary-search:JavaScript';
  storage.setItem(draft, 'function search() {}');
  storage.setItem('token', 'expired');
  storage.setItem('user', '{}');
  context.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 401 }));
  await assert.rejects(apiFetch('/auth/session'), { status: 401 });
  assert.equal(storage.getItem('token'), null);
  assert.equal(storage.getItem('user'), null);
  assert.equal(storage.getItem(draft), 'function search() {}');

  storage.setItem('token', 'expired');
  const slowRequest = apiFetch('/auth/session');
  storage.setItem('token', 'new-session');
  await assert.rejects(slowRequest, { status: 401 });
  assert.equal(storage.getItem('token'), 'new-session');
});

test('an interrupted checkpoint upload keeps downloaded progress and retries only the pending checkpoint', async (context) => {
  const storage = setUpStorage(context);
  storage.setItem('token', 'signed-in-token');
  storage.setItem('user', JSON.stringify({ id: 'learner-one' }));
  saveLessonProgress('binary-search', { traced: true });
  saveLessonProgress('queue', { traced: true });
  const remote = { accepted: { 'two-sum': '2026-12-09T15:00:00.000Z' } };
  const writes = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer signed-in-token');
    if (url === '/api/progress/me') return Response.json(remote);
    const lesson = url.split('/').at(-1);
    writes.push(lesson);
    if (lesson === 'binary-search' && writes.filter((item) => item === lesson).length === 1) {
      return Response.json({ message: 'Temporarily unavailable' }, { status: 503 });
    }
    return Response.json({});
  });

  await syncAccountProgress();
  assert.deepEqual(writes, ['binary-search', 'queue']);
  assert.deepEqual(getLearnerSolvedSlugs(), ['two-sum']);
  let cached = JSON.parse(storage.getItem('account-progress:learner-one'));
  assert.equal(cached.queueLessonTraced, true);
  assert.equal(cached.binarySearchLessonTraced, false);
  assert.equal(hasTracedLesson('binary-search'), true);

  await syncAccountProgress();
  assert.deepEqual(writes, ['binary-search', 'queue', 'binary-search']);
  cached = JSON.parse(storage.getItem('account-progress:learner-one'));
  assert.equal(cached.binarySearchLessonTraced, true);
});

test('a late response cannot apply progress to a different signed-in account', async (context) => {
  const storage = setUpStorage(context);
  storage.setItem('token', 'original-token');
  storage.setItem('user', JSON.stringify({ id: 'original' }));
  let finishFetch;
  context.mock.method(globalThis, 'fetch', () => new Promise((resolve) => { finishFetch = resolve; }));
  const sync = syncAccountProgress();
  storage.setItem('token', 'new-token');
  storage.setItem('user', JSON.stringify({ id: 'new' }));
  finishFetch(Response.json({ accepted: { 'two-sum': '2026-12-09T15:00:00.000Z' } }));
  await sync;
  assert.deepEqual(getLearnerSolvedSlugs(), []);
  assert.equal(storage.getItem('account-progress:original'), null);
  assert.equal(storage.getItem('account-progress:new'), null);
});

test('a slow history refresh preserves new attempts and an older verdict preserves the latest solve', (context) => {
  const old = { _id: 'old', createdAt: '2026-12-09T15:00:00.000Z' };
  const latest = { id: 'new', createdAt: '2026-12-10T15:00:00.000Z' };
  assert.deepEqual(mergeSubmissionHistory([latest], [old, { ...latest, _id: 'new' }]), [latest, old]);

  const storage = setUpStorage(context);
  storage.setItem('token', 'signed-in-token');
  storage.setItem('user', JSON.stringify({ id: 'learner-one' }));
  saveOnlineSolve('binary-search', latest.createdAt);
  saveOnlineSolve('binary-search', old.createdAt);
  const cached = JSON.parse(storage.getItem('account-progress:learner-one'));
  assert.equal(cached.accepted['binary-search'], latest.createdAt);
  assert.deepEqual(cached.activityDays, ['2026-12-10', '2026-12-09']);
});
