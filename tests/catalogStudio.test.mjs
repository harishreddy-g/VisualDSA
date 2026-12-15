import { additionalExercises } from '../shared/additionalExercises.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { problemBank } from '../client/src/data/problemBank.js';
import { practiceCases, puzzles, readCase, referenceFrames } from '../client/src/studio/challenges.js';
import { prediction } from '../client/src/studio/predict.js';
import {
  adaptationCases,
  challengesFor,
  faultChallenge,
  generatedCases,
  simplerCases,
} from '../client/src/studio/explore.js';
import { compiled, languages, nativeStarter, signature } from '../shared/practice/signatures.mjs';
import { expandedPractice, practiceCasesFromArguments } from '../shared/practice/catalog.mjs';
import { expandedGradingCases } from '../server/src/utils/expandedGradingCases.js';
import { problems } from '../server/src/utils/seed.js';
import { nativeRequest } from '../server/src/utils/nativeJudge.js';
import { progressRows, recordEvent, syncStudio, loadStudio } from '../client/src/studio/progress.js';
import { applyActivity } from '../shared/studioProgress.mjs';

test('every problem supports independent extra inputs, walkthroughs, predictions and counterexamples', () => {
  assert.deepEqual(problemBank.map((p) => p.slug).sort(), problems.map((p) => p.slug).sort());
  for (const { slug } of problemBank) {
    const cases = generatedCases(slug, () => 0.42);
    assert.ok(cases.length > practiceCases(slug).length && cases.length <= 12, slug);
    for (const { input, expected } of cases) {
      assert.deepEqual(readCase(slug, JSON.stringify(input)).expected, expected, slug);
      const frames = referenceFrames(slug, input);
      assert.ok(frames.length, slug);
      if (!puzzles[slug]) {
        assert.ok(frames.length >= 2, slug);
        for (let i = 0; i < frames.length - 1; i++) {
          const question = prediction(slug, frames, i);
          assert.ok(question.choices.length > 1 && question.choices.includes(question.answer), slug);
        }
      }
    }
    const { a, b, matches } = faultChallenge(slug);
    assert.ok(b && matches(b.input), slug);
    assert.notDeepEqual(a.expected, b.expected, slug);
  }
});

test('reference implementations agree with independent catalog checks', () => {
  for (const p of expandedPractice) {
    for (const { input, expected } of practiceCasesFromArguments(p.parameters, expandedGradingCases[p.slug])) {
      assert.deepEqual(readCase(p.slug, JSON.stringify(input)).expected, expected, p.slug);
    }
  }
});

test('variation and delayed checks fit every language adapter and use new inputs', () => {
  for (const p of problemBank) {
    const slug = p.slug;
    const items = challengesFor(slug);
    assert.ok(items.length, slug);
    for (const language of languages)
      for (const [index, item] of items.entries()) {
        const normal = adaptationCases(slug, item, false, language);
        const late = index === 0 ? adaptationCases(slug, item, true, language) : [];
        assert.ok(new Set(normal.map((t) => JSON.stringify(t.expected))).size > 1, slug);
        if (!index)
          assert.ok(
            late.some((t) => !normal.some((x) => JSON.stringify(x.input) === JSON.stringify(t.input))),
            slug,
          );
        for (const cases of [normal, late].filter((x) => x.length)) {
          assert.ok(cases.length <= 12 && JSON.stringify(cases).length < 18000, slug);
          if (compiled.includes(language)) {
            const adapted = { ...p, adaptation: { index } };
            const sig = signature(adapted, language);
            assert.deepEqual(
              sig.args.map((a) => a.name),
              Object.keys(cases[0].input),
              slug,
            );
            const request = nativeRequest(language, adapted, nativeStarter(adapted, language), cases);
            assert.ok(request.content.includes('adapt(') && !request.stdin.includes('undefined'), slug);
          }
        }
      }
  }
});

test('invalid graph, arithmetic, expression and order mutations stay outside practice', () => {
  for (const [slug, input] of [
    ['lower-bound-index', { nums: [3, 1], target: 1 }],
    ['expand-repeated-text', { s: '9999999999[a]' }],
    ['intersect-linked-chains', { nextIndices: [0], headA: 0, headB: 0 }],
    ['count-paths-in-dag', { graph: [[1], [0]], start: 0, end: 1 }],
    ['integer-square-root', { n: 1e14 }],
    ['fewest-coins-for-amount', { amount: 1e7, coins: [1] }],
    ['minimum-parcel-capacity', { weights: [2, 3], days: 3 }],
  ])
    assert.ok(readCase(slug, JSON.stringify(input)).error, slug);
  const smaller = simplerCases('smallest-sorted-gap', { nums: [7, 3, 2] });
  assert.ok(smaller.some((t) => t.input.nums.length === 2));
  assert.ok(smaller.every((t) => t.input.nums.length >= 2));
});

test('JavaScript microbenchmark copies in-place input outside each timed call', () => {
  const source = readFileSync(new URL('../client/src/utils/localJudgeWorker.js', import.meta.url), 'utf8');
  let result;
  const self = {
    postMessage: (data) => {
      result = data;
    },
  };
  runInNewContext(source, { self, structuredClone, performance });
  self.onmessage({
    data: {
      measure: true,
      code: 'function reverseString(s){s.reverse()}',
      functionName: 'reverseString',
      testCases: [{ input: { s: ['a', 'b'] }, expected: ['b', 'a'] }],
    },
  });
  assert.equal(result.status, 'Accepted');
  assert.ok(result.results[0].durationMs >= 0);
});

test('offline events sync once to a second device and unlock a catalog retest', async (t) => {
  const map = new Map([
    ['user', '{"id":"a"}'],
    ['token', 'abc'],
  ]);
  globalThis.localStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  globalThis.window = new EventTarget();
  t.after(() => {
    delete globalThis.localStorage;
    delete globalThis.window;
  });
  let offline = true;
  const records = {};
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    if (offline) throw Error();
    for (const e of JSON.parse(body).events) records[e.slug] = applyActivity(records[e.slug] || {}, e);
    return Response.json({ records });
  });
  const slug = 'integer-square-root';
  recordEvent(slug, 'submission', false, 'C · Wrong Answer');
  await syncStudio();
  assert.equal(loadStudio()[slug].errors, 1);
  offline = false;
  for (const type of ['trace', 'predict', 'submission', 'break', 'variation']) recordEvent(slug, type, true);
  await syncStudio();
  map.delete('studio:v1:a');
  await syncStudio();
  const rows = progressRows();
  assert.equal(rows.length, problemBank.length);
  const row = rows.find((r) => r.slug === slug);
  assert.equal(row.record.errors, 1);
  assert.ok(row.record.unlockAt > Date.now());
  assert.deepEqual(row.flags, [true, true, true, true, false]);
});

test('newly bundled exercises contain public examples only', () => {
  for (const problem of additionalExercises) {
    const server = problems.find(p => p.slug === problem.slug);
    const published = problem.examples.length;
    assert.equal(problem.testCases.length, published);
    assert.deepEqual(problem.testCases, server.testCases.slice(0, published));
    if (['fibonacci-number','longest-common-prefix'].includes(problem.slug)) {
      assert.ok(server.testCases.length > published);
    }
  }
});
