import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLocalProblem, mergeProblemData, problemBank, roadmapTracks } from '../client/src/data/problemBank.js';
import { expandedPractice, practiceCasesFromArguments } from '../shared/practice/catalog.mjs';
import { getPracticeStarters } from '../shared/practice/starters.mjs';
import { expandedGradingCases } from '../server/src/utils/expandedGradingCases.js';

test('every roadmap track has ten new exercises with starter code and private grading cases', () => {
  assert.equal(expandedPractice.length, 120);
  assert.equal(new Set(problemBank.map(({ slug }) => slug)).size, problemBank.length);
  assert.equal(new Set(expandedPractice.map(({ functionName }) => functionName)).size, expandedPractice.length);
  for (const track of roadmapTracks) {
    const additions = expandedPractice.filter((exercise) => exercise.track === track.title);
    assert.equal(additions.length, 10, track.title);
    for (const exercise of additions) {
      const { slug, parameters, publicCases, functionName } = exercise;
      assert.ok(track.problemSlugs.includes(slug), slug);
      assert.equal(exercise.examples.length, publicCases.length, slug);
      assert.match(exercise.starterCode.Python, new RegExp(`^def ${functionName}\\(`));
      assert.match(exercise.starterCode.JavaScript, new RegExp(`^function ${functionName}\\(`));
      assert.deepEqual(getLocalProblem(slug).testCases, publicCases, slug);
      const extras = expandedGradingCases[slug];
      assert.ok(extras.length && extras.every(([args]) => args.length === parameters.length), slug);
      const grading = practiceCasesFromArguments(parameters, extras);
      assert.ok(grading.every(({ input }) => !publicCases.some((entry) => JSON.stringify(entry.input) === JSON.stringify(input))), slug);
    }
  }
});

test('an older saved problem exposes Python without replacing its JavaScript starter or offline cases', () => {
  const legacy = {
    slug: 'maximum-subarray',
    functionName: 'maxSubArray',
    starterCode: new Map([['JavaScript', 'function maxSubArray(nums) {}']]),
  };
  const starters = getPracticeStarters(legacy);
  assert.equal(starters.JavaScript, legacy.starterCode.get('JavaScript'));
  assert.match(starters.Python, /^def maxSubArray\(nums\):/);
  const merged = mergeProblemData({ ...legacy, starterCode: starters, runnerLanguages: ['JavaScript', 'Python'] });
  assert.equal(merged.starterCode.Python, starters.Python);
  assert.equal(merged.starterCode.JavaScript, getLocalProblem(legacy.slug).starterCode.JavaScript);
  assert.deepEqual(merged.testCases, getLocalProblem(legacy.slug).testCases);
});
