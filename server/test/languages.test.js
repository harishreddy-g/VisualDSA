import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoverRuntimes, evaluateSubmission, getRunnerLanguages } from '../src/utils/judge.js';
import { problems } from '../src/utils/seed.js';
import { getPracticeStarters } from '../../shared/practice/starters.mjs';
import { languages } from '../../shared/practice/signatures.mjs';

const endpoint = process.env.VISUALDSA_TEST_PISTON_URL;
test('Piston runs all six languages, rejects bugs and handles compilation errors', {
  skip: endpoint ? false : 'Set VISUALDSA_TEST_PISTON_URL to a local Piston execute endpoint.',
  timeout: 180000,
}, async t => {
  process.env.PISTON_EXECUTE_URL = endpoint;
  await discoverRuntimes();
  const problem = problems.find(p => p.slug === 'binary-search');
  assert.deepEqual(getRunnerLanguages(problem), languages);
  const starters = getPracticeStarters(problem);
  for (const language of languages) await t.test(language, async () => {
    const len = { Java:'nums.length', C:'numsSize', 'C#':'nums.Length', 'C++':'nums.size()' }[language];
    const correct = language === 'JavaScript' ? 'function search(nums, target) { return nums.indexOf(target); }'
      : language === 'Python' ? 'def search(nums, target): return nums.index(target) if target in nums else -1'
      : starters[language].replace('return 0;', 'for (int i=0;i<' + len + ';i++) if (nums[i]==target) return i; return -1;');
    const run = (code, submit) => evaluateSubmission({ language, code, problem, submit });
    const accepted = await run(correct, true);
    assert.equal(accepted.status, 'Accepted', accepted.diagnostic);
    assert.deepEqual(accepted.results, []);
    if (language === 'JavaScript') {
      const skipped = await run(`function search(nums, target) {
        let low = 0, high = nums.length - 1;
        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          if (nums[mid] === target) return mid;
          if (nums[mid] < target) low = mid + 2;
          else high = mid - 1;
        }
        return -1;
      }`, true);
      assert.equal(skipped.status, 'Wrong Answer');
      assert.deepEqual(skipped.results, []);
    }
    const wrong = await run(starters[language], true);
    assert.equal(wrong.status, 'Wrong Answer');
    assert.deepEqual(wrong.results, []);
    const err = await run('!!! syntax !!!', false);
    assert.equal(err.status, 'Compile Error');
    assert.ok(err.diagnostic);
    const probe = await evaluateSubmission({ language, problem, code: correct, probes: [
      {input: {nums:[42], target:42}, expected:0},
    ] });
    assert.equal(probe.results[0].actual, 0);
    const crash = {
      JavaScript: 'throw new Error("stop")',
      Python: 'raise ValueError("stop")',
      Java: 'throw new IllegalArgumentException("stop");',
      C: 'exit(1);',
      'C++': 'exit(1);',
      'C#': 'throw new Exception("stop");',
    }[language];
    const crashCode = ['JavaScript', 'Python'].includes(language) ? crash : starters[language].replace('return 0;', crash);
    const publicCrash = await run(crashCode, false);
    assert.equal(publicCrash.status, 'Runtime Error');
    assert.ok(publicCrash.results[0]?.error);
    const privateCrash = await run(crashCode, true);
    assert.equal(privateCrash.status, 'Runtime Error');
    assert.deepEqual(privateCrash.results, []);
    assert.equal(privateCrash.diagnostic, undefined);
  });
});

test('native adapters handle vector results, in-place changes, matrices and 64-bit values', {
  skip: endpoint ? false : 'Set VISUALDSA_TEST_PISTON_URL to a local Piston execute endpoint.',
  timeout: 60000,
}, async () => {
  process.env.PISTON_EXECUTE_URL = endpoint;
  await discoverRuntimes();
  const cases = [
    ['C', 'two-sum', 'int* twoSum(int* a,int n,int k,int* len){*len=2;int* r=malloc(2*sizeof(int));for(int i=0;i<n;i++)for(int j=0;j<i;j++)if(a[i]+a[j]==k){r[0]=i;r[1]=j;return r;}return r;}'],
    ['Java', 'reverse-string', 'class Solution {public void reverseString(char[] s){for(int i=0,j=s.length-1;i<j;i++,j--){char t=s[i];s[i]=s[j];s[j]=t;}}}'],
    ['C#', 'find-in-ordered-grid', 'class Solution { public bool findInOrderedGrid(int[][] grid,int t) { foreach(var row in grid) foreach(int v in row) if(v==t)return true; return false; }}'],
    ['C++', 'integer-square-root', '#include <cmath>\nclass Solution {public: int integerSquareRoot(long long n){ return sqrt(n); }};'],
  ];
  for (const [language, slug, code] of cases) {
    const problem = problems.find(p => p.slug === slug);
    const result = await evaluateSubmission({ language, problem, code, submit:true });
    assert.equal(result.status, 'Accepted', slug + ' ' + (result.diagnostic || result.message));
  }
});
