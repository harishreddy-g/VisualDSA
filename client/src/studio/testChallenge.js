import { readCase } from './challenges.js';
import { generatedCases } from './explore.js';

const key = JSON.stringify;
const same = (a, b) => key(a) === key(b);
const size = value => typeof value === 'number' ? value : value.length;

// Each mutant runs the public reference with one incorrect decision. Skip an
// input mutation if it would violate the problem's domain (e.g. an unsorted BST).
function* mutations(slug, seed) {
  const change = (name, hint, rewrite) => ({
    hint,
    run(test) {
      const value = rewrite(test.input[name]);
      const changed = readCase(slug, key({ ...test.input, [name]: value }));
      return changed.error ? test.expected : changed.expected;
    },
  });
  if (slug === 'evaluate-postfix-expression') {
    yield change('tokens', 'It loses negative signs on operands.', a => a.map(v => typeof v === 'number' ? Math.abs(v) : v));
    yield change('tokens', 'It treats a zero operand as a missing value.', a => a.map(v => v === 0 ? 1 : v));
    yield change('tokens', 'It adds when it should subtract.', a => a.map(v => v === '-' ? '+' : v));
  }
  if (slug === 'binary-search') {
    yield {
      hint: 'This search gives up with one candidate left.',
      run({ input: { nums, target } }) {
        let lo = 0, hi = nums.length - 1;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (nums[mid] === target) return mid;
          if (nums[mid] < target) lo = mid + 1;
          else hi = mid - 1;
        }
        return -1;
      },
    };
  }
  if (slug === 'two-sum') {
    yield {
      hint: 'This version can use a single item twice.',
      run({ input: { nums, target }, expected }) {
        const i = nums.findIndex(x => x * 2 === target);
        return i === -1 ? expected : [i, i];
      },
    };
  }
  for (const [name, sample] of Object.entries(seed.input)) {
    if (Number.isInteger(sample)) {
      yield change(name, 'It ignores a change to ' + name + ' and reuses the initial value.', () => sample);
      yield change(name, 'It mishandles a negative ' + name + '.', Math.abs);
      yield change(name, 'It rounds odd values of ' + name + ' down to an even number.', n => n - (n % 2));
      continue;
    }
    if (typeof sample !== 'string' && !Array.isArray(sample)) continue;
    const pack = xs => typeof sample === 'string' ? xs.join('') : xs;
    yield change(name, 'It stops before the final item in ' + name + '.', a => a.slice(0, -1));
    yield change(name, 'It starts at position one in ' + name + '.', a => a.slice(1));
    yield change(name, 'It throws away repeated items in ' + name + '.', a => pack([...new Set(a)]));
    yield change(name, 'It reads ' + name + ' in the opposite order.', a => pack([...a].reverse()));
    yield change(name, 'It mistakenly sorts ' + name + ' before processing it.', a => pack([...a].sort()));
  }
  const shape = input => Object.values(input).map(v => typeof v === 'number' ? '#' : size(v));
  yield {
    hint: 'A cache confuses inputs with the same lengths as the starting example.',
    run: test => same(shape(seed.input), shape(test.input)) ? seed.expected : test.expected,
  };
  yield {
    hint: 'This version always returns the starting example’s answer.',
    run: () => seed.expected,
  };
  // Bounded buffers and incorrect minimum sizes are independent failure modes.
  for (const [name, sample] of Object.entries(seed.input)) {
    if (typeof sample !== 'number' && !Array.isArray(sample) && typeof sample !== 'string') continue;
    for (const limit of [0, 1, 2, 3, 4, 5, 8, 10]) {
      const field = typeof sample === 'number' ? name : 'the length of ' + name;
      const small = size(sample) > limit;
      yield {
        hint: 'It rejects inputs where ' + field + (small ? ' is at most ' : ' exceeds ') + limit + '.',
        run(test) {
          const outOfRange = small ? size(test.input[name]) <= limit : size(test.input[name]) > limit;
          return outOfRange ? { error: 'Out of range' } : test.expected;
        },
      };
    }
  }
}

export function buildChallenge(slug) {
  const tests = generatedCases(slug, () => 0.42);
  // Keep bugs that demonstrably pass the starter and fail another valid input.
  // Different failure sets force the learner to look beyond one example.
  let best = null;
  for (const seed of tests) {
    const seen = new Set();
    const bugs = [];
    for (const bug of mutations(slug, seed)) {
      if (!same(bug.run(seed), seed.expected)) continue;
      const misses = tests.map(t => !same(bug.run(t), t.expected));
      if (!misses.includes(true) || seen.has(key(misses))) continue;
      seen.add(key(misses));
      bugs.push(bug);
      if (bugs.length === 3) return { seed, bugs };
    }
    if (!best || best.bugs.length < bugs.length) best = { seed, bugs };
  }
  return best;
}

export function scoreTests(bugs, suite) {
  return bugs.map(bug => {
    for (const [index, test] of suite.entries()) {
      const actual = bug.run(test);
      if (!same(actual, test.expected)) return { index, actual };
    }
    return null;
  });
}
