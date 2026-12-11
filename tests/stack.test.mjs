import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { evaluateBrackets, isValidBracketInput, traceBrackets } from '../client/src/utils/brackets.js';
import { evaluateSubmission } from '../server/src/utils/judge.js';
import { validParentheses } from '../shared/validParentheses.mjs';

test('bracket trace diagnoses the first mismatch and preserves the unmatched stack', () => {
  const lastStep = traceBrackets('([)]').at(-1);
  assert.equal(lastStep.index, 2);
  assert.equal(lastStep.valid, false);
  assert.deepEqual(lastStep.stack, ['(', '[']);
  assert.equal(traceBrackets('(()').at(-1).valid, false);
  assert.equal(traceBrackets('({[]})').at(-1).valid, true);
  assert.equal(isValidBracketInput('x()'), false);
  assert.equal(isValidBracketInput(''), false);
  for (const { input: { s }, expected } of validParentheses.publicCases) assert.equal(evaluateBrackets(s), expected);
});

test('online judge sends only sample cases for Run and withholds private cases from the submission response', async (context) => {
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

  const requests = [];
  context.mock.method(globalThis, 'fetch', async (url, { body }) => {
    const request = JSON.parse(body);
    const stdin = JSON.parse(request.stdin);
    requests.push({ url, stdin });
    const node = spawnSync(process.execPath, ['-e', request.files[0].content], {
      input: request.stdin, encoding: 'utf8', timeout: 1500,
    });
    return new Response(JSON.stringify({ run: { code: node.status, stdout: node.stdout } }));
  });

  const code = `function isValid(s) {
    const closingFor = { '(': ')', '[': ']', '{': '}' };
    const stack = [];
    for (const bracket of s) {
      if (bracket in closingFor) stack.push(bracket);
      else if (closingFor[stack.pop()] !== bracket) return false;
    }
    return stack.length === 0;
  }`;
  const attempt = { code, language: 'JavaScript', problem: validParentheses };
  const samples = await evaluateSubmission(attempt);
  const submission = await evaluateSubmission({ ...attempt, submit: true });
  assert.equal(samples.status, 'Accepted');
  assert.equal(samples.results.length, validParentheses.publicCases.length);
  assert.equal(submission.status, 'Accepted');
  assert.deepEqual(submission.results, []);
  assert.equal(requests[0].stdin.inputs.length, validParentheses.publicCases.length);
  assert.ok(requests[1].stdin.inputs.length > requests[0].stdin.inputs.length);
  assert.deepEqual(Object.keys(requests[1].stdin).sort(), ['code', 'inputs']);
  assert.equal((await evaluateSubmission({ ...attempt, code: 'function isValid() { return true; }', submit: true })).status, 'Wrong Answer');
  assert.equal((await evaluateSubmission({ ...attempt, language: 'C' })).status, 'Runner Unavailable');
});
