import assert from 'node:assert/strict';
import { test } from 'node:test';
import { algorithmLessons, supplementalLessons } from '../client/src/data/guidedLessons.js';
import { getLocalProblem } from '../client/src/data/problemBank.js';
import { buildWalkthroughCase, sortingAlgorithms, walkthroughs } from '../client/src/utils/algorithmWalkthroughs.js';
import { binarySearch, parseSearchInput } from '../client/src/utils/searchTrace.js';
import { evaluateSubmission, getCuratedProblem } from '../server/src/utils/judge.js';

const lessons = [...algorithmLessons, ...supplementalLessons];

test('binary search moves each boundary past mid and represents an empty range', () => {
  const steps = [];
  assert.equal(binarySearch([-8, -3, 0, 4, 7, 11, 15, 20, 31], 11, (step) => steps.push(step)), 5);
  assert.deepEqual(steps.filter(({ phase }) => phase === 'compare').map(({ low, mid, high }) => [low, mid, high]), [[0, 4, 8], [5, 6, 8], [5, 5, 5]]);
  assert.ok(steps.some(({ phase, low }) => phase === 'raise-low' && low === 5));
  assert.ok(steps.some(({ phase, high }) => phase === 'lower-high' && high === 5));
  const miss = [];
  assert.equal(binarySearch([1], 2, (step) => miss.push(step)), -1);
  assert.deepEqual(miss.at(-1), { phase: 'missing', low: 1, high: 0, mid: null });
  assert.ok(parseSearchInput('3, 1, 2', '1', 16).error);
  assert.ok(parseSearchInput('1, 1, 2', '1', 16).error);
});

test('each exercise has valid practice fixtures and a trace, including all six sorting algorithms', () => {
  for (const { problemSlug } of lessons) {
    const guide = walkthroughs[problemSlug];
    const { testCases } = getLocalProblem(problemSlug);
    for (const { input, expected } of testCases) {
      assert.deepEqual(buildWalkthroughCase(problemSlug, JSON.stringify(input)), { testCase: { input, expected } }, problemSlug);
    }
    assert.ok(guide.trace({ ...testCases[0].input, algorithm: sortingAlgorithms[0] }).length >= 2, problemSlug);
  }
  for (const algorithm of sortingAlgorithms) {
    const trace = walkthroughs['sort-an-array'].trace({ nums: [4, -2, 4, 1, 0, -1], algorithm });
    assert.deepEqual(trace.at(-1).lists[0].values, [-2, -1, 0, 1, 4, 4], algorithm);
  }
});

test('online verdicts use additional checks without returning private input or output', async (context) => {
  const previousUrl = process.env.PISTON_EXECUTE_URL;
  const previousVersion = process.env.PISTON_JAVASCRIPT_VERSION;
  process.env.PISTON_EXECUTE_URL = 'http://localhost:2200/api/v2/execute';
  process.env.PISTON_JAVASCRIPT_VERSION = '20.0.0';
  context.after(() => {
    if (previousUrl === undefined) delete process.env.PISTON_EXECUTE_URL;
    else process.env.PISTON_EXECUTE_URL = previousUrl;
    if (previousVersion === undefined) delete process.env.PISTON_JAVASCRIPT_VERSION;
    else process.env.PISTON_JAVASCRIPT_VERSION = previousVersion;
  });

  let current;
  let tested;
  context.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const { inputs } = JSON.parse(JSON.parse(body).stdin);
    const keys = Object.keys(current.publicCases[0].input);
    tested = inputs.length;
    const outputs = inputs.map((values) => {
      const input = Object.fromEntries(keys.map((key, index) => [key, values[index]]));
      return { actual: walkthroughs[current.slug].evaluate(input) };
    });
    return new Response(JSON.stringify({ run: { code: 0, stdout: JSON.stringify({ outputs }) } }));
  });

  for (const { problemSlug } of lessons) {
    current = getCuratedProblem(problemSlug);
    const attempt = { language: 'JavaScript', code: current.starterCode.JavaScript, problem: current };
    const run = await evaluateSubmission(attempt);
    assert.equal(run.status, 'Accepted', problemSlug);
    assert.equal(run.results.length, current.publicCases.length, problemSlug);
    const submission = await evaluateSubmission({ ...attempt, submit: true });
    assert.equal(submission.status, 'Accepted', problemSlug);
    assert.ok(tested > current.publicCases.length, problemSlug);
    assert.deepEqual(submission.results, [], problemSlug);
  }
});
