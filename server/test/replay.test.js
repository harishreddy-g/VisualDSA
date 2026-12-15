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
      language: 'JavaScript', problem, probes, measure: true,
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
