import test from 'node:test';
import assert from 'node:assert/strict';
import { languages, compiled, signature } from '../shared/practice/signatures.mjs';
import { problems } from '../server/src/utils/seed.js';
import { getCuratedProblem } from '../server/src/utils/judge.js';
import { nativeRequest, nativeResults } from '../server/src/utils/nativeJudge.js';
import { getLocalProblem } from '../client/src/data/problemBank.js';
import { editorOptions, submissionRoute, costSuggestion, tutorFallback } from '../client/src/utils/attempt.js';
import { algorithms } from '../client/src/studio/models.js';
import { edgeCase } from '../client/src/studio/edgeCases.js';
import { puzzles } from '../client/src/studio/challenges.js';
import { expandedGradingCases } from '../server/src/utils/expandedGradingCases.js';

test('every exercise has an independent feedback example or a guided counterexample', () => {
  for (const problem of problems) {
    if (puzzles[problem.slug]) continue;
    const example = edgeCase(getLocalProblem(problem.slug) || { slug: problem.slug });
    assert.ok(example?.reason, problem.slug);
    assert.deepEqual(Object.keys(example.input), Object.keys(problem.testCases[0].input));
    for (const sample of problem.testCases) assert.notDeepEqual(example.input, sample.input, problem.slug);
    for (const [args] of expandedGradingCases[problem.slug] || []) {
      assert.notDeepEqual(Object.values(example.input), args, problem.slug);
    }
  }
});

test('client and server agree on all six templates and native argument order throughout the catalog', () => {
  assert.ok(problems.length >= 142);
  for (const problem of problems) {
    const def = getCuratedProblem(problem.slug) || problem;
    const { starters, choices } = editorOptions(getLocalProblem(problem.slug) || problem);
    assert.deepEqual(choices, languages, problem.slug);
    for (const language of compiled) {
      assert.equal(starters[language], editorOptions(def).starters[language], problem.slug + ' ' + language);
      const sig = signature(def, language);
      assert.deepEqual(sig.args.map(a => a.name), Object.keys(problem.testCases[0].input));
      const request = nativeRequest(language, def, starters[language], problem.testCases);
      assert.ok(request.stdin.endsWith('\n'));
      assert.ok(request.content.includes(def.functionName + '('));
      assert.ok(!request.content.includes('undefined'), problem.slug);
    }
  }
});

test('native outputs preserve arrays, in-place edits, JSON nulls, and leading spaces', () => {
  const actual = (type, values) => nativeResults('log\n' + values.map(v => '@vd:' + v).join('\n'), type, 1).outputs[0].actual;
  assert.deepEqual(actual('void', [2,'a','b']), ['a','b']);
  assert.deepEqual(actual('int[]', [2,'-5','0']), [-5,0]);
  assert.deepEqual(actual('bool[]', [2,1,0]), [true,false]);
  assert.deepEqual(actual('json', ['[1,null,2]']), [1,null,2]);
  assert.equal(actual('text', [' hi ']), ' hi ');
  assert.throws(() => actual('int[]', [3000000]));
});

test('guest practice and account submissions keep separate routes', () => {
  for (const language of languages) {
    const submission = { language, submit: true, configured: true, signedIn: true, hasBrowserTests: true };
    assert.equal(submissionRoute(submission), 'account');
    assert.equal(submissionRoute({ ...submission, signedIn: false }), 'signin');
    assert.equal(submissionRoute({ ...submission, signedIn: false, browserPractice: true, configured: false }), 'signin');
    assert.equal(submissionRoute({ ...submission, signedIn: false, submit: false }), language === 'JavaScript' ? 'browser' : 'practice');
    assert.equal(submissionRoute({ ...submission, submit: false }), language === 'JavaScript' ? 'browser' : 'practice');
  }
});

test('cost suggestions select valid adjustable models and local tutor explains the specific result', () => {
  for (const code of ['int mid=0;', 'map = new Map()', 'nums.sort()', 'for(;;){while(true){}}', 'return 1;']) {
    const { pair } = costSuggestion(code, 'two-sum');
    assert.ok(pair.every(name => algorithms[name]));
    assert.notEqual(...pair);
  }
  const attempt = { status:'Wrong Answer', failure:{ input: { n:1 }, expected:12, actual:2 } };
  assert.match(tutorFallback('Explain this result', { attempt }), /12.*2/);
});
