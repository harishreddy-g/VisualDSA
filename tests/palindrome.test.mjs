import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { problemBank } from '../client/src/data/problemBank.js';
import { evaluatePalindrome, isValidPalindromeInput, tracePalindrome } from '../client/src/utils/palindromeTrace.js';
import { evaluateSubmission } from '../server/src/utils/judge.js';
import { palindromeMaxLength, validPalindrome } from '../shared/validPalindrome.mjs';

test('both pointers move after a match, then skip punctuation independently', () => {
  const steps = tracePalindrome('A,b!b,a');
  assert.deepEqual(steps.map(({ phase, left, right }) => [phase, left, right]), [
    ['ready', 0, 6], ['match', 0, 6], ['move-inward', 1, 5],
    ['skip-left', 1, 5], ['skip-right', 2, 5], ['match', 2, 4],
    ['move-inward', 3, 3], ['finished', 3, 3],
  ]);
  assert.deepEqual(tracePalindrome('ab,ca').at(-1), { phase: 'mismatch', left: 1, right: 3 });
  assert.deepEqual(tracePalindrome('Aa').at(-1), { phase: 'finished', left: 1, right: 0 });
});

test('custom evaluation keeps digits, ignores case and symbols, and preserves an all-space input', () => {
  const { testCases } = problemBank.find(({ slug }) => slug === validPalindrome.slug);
  for (const { input: { s }, expected } of testCases) {
    assert.equal(isValidPalindromeInput(s), true);
    assert.equal(evaluatePalindrome(s), expected);
  }
  assert.equal(isValidPalindromeInput(''), false);
  assert.equal(isValidPalindromeInput('é'), false);
  assert.equal(isValidPalindromeInput('a\nb'), false);
  assert.equal(isValidPalindromeInput('a'.repeat(palindromeMaxLength + 1)), false);
});

test('online grading sends three examples for Run and withholds extra submission cases', async (context) => {
  const original = process.env.PISTON_EXECUTE_URL;
  const version = process.env.PISTON_JAVASCRIPT_VERSION;
  process.env.PISTON_EXECUTE_URL = 'http://localhost:2200/api/v2/execute';
  process.env.PISTON_JAVASCRIPT_VERSION = '20.0.0';
  context.after(() => {
    if (original === undefined) delete process.env.PISTON_EXECUTE_URL;
    else process.env.PISTON_EXECUTE_URL = original;
    if (version === undefined) delete process.env.PISTON_JAVASCRIPT_VERSION;
    else process.env.PISTON_JAVASCRIPT_VERSION = version;
  });

  const counts = [];
  context.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const { files, stdin } = JSON.parse(body);
    counts.push(JSON.parse(stdin).inputs.length);
    const run = spawnSync(process.execPath, ['-e', files[0].content], { input: stdin, encoding: 'utf8', timeout: 1500 });
    return new Response(JSON.stringify({ run: { code: run.status, stdout: run.stdout } }));
  });

  const code = `function isPalindrome(s) {
    const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean === [...clean].reverse().join('');
  }`;
  const attempt = { language: 'JavaScript', code, problem: validPalindrome };
  const run = await evaluateSubmission(attempt);
  assert.equal(run.status, 'Accepted');
  assert.deepEqual(run.results.map(({ actual }) => actual), [true, false, true]);
  const submission = await evaluateSubmission({ ...attempt, submit: true });
  assert.equal(submission.status, 'Accepted');
  assert.deepEqual(submission.results, []);
  assert.equal(counts[0], validPalindrome.publicCases.length);
  assert.ok(counts[1] > counts[0]);
});
