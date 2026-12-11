import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { buildTwoSumCase, parseTwoSumInput, traceTwoSum } from '../client/src/utils/twoSumTrace.js';
import { evaluateSubmission } from '../server/src/utils/judge.js';
import { twoSum } from '../shared/twoSum.mjs';

test('the trace looks up before inserting and recognizes index zero', () => {
  const steps = traceTwoSum({ nums: [3, 3], target: 6 });
  assert.deepEqual(steps.map(({ phase }) => phase), ['ready', 'lookup', 'store', 'lookup', 'found']);
  assert.deepEqual(steps[1].entries, []);
  assert.deepEqual(steps[2].entries, [[3, 0]]);
  assert.equal(steps[3].match, 0);
  assert.deepEqual(steps[4].pair, [0, 1]);
  assert.equal(traceTwoSum({ nums: [1, 4, 7], target: 6 }).at(-1).phase, 'missing');
});

test('custom practice accepts exactly one pair of distinct indices', () => {
  assert.deepEqual(buildTwoSumCase('-4, 2, 7, -1', '3').testCase.expected, [0, 2]);
  assert.deepEqual(buildTwoSumCase('0, 2, 0', '0').testCase.expected, [0, 2]);
  assert.match(buildTwoSumCase('3, 3, 3', '6').error, /exactly one pair/);
  assert.match(buildTwoSumCase('1, 2, 3', '6').error, /No pair/);
  assert.match(parseTwoSumInput('2,,7', '9').error, /integers/);
  assert.match(parseTwoSumInput('2, 7', '9.5').error, /integer target/);
});

test('online grading accepts reversed indices and withholds additional cases from the response', async (context) => {
  const originalUrl = process.env.PISTON_EXECUTE_URL;
  const originalVersion = process.env.PISTON_JAVASCRIPT_VERSION;
  process.env.PISTON_EXECUTE_URL = 'http://localhost:2200/api/v2/execute';
  process.env.PISTON_JAVASCRIPT_VERSION = '20.0.0';
  context.after(() => {
    if (originalUrl === undefined) delete process.env.PISTON_EXECUTE_URL;
    else process.env.PISTON_EXECUTE_URL = originalUrl;
    if (originalVersion === undefined) delete process.env.PISTON_JAVASCRIPT_VERSION;
    else process.env.PISTON_JAVASCRIPT_VERSION = originalVersion;
  });

  const inputCounts = [];
  context.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const request = JSON.parse(body);
    inputCounts.push(JSON.parse(request.stdin).inputs.length);
    const run = spawnSync(process.execPath, ['-e', request.files[0].content], { input: request.stdin, encoding: 'utf8', timeout: 1500 });
    return new Response(JSON.stringify({ run: { code: run.status, stdout: run.stdout } }));
  });

  const code = `function twoSum(nums, target) {
    const seen = new Map();
    for (const [index, value] of nums.entries()) {
      if (seen.has(target - value)) return [index, seen.get(target - value)];
      seen.set(value, index);
    }
  }`;
  const attempt = { code, language: 'JavaScript', problem: twoSum };
  const run = await evaluateSubmission(attempt);
  assert.equal(run.status, 'Accepted');
  assert.deepEqual(run.results[0].actual, [1, 0]);
  const submission = await evaluateSubmission({ ...attempt, submit: true });
  assert.equal(submission.status, 'Accepted');
  assert.deepEqual(submission.results, []);
  assert.equal(inputCounts[0], twoSum.publicCases.length);
  assert.ok(inputCounts[1] > inputCounts[0]);
  assert.equal((await evaluateSubmission({ ...attempt, code: 'function twoSum() { return [0, 0]; }', submit: true })).status, 'Wrong Answer');
});
