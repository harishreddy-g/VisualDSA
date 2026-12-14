import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { lessons, advance, day, reviewQueue, recurringMistakes, recordEvent, progressRows } from '../client/src/studio/progress.js';
import { prediction } from '../client/src/studio/predict.js';
import { puzzles, readCase, practiceCases, referenceFrames, variants, variationTests } from '../client/src/studio/challenges.js';
import { instrument, diagnose } from '../client/src/studio/diagnosis.js';
import { route, roads, estimate, keepCheapest, access, autocomplete, circles, inWindow, overlaps } from '../client/src/studio/models.js';
import { getLocalProblem, problemBank } from '../client/src/data/problemBank.js';
import { traceTwoSum } from '../client/src/utils/twoSumTrace.js';
import { tracePalindrome } from '../client/src/utils/palindromeTrace.js';
import { traceBrackets } from '../client/src/utils/brackets.js';
import { sortingAlgorithms, walkthroughs } from '../client/src/utils/algorithmWalkthroughs.js';

const worker = readFileSync(new URL('../client/src/utils/localJudgeWorker.js', import.meta.url), 'utf8');
function replay(code, functionName, testCases, compare) {
  let reply;
  const self = { postMessage(data) { reply = data; } };
  runInNewContext(worker, { self, structuredClone });
  self.onmessage({ data: { code: instrument(code), trace: true, functionName, testCases, compare } });
  return reply;
}

test('all guided problems have a passing puzzle example and a real counterexample in the replay worker', () => {
  for (const { problemSlug: slug } of lessons) {
    const [sample, counter, body] = puzzles[slug];
    const tests = [sample,counter].map(input => readCase(slug, JSON.stringify(input)));
    for (const fixture of tests) {
      assert.ok(!fixture.error, slug);
      assert.ok(referenceFrames(slug, fixture.input).length > 0);
    }
    const code = 'function puzzle(' + Object.keys(sample).join(',') + ') {\n' + body + '\n}';
    const { results } = replay(code, 'puzzle', tests, getLocalProblem(slug).comparison);
    assert.ok(results[0].passed, slug);
    assert.equal(results[1].passed, false, slug);
    assert.equal(results[1].error, undefined, slug);
    assert.ok(results[1].frames.length);
  }
});

test('all browser exercises expose small replay inputs and review fixtures', () => {
  for (const { slug } of problemBank) {
    const cases = practiceCases(slug);
    assert.ok(cases.length > 0, slug);
    for (const c of cases) {
      const fixture = readCase(slug, JSON.stringify(c.input));
      assert.deepEqual(fixture.expected, c.expected, slug);
      assert.ok(referenceFrames(slug, c.input).length > 0);
    }
  }
});

test('mistake categories group related issues while retaining per-problem review dates', () => {
  const first = advance({}, 'predict', false, 'wrong step', 1);
  const second = advance(first, 'review', true, 'correct', 2);
  const queue = reviewQueue({ a: first, b: second }, 3);
  assert.deepEqual(recurringMistakes(queue), [{ name: 'Step prediction', count: 2, due: 1, problems: 2, slug: 'a' }]);
});

test('each visual step has an actionable prediction, including each sorting algorithm', () => {
  for (const { problemSlug: slug } of lessons) {
    const { input } = getLocalProblem(slug).testCases[0];
    for (const algorithm of slug === 'sort-an-array' ? sortingAlgorithms : [null]) {
      const frames = slug === 'two-sum' ? traceTwoSum(input) : slug === 'valid-palindrome' ? tracePalindrome(input.s)
        : slug === 'valid-parentheses' ? traceBrackets(input.s) : walkthroughs[slug].trace({ ...input, algorithm });
      for (let i = 0; i < frames.length - 1; i++) {
        const q = prediction(slug, frames, i);
        assert.ok(q && q.choices.length > 1 && q.choices.includes(q.answer), slug);
        assert.notEqual(q.answer, 'undefined', slug);
      }
      assert.equal(prediction(slug, frames, frames.length-1), null);
    }
  }
});

test('replay catches an excluded target, but an alternative valid algorithm passes', () => {
  const input = [{ input: { nums: [1, 3, 5], target: 5 }, expected: 2 }];
  const bad = replay('function search(nums, target) { let low=0, high=2; high=0; return -1; }', 'search', input);
  const issue = diagnose('binary-search', bad.results[0]);
  assert.match(issue.note, /exclude/);
  const good = replay('const search = (nums,t) => { return nums.indexOf(t); };', 'search', input);
  assert.ok(good.results[0].passed);
  assert.match(diagnose('binary-search',good.results[0]).note,/passes/);
  assert.throws(() => instrument('function broken( {'));
  const long = replay('function f() { for (let i=0; i<400; i++) {} return 2; }','f',input);
  assert.equal(long.results[0].frames.length,160);
});

test('output replay stops on the stable first difference and ignores temporary values', () => {
  const frames = ['[]','[3]','[]','[3]','[3,4]'].map(out => ({ values: { out } }));
  const diagnosis = diagnose('queue-commands', { frames, actual: [3,4], expected: [2,4] });
  assert.equal(diagnosis.at,3);
  assert.match(diagnosis.note,/index 0/);
});

test('all variations include independent batch checks and nonconstant answers', () => {
  for (const { problemSlug: slug } of lessons) {
    for (const item of variants[slug]) {
      const normal = variationTests(item, false);
      const delayed = variationTests(item, true, 1);
      assert.ok(new Set(normal.map(t => JSON.stringify(t.expected))).size > 1, slug);
      assert.equal(delayed.at(-1).expected.length,delayed.length);
      assert.deepEqual(delayed[0].expected, delayed[0].input.data.map(item.evaluate));
      if (item === variants[slug][0]) assert.ok(delayed.length > normal.length, slug);
    }
  }
});

test('only due reviews advance spacing and a fresh mistake reopens practice', () => {
  const start = 123456789;
  const first = advance({}, 'predict', false, 'miss', start);
  assert.equal(reviewQueue({ a: first }, start)[0].dueNow, true);
  const passed = advance(first,'review', true,'ok',start);
  assert.equal(passed.due, start + day);
  assert.equal(advance(passed,'review',true,'early',start+1).due, passed.due);
  const next = advance(passed,'review',true,'ok',passed.due);
  assert.equal(next.due, start + 4 * day);
  assert.equal(advance(next,'variation',false,'miss',start+day).reviews,0);
  assert.equal(advance({ unlockAt: start },'retest',true,'ok',start-1).mastered,undefined);
  assert.ok(advance({ unlockAt: start },'retest',true,'ok',start).mastered);
});

test('mastery requires all prerequisites and new studio history is separated by learner', () => {
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key), setItem: (key,value) => storage.set(key,value) };
  globalThis.window = new EventTarget();
  const slug = 'binary-search';
  const row = () => progressRows().find(r => r.slug === slug);
  for (const type of ['predict','break','variation']) recordEvent(slug,type,true);
  assert.equal(row().record.unlockAt, undefined);
  storage.set('lesson:binary-search','{"traced":true}');
  storage.set('solvedProblems','["binary-search"]');
  recordEvent(slug,'submission',true);
  assert.ok(row().record.unlockAt > Date.now() + day * 2);
  assert.deepEqual(row().flags,[true,true,true,true,false]);
  storage.set('token','example');
  storage.set('user','{"id":"other"}');
  assert.equal(row().record.unlockAt,undefined);
  delete globalThis.window;
  delete globalThis.localStorage;
});

test('road closures, unreachable destinations and traffic change the optimal route', () => {
  assert.equal(route(roads,4,false).minutes,25);
  assert.equal(route(roads,4,true).minutes,12);
  assert.equal(route(roads.map(e => [...e,true]),4,true),null);
  assert.equal(route(roads.map(([a,b,t]) => [a,b,b === 2 ? 30 : t]),4,true).minutes,22);
});

test('lab models handle duplicates, boundaries, cache hits and growth', () => {
  assert.deepEqual(keepCheapest([4,7,0,5,1,1],3).sort(),[0,1,1]);
  assert.deepEqual(autocomplete(['case','car','cam','dog'],'ca'),['case','car','cam']);
  assert.deepEqual(circles(0), [[0],[1,2],[3,4],[5]]);
  assert.deepEqual(access(['A','B','C'],'B',3),['B','A','C']);
  assert.deepEqual(inWindow([0,1,10,11],10),[1,10]);
  assert.equal(overlaps([9,11],[11,12]),false);
  const cost = estimate('Nested loops',{ n: 10000, speed:100, users:2, rate:2, price:0.5, memory:1 });
  assert.equal(cost.cores,4);
  assert.equal(cost.cost,48);
});
