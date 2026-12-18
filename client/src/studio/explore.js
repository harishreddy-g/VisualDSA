import { appliedCases } from '../../../shared/practice/applied.mjs';
import { followups } from './followups.js';
import { practiceCases, readCase, variants, variationTests } from './challenges.js';
import { getLocalProblem } from '../data/problemBank.js';

const key = (x) => JSON.stringify(x);
function* changes(value, shrink, random) {
  if (Array.isArray(value) || typeof value === 'string') {
    const text = typeof value === 'string';
    const join = (xs) => (text ? xs.join('') : xs);
    const xs = [...value];
    if (!shrink) {
      yield join([...xs].reverse());
      if (xs.length) yield join([...xs, xs[0]]);
      if (text) yield value + 'a';
      if (xs.length > 1) yield join([...xs.slice(1), xs[0]]);
    }
    for (let i = 0; i < xs.length; i++) {
      yield join(xs.filter((_, j) => i !== j));
      if (text) {
        if (!shrink) yield value.slice(0, i) + 'abz0'[Math.floor(random() * 4)] + value.slice(i + 1);
      } else {
        for (const x of changes(xs[i], shrink, random)) yield xs.with(i, x);
      }
    }
  } else if (typeof value === 'number') {
    for (const x of [0, 1, -1, Math.trunc(value / 2), value - 1, value + 1, Math.floor(random() * 17) - 8]) {
      if (x !== value && (!shrink || Math.abs(x) < Math.abs(value))) yield x;
    }
  } else if (typeof value === 'boolean' && !shrink) yield !value;
}

// Mutate public inputs only. The same bounded reference that drives the
// walkthrough rejects mutations that violate the exercise's preconditions.
function neighbors(slug, inputs, shrink, random) {
  const seen = new Set(inputs.map(key));
  const tests = [];
  for (const input of inputs) {
    let budget = 100;
    for (const [name, value] of Object.entries(input)) {
      for (const v of changes(value, shrink, random)) {
        if (--budget < 0) break;
        const raw = key({ ...input, [name]: v });
        if (seen.has(raw)) continue;
        seen.add(raw);
        const test = readCase(slug, raw);
        if (!test.error && raw.length < 1000) tests.push(test);
      }
    }
  }
  return tests;
}

export function generatedCases(slug, random = Math.random) {
  if (getLocalProblem(slug)?.applied) return appliedCases(slug,random);
  const base = practiceCases(slug);
  const extra = neighbors(
    slug,
    base.map((t) => t.input),
    false,
    random,
  );
  for (let i = extra.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [extra[i], extra[j]] = [extra[j], extra[i]];
  }
  return [...base, ...extra].slice(0, 12);
}

export function simplerCases(slug, input) {
  return neighbors(slug, [input], true, Math.random)
    .sort((a, b) => key(a.input).length - key(b.input).length)
    .slice(0, 12);
}

// An answer checker is a different contract: distinguish a correct proposed
// result from a near miss, including empty results and repeated values.
function wrong(value) {
  if (Array.isArray(value)) return value.length ? value.slice(0, -1) : null;
  if (typeof value === 'boolean') return !value;
  if (typeof value === 'string') return value + 'a';
  return value === null ? 0 : value + 1;
}

export function challengesFor(slug) {
  if (variants[slug]) return variants[slug];
  const [task, evaluate] = followups[slug] || [
    'Add the number of distinct input values to your original answer.',
    ({nums}, expected) => expected + new Set(nums).size,
  ];
  return [
    { title: 'Change the requirement', task, evaluate, followup: true },
    {
      title: 'Build an answer checker',
      task:
        'Solve ' +
        getLocalProblem(slug).title +
        ' and return true only if the proposed answer matches the required output exactly. Preserve order and duplicates.',
      verify: true,
    },
  ];
}

export function adaptationCases(slug, item, retest, language) {
  const compiled = !['JavaScript', 'Python'].includes(language);
  if (item.followup) {
    const tests = generatedCases(slug, () => 0.42);
    if (slug === 'longest-common-prefix') tests.unshift(readCase(slug, '{"strs":["action","reaction","motion"]}'));
    const value = (t) => item.evaluate(t.input, t.expected);
    const different = tests.findIndex((t) => value(t) !== value(tests[0]));
    if (different > 1) tests.splice(1, 0, ...tests.splice(different, 1));
    const split = Math.max(3, Math.ceil(tests.length / 2));
    return (retest ? tests.slice(split).concat(tests.slice(0, 2)) : tests.slice(0, split)).map(
      ({ input, expected }) => ({ input, expected: item.evaluate(input, expected) }),
    );
  }
  if (!item.verify) {
    const tests = variationTests(item, retest);
    if (!compiled) return tests;
    const inputs = retest
      ? Array.from(new Map(tests.flatMap((t) => t.input.data).map((x) => [key(x), x])).values())
      : item.cases;
    return inputs.map((input) => ({ input, expected: item.evaluate(input) }));
  }
  const tests = generatedCases(slug);
  const chosen = retest ? tests.slice(-6) : tests.slice(0, 4);
  return chosen.flatMap(({ input, expected }, i) => {
    const alternative =
      wrong(expected) ?? tests.find((x) => Array.isArray(x.expected) && x.expected.length)?.expected ?? [];
    const candidates =
      key(expected) === key(alternative) ? [expected] : i % 2 ? [alternative, expected] : [expected, alternative];
    return candidates.map((candidate) => ({
      input: { ...input, candidate },
      expected: key(candidate) === key(expected),
    }));
  });
}

export function faultChallenge(slug) {
  const tests = generatedCases(slug, () => 0.35);
  // An incomplete cache key is a common error when reusing previous results.
  const shape = (input) =>
    Object.values(input).map((v) => (Array.isArray(v) || typeof v === 'string' ? v.length : typeof v));
  for (const a of tests) {
    const b = tests.find(
      (t) => key(shape(a.input)) === key(shape(t.input)) && key(t.expected) !== key(a.expected),
    );
    if (b)
      return {
        a,
        b,
        rule: 'This cache only checks the lengths of arrays and strings. It ignores their contents and all scalar values.',
        matches: (x) => key(shape(x)) === key(shape(a.input)),
      };
  }
  const a = tests[0],
    b = tests.find((t) => key(t.expected) !== key(a.expected));
  return {
    a,
    b,
    rule: 'The function stores one cached result per problem and forgets to check which arguments were used.',
    matches: () => true,
  };
}
