import { confirmReplayEdit } from '../../shared/replayEdit.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discoverRuntimes, evaluateSubmission } from '../src/utils/judge.js';
import { problems } from '../src/utils/seed.js';
import { compiled, nativeStarter } from '../../shared/practice/signatures.mjs';

const endpoint = process.env.VISUALDSA_TEST_PISTON_URL;
test('real sandbox replays, timings and variations', { skip: !endpoint, timeout: 180000 }, async (t) => {
  process.env.PISTON_EXECUTE_URL = endpoint;
  await discoverRuntimes();
  const problem = problems.find((p) => p.slug === 'binary-search');
  const probes = [{ input: { nums: [1, 2, 3], target: 3 }, expected: 2 }];
  await t.test('JavaScript process benchmark', async () => {
    const result = await evaluateSubmission({
      language: 'JavaScript',
      problem,
      probes,
      measure: true,
      code: 'function search(nums, target) { return nums.indexOf(target); }',
    });
    assert.equal(result.status, 'Accepted', JSON.stringify(result));
    assert.ok(result.results[0].durationMs >= 0 && result.memoryBytes > 0, JSON.stringify(result));
  });
  for (const language of ['Python', ...compiled])
    await t.test(language, async () => {
      const code =
        language === 'Python'
          ? 'def search(nums, target):\n    for i in range(3):\n        if nums[i]==target: return i\n    return -1'
          : nativeStarter(problem, language).replace(
              'return 0;',
              'for(int i=0;i<3;i++){\n            if(nums[i]==target) return i;\n        }\n        return -1;',
            );
      const run = (opts) => evaluateSubmission({ language, problem, code, probes, ...opts });
      const original = await run({ measure: true });
      assert.equal(original.status, 'Accepted', JSON.stringify(original));
      assert.ok(original.results[0].durationMs >= 0 && original.memoryBytes > 0, JSON.stringify(original));
      const trace = await run({ trace: true });
      assert.equal(trace.status, 'Accepted', JSON.stringify(trace));
      assert.ok(
        trace.results[0].frames.some((f) => f.values.i === '2' && f.values.target === '3'),
        JSON.stringify(trace),
      );
      const frames = trace.results[0].frames;
      const step = frames.findIndex((frame) => frame.values.i === '0');
      assert.ok(step > 0 && frames[step].editable.includes('target'), JSON.stringify(frames));
      const edit = { step, name: 'target', value: 1 };
      const branch = await run({ trace: true, edit });
      assert.equal(branch.results?.[0]?.actual, 0, JSON.stringify(branch));
      assert.ok(confirmReplayEdit(frames, branch.results[0].frames, edit), JSON.stringify(branch));
      assert.equal(trace.results[0].actual, 2);
      const adapt = await run({ adaptation: { index: 0 }, code: code.replace('search', 'adapt') });
      assert.equal(adapt.status, 'Accepted', JSON.stringify(adapt));
      const checker = problems.find((p) => p.slug === 'first-unique-index');
      const checkCode =
        language === 'Python'
          ? 'def adapt(s,candidate): return candidate==1'
          : nativeStarter({ ...checker, adaptation: { index: 1 } }, language).replace(
              'return false;',
              'return candidate==1;',
            );
      const check = await run({
        problem: checker,
        adaptation: { index: 1 },
        code: checkCode,
        probes: [{ input: { s: 'aba', candidate: 1 }, expected: true }],
      });
      assert.equal(check.status, 'Accepted', JSON.stringify(check));
    });
});

test('applied exercise grading and recursive replay', { skip: !endpoint, timeout: 120000 }, async (t) => {
  process.env.PISTON_EXECUTE_URL = endpoint;
  await discoverRuntimes();
  const problem = problems.find((p) => p.slug === 'xor-fold');
  const probes = [problem.publicCases[0]];
  const body = {
    Java: 'if(nums.length==0) return 0;\nreturn nums[0] ^ xorFold(Arrays.copyOfRange(nums,1,nums.length));',
    C: 'if(numsSize==0) return 0;\nreturn nums[0] ^ xorFold(nums+1,numsSize-1);',
    'C++': 'if(nums.empty()) return 0;\nint v=nums.back();\nnums.pop_back();\nreturn v ^ xorFold(nums);',
    'C#': 'if(nums.Length==0) return 0;\nreturn nums[0] ^ xorFold(nums.Skip(1).ToArray());',
  };
  for (const language of problem.languages)
    await t.test(language, async () => {
      const code =
        language === 'JavaScript'
          ? 'function xorFold(nums){return nums.length ? nums[0]^xorFold(nums.slice(1)) : 0;}'
          : language === 'Python'
            ? 'def xorFold(nums):\n    if not nums: return 0\n    return nums[0]^xorFold(nums[1:])'
            : problem.starterCode[language].replace('return 0;', body[language]);
      const graded = await evaluateSubmission({ problem, language, code, submit: true });
      assert.equal(graded.status, 'Accepted', JSON.stringify(graded));
      if (language === 'JavaScript') return; // JavaScript traces run in the browser worker.
      const result = await evaluateSubmission({ problem, language, code, trace: true, probes });
      assert.equal(result.status, 'Accepted', JSON.stringify(result));
      assert.ok(
        result.results[0].frames.some((f) => f.depth >= 3),
        JSON.stringify(result),
      );
    });
});
