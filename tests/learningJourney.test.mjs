import test from 'node:test';
import assert from 'node:assert/strict';
import { appliedPractice, evaluateApplied } from '../shared/practice/applied.mjs';
import { scenarioProblems } from '../shared/practice/scenarios.mjs';
import { sequenceChecks, gradeSequence } from '../server/src/utils/scoreChecks.js';
import { scenarioChecks } from '../server/src/utils/scenarioChecks.js';
import { getLocalProblem, allTracks } from '../client/src/data/problemBank.js';
import { trackExamples, patternLessons } from '../client/src/data/patternLessons.js';
import { readCase, referenceFrames } from '../client/src/studio/challenges.js';
import { prediction } from '../client/src/studio/predict.js';
import { languages, compiled } from '../shared/practice/signatures.mjs';
import { getPracticeStarters } from '../shared/practice/starters.mjs';
import { nativeRequest } from '../server/src/utils/nativeJudge.js';
import { learningPlan } from '../client/src/studio/plan.js';

test('independent grade and teaching algorithms agree across every sequence task', () => {
  let seed = 17;
  const sample = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % 32;
  const inputs = [[0],[31],[31,31],[0,0,0,0],[1,3,2,1,3,7],[2,1,2,3,1,0,1,0],
    ...Array.from({length:12}, (_,i) => Array.from({length:i+1},sample))];
  for (const p of appliedPractice) {
    for (const a of inputs)
      assert.equal(gradeSequence(p,a), evaluateApplied(p.slug,a), p.slug + ' ' + a);
    for (const {input,expected} of p.publicCases)
      assert.equal(gradeSequence(p,input.nums), expected, p.slug);
    if (!p.mode) assert.ok(p.maxLength > 12);
  }
});

test('full-size fixtures stay in the native int range and fit the runner payload', () => {
  for (const p of [...appliedPractice.filter(p=>!p.mode),...scenarioProblems]) {
    const tests = p.scenario ? scenarioChecks(p.slug) : sequenceChecks(p, []);
    assert.ok(tests.every(t=>Number.isInteger(t.expected) && t.expected >= 0 && t.expected <= 2147483647), p.slug);
    if (!p.scenario) assert.equal(tests[0].input.nums.length, p.maxLength);
    const starters = getPracticeStarters(p);
    for (const lang of compiled) {
      const job = nativeRequest(lang,p,starters[lang],[...p.publicCases,...tests]);
      // Allow room for a normal solution and request envelope.
      assert.ok(Buffer.byteLength(JSON.stringify(job)) < 90000,p.slug + ' ' + lang);
    }
  }
  const scored = (slug,n,v) => gradeSequence(getLocalProblem(slug),Array(n).fill(v));
  assert.equal(scored('jump-ways',32,31),2**30);
  assert.equal(scored('target-signs',20,0),2**20);
  assert.equal(scored('xor-cuts',20000,0),200010000);
  assert.equal(scored('wait-time',10000,31),1549845000);
  assert.equal(scored('cycle-nodes',20000,1),20000);
});

test('real-world scenarios validate public inputs and agree with independent small oracles', () => {
  for (const problem of scenarioProblems) {
    assert.deepEqual(new Set(Object.keys(getPracticeStarters(problem))), new Set(languages));
    const cases = [...problem.publicCases,...scenarioChecks(problem.slug).slice(0,-1)];
    for (const {input,expected} of cases)
      assert.equal(readCase(problem.slug,JSON.stringify(input)).expected,expected,problem.slug);
  }
  for (const [slug,input] of [
    ['cache-span',{files:[0],limit:0}], ['repair-shifts',{pay:[1,2],rest:[0]}],
    ['village-signal',{sites:[4,2],radius:2}], ['upload-credits',{fees:[2],credits:2}],
    ['station-express',{express:[0,2]}], ['drone-loop',{moves:'ENX'}],
  ]) assert.ok(readCase(slug,JSON.stringify(input)).error,slug);
});

test('every track links to a lesson and diagrams follow custom examples without stale state', () => {
  for (const track of allTracks) {
    const entry = trackExamples[track.title];
    assert.ok(track.lesson || (entry && track.problemSlugs.includes(entry)),track.title);
  }
  for (const slug of Object.keys(patternLessons)) {
    const { input, expected } = getLocalProblem(slug).testCases[0];
    const copy = structuredClone(input);
    const frames = referenceFrames(slug,input);
    assert.deepEqual(input,copy,slug);
    assert.ok(frames[1].scene,slug);
    const result = frames.at(-1).lists[0].values.map(value => JSON.parse(value));
    assert.deepEqual(result, Array.isArray(expected) ? expected : [expected],slug);
    for (let i=1; i<frames.length-1; i++) {
      const frame = frames[i];
      assert.ok(frame.scene && frame.detail,slug);
      assert.equal(prediction(slug,frames,i-1).answer,String(frame.stats[0][1]),slug);
    }
  }
  const dp = referenceFrames('repair-shifts',{pay:[5,9],rest:[1,0]});
  assert.deepEqual(dp[1].scene.values,[null,9,0]);
  assert.deepEqual(dp[2].scene.values,[9,9,0]);
  const cycle = referenceFrames('station-express',{express:[0,0,1]});
  assert.deepEqual(cycle.at(-1).scene.dist,[0,1,2]);
  const chain = referenceFrames('reverse-linked-list',{values:[1,2,3]});
  assert.deepEqual(chain[2].scene.prefix,[2,1]);
  assert.deepEqual(chain[2].scene.rest,[3]);
});

test('the next action advances from a walkthrough to code, prediction, debugging and a changed requirement', () => {
  const step = flags => learningPlan([{
    slug:'cache-span', flags, record:{}, nextPath:'/studio/learn/cache-span',
  }]).queue[0];
  assert.equal(step([true,false,false,false,false]).url, '/problems/cache-span');
  assert.equal(step([true,false,true,false,false]).label, 'Predict the next step');
  assert.equal(step([true,true,true,false,false]).url, '/studio/break/cache-span');
  assert.equal(step([true,true,true,true,false]).url, '/studio/change/cache-span');
});

test('each applied variation highlights its actual selection and describes the decision', () => {
  for (const p of appliedPractice.filter(p => p.mode)) {
    const frames = referenceFrames(p.slug,{nums:[4,2,7,3]});
    for (const {scene,detail} of frames.slice(1,-1)) {
      assert.ok(scene.left >= 0 && scene.left <= scene.right && scene.right < 4,p.slug);
      assert.ok(detail && detail !== p.hints[0],p.slug);
      if (p.mode === 'windows') assert.equal(scene.right - scene.left,1);
      if (p.mode === 'loss') assert.ok(Number.isInteger(scene.removed));
    }
  }
});
