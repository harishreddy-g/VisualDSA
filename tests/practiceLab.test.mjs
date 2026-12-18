import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { readFileSync } from 'node:fs';
import { problemBank } from '../client/src/data/problemBank.js';
import { generatedCases } from '../client/src/studio/explore.js';
import { checkInvariant, recommendedRules } from '../client/src/studio/invariants.js';
import { instrument } from '../client/src/studio/diagnosis.js';
import { buildChallenge, scoreTests } from '../client/src/studio/testChallenge.js';
import { compareChecks, studyGuide, explanationChecks } from '../client/src/studio/coach.js';
import { confirmReplayEdit, validReplayEdit } from '../shared/replayEdit.mjs';
import { languages, compiled } from '../shared/practice/signatures.mjs';
import { problems } from '../server/src/utils/seed.js';
import { instrumentNative } from '../server/src/utils/trace.js';
import { coachReply } from '../server/src/controllers/practiceCoach.js';

test('every exercise has three distinct, reachable bugs and a valid local coaching example', () => {
  for (const p of problemBank) {
    const cases = generatedCases(p.slug, () => 0.42);
    const { seed, bugs } = buildChallenge(p.slug);
    assert.equal(bugs.length, 3, p.slug);
    assert.ok(scoreTests(bugs, [seed]).every(x => x === null), p.slug);
    assert.ok(scoreTests(bugs, cases).every(Boolean), p.slug);
    const patterns = bugs.map(b => cases.map(t => !!scoreTests([b], [t])[0]).join());
    assert.equal(new Set(patterns).size, 3, p.slug);
    const guide = studyGuide(p, cases);
    assert.ok(guide.sample.input && guide.prompt && guide.idea && guide.pattern, p.slug);
    assert.equal(explanationChecks('Describe my algorithm', p).length, 4, p.slug);
  }
});

test('every language and problem has a traceable starter signature and both coaching requests', async () => {
  for (const p of problems) {
    for (const language of languages) {
      const code = p.starterCode[language];
      const label = p.slug + ' ' + language;
      assert.ok(code, label);
      if (compiled.includes(language)) {
        const output = await instrumentNative(language, code, p.functionName);
        assert.ok(output.includes('@vdstep:'), label);
      } else if (language === 'JavaScript') {
        assert.ok(instrument(code).includes('__studioCapture'), label);
      } else assert.ok(code.includes('def ' + p.functionName + '('), label);
      const generate = async ({ messages }) => {
        const details = JSON.parse(messages[1].content);
        assert.equal(details.language, language);
        assert.equal(details.signature, code);
        assert.equal(details.title, p.title);
        assert.ok(!Object.hasOwn(details, 'testCases'));
        return JSON.stringify({ strength: 'clear', gap: 'boundaries', question: 'Why?', change: 'try', tradeoff: 'space',
          code: code + '\n' + (language === 'Python' ? '#' : '//') + ' revised', extra: 'ignored' });
      };
      for (const mode of ['teach', 'evolve']) {
        const { result, status } = await coachReply(p, { mode, language, code, phase: 1, explanation: 'Here is my approach and why it works.' }, generate);
        assert.equal(status, 200, label);
        assert.deepEqual(Object.keys(result), mode === 'teach' ? ['source','strength','gap','question'] : ['source','change','tradeoff','code']);
      }
    }
  }
});

test('browser debugger rewinds a repeated line and changes only the selected invocation', () => {
  const worker = readFileSync(new URL('../client/src/utils/localJudgeWorker.js', import.meta.url), 'utf8');
  function trace(edit) {
    let result;
    const self = { postMessage: reply => { result = reply.results[0]; } };
    runInNewContext(worker, { self, structuredClone, performance });
    const code = instrument('function sum(nums) {\n const zero=0;\n let total=zero;\n for(let i=0;i<nums.length;i++) {\n total+=nums[i];\n }\n return total;\n}');
    self.onmessage({ data: { code, edit, trace: true, functionName: 'sum', testCases: [{ input: {nums:[3,4,5]}, expected: 12 }] } });
    return result;
  }
  const original = trace();
  const step = original.frames.findIndex(f => f.line === 5 && f.values.i === '1');
  assert.ok(step > 0);
  const edit = { step, name: 'total', value: 10 };
  const revised = trace(edit);
  assert.equal(original.actual, 12);
  assert.equal(revised.actual, 19);
  assert.equal(trace().actual, 12);
  assert.ok(confirmReplayEdit(original.frames, revised.frames, edit));
  assert.ok(!confirmReplayEdit(original.frames, original.frames, edit));
  assert.ok(!original.frames[step].editable.includes('zero'));
  for (const invalid of [{step: -1}, {step: 160}, {name: 'i+1'}, {value: '0'}, {value: 1.2}, {value: 1000001}]) {
    assert.ok(!validReplayEdit({ ...edit, ...invalid }));
  }
});

test('invariants find the first broken rule, respect scope and skip unavailable values', () => {
  const frames = [0,1,3,1].map((low,i) => ({
    line: 2 + i % 2, values: { low: String(low), high: '2', nums: '[1,2,3]' },
  }));
  const rules = recommendedRules({ frames, input:{ nums:[1,2,3] }, expected: 2 }, 'binary-search', 'Python');
  assert.equal(rules[0].rule, 'low <= 2');
  assert.equal(checkInvariant(frames, rules[0].rule).at, 2);
  assert.equal(checkInvariant(frames, 'low >= prev.low').at, 3);
  assert.equal(checkInvariant(frames, 'low <= high + 1').checked, 4);
  assert.equal(checkInvariant(frames, 'low < nums.length').at, 2);
  assert.equal(checkInvariant(frames, 'low < nums.length', 'C++', '3').checked, 2);
  assert.equal(checkInvariant(frames, 'nums == initial.nums').checked, 4);
  assert.ok(checkInvariant(frames, 'unknown == 0').error);
  assert.ok(checkInvariant(frames, 'low == 0 || alert()').error);
});

test('malformed coach output and incomplete revision runs never become usable drafts', async () => {
  const request = { mode: 'evolve', code: 'function f(){}', language: 'JavaScript', phase: 1 };
  for (const response of ['bad', '{}', '{"code":"unrelated","tradeoff":"fast","change":"ok"}']) {
    assert.equal((await coachReply(problems[0], request, async () => response)).status, 503);
  }
  const result = compareChecks({results:[{case:1,passed:true}]}, {results:[{case:2,passed:true}]}, [{},{}]);
  assert.equal(result.passed, false);
  assert.equal(result.rows[0].revision, undefined);
  const worse = compareChecks({results:[{case:1,passed:true}]}, {results:[{case:1,passed:false}]}, [{}]);
  assert.equal(worse.regressions, 1);
});
