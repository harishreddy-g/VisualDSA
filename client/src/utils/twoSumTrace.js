import { twoSumLimit, twoSumMaxLength } from '../../../shared/twoSum.mjs';

function readInteger(text) {
  return /^[+-]?\d+$/.test(text.trim()) && Math.abs(Number(text)) <= twoSumLimit ? Number(text) : null;
}

export function parseTwoSumInput(numbers, target, maxLength = twoSumMaxLength) {
  const nums = numbers.split(',').map(readInteger);
  if (nums.length < 2 || nums.length > maxLength || nums.includes(null)) {
    return { error: `Enter 2–${maxLength.toLocaleString()} comma-separated integers between −10⁹ and 10⁹.` };
  }
  const parsedTarget = readInteger(target);
  if (parsedTarget === null) return { error: 'Enter an integer target between −10⁹ and 10⁹.' };
  return { input: { nums, target: parsedTarget } };
}

export function buildTwoSumCase(numbers, target) {
  const { input, error } = parseTwoSumInput(numbers, target);
  if (error) return { error };

  const seen = new Map();
  let expected;
  for (const [index, value] of input.nums.entries()) {
    const match = seen.get(input.target - value);
    if (match) {
      if (expected || match.count > 1) return { error: 'Choose a target with exactly one pair of indices.' };
      expected = [match.index, index];
    }
    seen.set(value, { index, count: (seen.get(value)?.count ?? 0) + 1 });
  }
  if (!expected) return { error: 'No pair adds up to this target. Choose a target with one matching pair.' };
  return { testCase: { input, expected } };
}

export function traceTwoSum({ nums, target }) {
  const seen = new Map();
  const steps = [{ line: 0, index: -1, entries: [], phase: 'ready' }];

  for (const [index, value] of nums.entries()) {
    const complement = target - value;
    const match = seen.get(complement);
    const lookup = { index, value, complement, match, entries: [...seen], phase: 'lookup', line: 3 };
    steps.push(lookup);
    if (match !== undefined) {
      steps.push({ ...lookup, phase: 'found', line: 4, pair: [match, index] });
      return steps;
    }

    const replaced = seen.has(value);
    seen.set(value, index);
    steps.push({ ...lookup, entries: [...seen], phase: 'store', line: 5, replaced });
  }

  steps.push({ line: 6, index: nums.length, entries: [...seen], phase: 'missing' });
  return steps;
}
