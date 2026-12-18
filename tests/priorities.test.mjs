import { currentStudy, updateStudy, completeStudyTask, studyResponse } from '../client/src/studio/study.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { appliedPractice, evaluateApplied } from '../shared/practice/applied.mjs';
import { allTracks, problemBank } from '../client/src/data/problemBank.js';
import { learningPlan } from '../client/src/studio/plan.js';
import { readCase } from '../client/src/studio/challenges.js';
import { problems } from '../server/src/utils/seed.js';
import { evaluateSubmission } from '../server/src/utils/judge.js';
import { coachReply } from '../server/src/controllers/practiceCoach.js';
import { reserve, metrics } from '../server/src/utils/operations.js';

test('every catalog item is on the roadmap and private grading rejects sample-only answers', async (t) => {
  assert.equal(problemBank.length, 508);
  assert.deepEqual(new Set(allTracks.flatMap((x) => x.problemSlugs)), new Set(problemBank.map((p) => p.slug)));
  process.env.PISTON_EXECUTE_URL = 'http://piston.example/execute';
  process.env.PISTON_JAVASCRIPT_VERSION = '*';
  process.env.RUNNER_DAILY_LIMIT = '5000';
  let current, unknown;
  t.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const { inputs } = JSON.parse(JSON.parse(body).stdin);
    const samples = current.testCases.slice(0, current.sampleCount);
    const outputs = inputs.map((args) => {
      const test = samples.find((row) => JSON.stringify(Object.values(row.input)) === JSON.stringify(args));
      if (!test) unknown.add(JSON.stringify(args));
      return { actual: test?.expected ?? '__missed__' };
    });
    return Response.json({ run: { code: 0, stdout: JSON.stringify({ outputs }) } });
  });
  for (const p of problems) {
    current = problemBank.find((x) => x.slug === p.slug);
    unknown = new Set();
    const result = await evaluateSubmission({
      language: 'JavaScript',
      problem: p,
      code: 'function sampleOnly() {}',
      submit: true,
    });
    assert.equal(result.status, 'Wrong Answer', p.slug);
    assert.deepEqual(result.results, []);
    assert.ok(unknown.size >= 2, p.slug);
  }
});
test('applied exercises have distinct output profiles and enforce their bounds', () => {
  let seed = 79;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const inputs = Array.from({ length: 70 }, (_, i) =>
    Array.from({ length: (i % 9) + 1 }, () => Math.floor(random() * (i % 2 ? 6 : 32))),
  );
  inputs.push(
    [8, 7, 6, 5, 4],
    [8, 7, 6, 5, 4, 31],
    [8, 7, 6, 5, 4, 8, 7, 6, 5, 4],
    [8, 7, 6, 5, 4, 2, 8, 7, 6, 5, 4, 2],
  );
  const seen = new Map();
  for (const p of appliedPractice) {
    const values = inputs.map((a) => evaluateApplied(p.slug, a));
    assert.ok(
      values.every((v) => Number.isSafeInteger(v) && v >= 0 && v < 2 ** 31),
      p.slug,
    );
    const key = values.join(',');
    assert.ok(!seen.has(key), p.slug + ' duplicates ' + seen.get(key));
    seen.set(key, p.slug);
    for (const nums of [[], [-1], [32], Array(13).fill(1)])
      assert.ok(readCase(p.slug, JSON.stringify({ nums })).error);
  }
  assert.equal(evaluateApplied('join-ropes', [1, 2, 3, 4]), 19);
  assert.equal(evaluateApplied('cycle-size', [1, 1, 2]), 2);
  assert.equal(evaluateApplied('running-median', [4, 1, 9]), 9);
  assert.equal(evaluateApplied('bundles-join-ropes', [15, 20, 30]), 9);
  assert.equal(evaluateApplied('segments-xor-fold', [2, 2, 1]), 8);
  assert.equal(evaluateApplied('subset-balance', [8, 7, 6, 5, 4]), 0);
});
test('personal plan prioritizes delayed mastery, due reviews and related practice', () => {
  const rows = problemBank.map(({ slug }) => ({ slug, record: {}, flags: [] }));
  Object.assign(rows.find((x) => x.slug === 'cycle-size').record, { errors: 3, due: 123 });
  rows.find((x) => x.slug === 'binary-search').ready = true;
  const { queue, weak } = learningPlan(rows, [], 124);
  assert.equal(queue[0].label, 'Check mastery');
  assert.equal(queue[1].slug, 'cycle-size');
  assert.equal(weak[0], 'Advanced Graphs');
  assert.equal(problemBank.find((p) => p.slug === queue[2].slug).track, weak[0]);
});
test('mock interview requests use the selected problem and reject malformed feedback', async () => {
  const problem = problems.find((p) => p.slug === 'xor-fold');
  for (const language of problem.languages) {
    const question = {
      mode: 'interview',
      language,
      code: problem.starterCode[language],
      prompt: 'Why does this work?',
      explanation: 'Equal values cancel each other in the XOR.',
    };
    const valid = await coachReply(problem, question, async ({ messages }) => {
      const body = JSON.parse(messages[1].content);
      assert.equal(body.language, language);
      assert.equal(body.prompt, question.prompt);
      assert.equal(body.title, problem.title);
      return JSON.stringify({
        strength: 'Correct identity',
        gap: 'Check odd counts.',
        question: 'What if the value occurs three times?',
      });
    });
    assert.equal(valid.status, 200, language);
    assert.equal((await coachReply(problem, question, async () => '{}')).status, 503);
  }
});
test('provider budgets can be disabled without disclosing inputs in telemetry', () => {
  process.env.AI_DAILY_LIMIT = '0';
  assert.equal(reserve('ai'), false);
  assert.equal(metrics().used.ai, 0);
  assert.ok(!JSON.stringify(metrics()).includes('function sampleOnly'));
});

test('study records only opted-in actions and isolates accounts and stop requests', (t) => {
  const storage = new Map();
  const session = new Map();
  globalThis.window = new EventTarget();
  globalThis.localStorage = { getItem: k => storage.get(k) };
  globalThis.sessionStorage = {
    getItem: k => session.get(k),
    setItem: (k,v) => session.set(k,v),
    removeItem: k => session.delete(k),
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.sessionStorage;
    delete globalThis.localStorage;
  });
  assert.equal(updateStudy({ start: 0, completed: [] }), false);
  storage.set('user', JSON.stringify({id:'test-one'}));
  storage.set('token','session');
  completeStudyTask('run');
  assert.equal(session.size,0);
  assert.ok(updateStudy({start:1000,completed:[]}));
  for(const task of ['review','run','replay','run','ignored']) completeStudyTask(task);
  assert.deepEqual(studyResponse(currentStudy(),'4','none',2000),{
    consent:true,completed:['run','replay','review'],seconds:1,rating:4,friction:'none',
  });
  storage.set('user', JSON.stringify({id:'test-two'}));
  assert.equal(currentStudy(),null);
  storage.set('user', JSON.stringify({id:'test-one'}));
  updateStudy(null);
  completeStudyTask('replay');
  assert.equal(session.size,0);
});
