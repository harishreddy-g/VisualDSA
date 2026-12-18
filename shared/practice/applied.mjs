import { metrics } from './metrics.mjs';
import { pythonStarter } from './starters.mjs';

const tasks = [
  ['', '', 'Return the score of nums.', 'Evaluate the complete sequence once.'],
  ['stream', 'Prefix total', 'Return the sum of scores of all nonempty prefixes.', 'Append one value per round.'],
  [
    'loss',
    'One removal',
    'Remove exactly one index and minimize the remaining score. Return that minimum, or zero for a singleton.',
    'Try each position, preserving order.',
  ],
  [
    'windows',
    'Window total',
    'Sum the scores of all consecutive windows of length ceil(n / 2), where n is the input length.',
    'Move the window one position at a time.',
  ],
  [
    'divide',
    'Cut imbalance',
    'Consider every split into two nonempty pieces. Return the sum of absolute score differences across all such boundaries, or zero for a singleton.',
    'Compare the prefix and suffix on opposite sides of each cut.',
  ],
  [
    'intervals',
    'Interval census',
    'Count the nonempty contiguous intervals whose score is a multiple of three (including zero).',
    'Enumerate start and end indices and test each interval.',
  ],
  [
    'bundles',
    'Batch pricing',
    'Partition into contiguous nonempty batches. Each costs 3 plus its score. Return the minimum total cost.',
    'Let dp[end] be the minimum cost to cover the first end values. Try every last batch.',
  ],
  [
    'segments',
    'Two segments',
    'Choose two nonempty nonoverlapping contiguous segments. Gaps are allowed. Maximize the sum of their weighted scores. A weighted score is the score times segment length. Return zero for a singleton.',
    'Keep the best segment ending before each possible start of the second segment.',
  ],
];
const index = new Map();
const examples = [
  [2, 3, 1, 4, 2],
  [0, 0, 0],
  [7, 1, 6, 0, 11, 3],
  [31],
  [1, 1],
  [2, 0, 2, 0],
  [31, 30, 29, 28],
  [0, 1, 2, 4, 8, 16],
  [8, 7, 6, 5, 4, 2, 8, 7, 6, 5, 4, 2],
  [0],
  [1, 2, 3],
  [2, 1, 0, 3, 1],
];
export function evaluateApplied(slug, nums, step) {
  if (
    !Array.isArray(nums) ||
    !nums.length ||
    nums.length > 12 ||
    !nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 31)
  )
    throw Error('Expected 1–12 integers from 0 to 31.');
  const { mode, score } = index.get(slug);
  const n = nums.length;
  const cuts = nums.slice(1).map((_, i) => i + 1);
  if (!mode) {
    if (step) cuts.forEach(i => step('Preview the first ' + i + ' values',
      {score:score(nums.slice(0,i))}, {left:0,right:i-1}));
    const value = score(nums);
    step?.('Score the full input', {score:value}, {left:0,right:n-1});
    return value;
  }
  if (mode === 'stream' || mode === 'windows') {
    let running = 0;
    const width = mode === 'windows' ? Math.ceil(n/2) : 1;
    for (let right = width-1; right < n; right++) {
      const left = mode === 'windows' ? right-width+1 : 0;
      const value = score(nums.slice(left,right+1));
      running += value;
      step?.('Include index ' + right, {score:value, total:running}, {left,right,
        detail:'Score only the highlighted values. Add ' + value + ' to the previous total of ' + (running-value) + '.'});
    }
    return running;
  }
  if (mode === 'loss') {
    if (n === 1) return 0;
    let minimum = Infinity;
    for (let removed=0; removed<n; removed++) {
      const value = score(nums.filter((_,i) => i !== removed));
      minimum = Math.min(minimum,value);
      step?.('Omit index ' + removed, {score:value, minimum}, {left:0,right:n-1,removed,
        detail:'Remove just the crossed-out value. Restore it before trying the next removal.'});
    }
    return minimum;
  }
  if (mode === 'divide') {
    let running = 0;
    for (const i of cuts) {
      const a = score(nums.slice(0,i)), b = score(nums.slice(i));
      step?.('Split before index ' + i, {score:a}, {left:0,right:i-1,detail:'Score the left side first. Each side starts at its own index zero.'});
      running += Math.abs(a-b);
      step?.('Compare both sides', {score:b,total:running}, {left:i,right:n-1,
        detail:'The absolute difference between ' + a + ' and ' + b + ' adds ' + Math.abs(a-b) + ' to the total.'});
    }
    return running;
  }
  const best = [0];
  let result = 0;
  for (let end = 1; end <= n; end++) {
    best[end] = mode === 'bundles' ? Infinity : best[end - 1];
    for (let start = 0; start < end; start++) {
      const value = score(nums.slice(start, end));
      if (mode === 'bundles') best[end] = Math.min(best[end], best[start] + 3 + value);
      if (mode === 'intervals' && value % 3 === 0) result++;
      if (mode === 'segments') {
        const weighted = value * (end - start);
        if (start) result = Math.max(result, best[start] + weighted);
        best[end] = Math.max(best[end], weighted);
      }
      step?.('Consider indices ' + start + ' through ' + (end - 1), {
        score: value,
        ...(mode !== 'intervals' && { best }),
        ...(mode !== 'bundles' && { result }),
      }, {
        left:start, right:end-1,
        detail:mode === 'intervals'
          ? (value % 3 === 0 ? 'This score is divisible by three. Count this interval.' : 'Skip this interval. Its score leaves a remainder of ' + value%3 + '.')
          : mode === 'bundles'
            ? 'Combine the earlier cost of ' + best[start] + ' with the new batch fee of 3 and its score of ' + value + '. Keep the cheapest way to cover ' + end + ' items.'
            : start ? 'Pair this weighted score of ' + value*(end-start) + ' with the best single segment before index ' + start + ', worth ' + best[start] + '.'
            : 'This segment begins at zero, leaving no room for an earlier segment. Save its weighted score as a candidate for later.',
      });
    }
  }
  return mode === 'bundles' ? best[n] : result;
}
// Include a worked first example without relying on a model or exposing grading inputs.
function explain(slug, nums) {
  const { mode, score } = index.get(slug);
  const states = [];
  evaluateApplied(slug, nums, (_, state) => states.push(state));
  const scores = states.map((s) => s.score);
  if (!mode)
    return (
      'Starting at the first element, the scores of successively longer prefixes are ' +
      scores.join(', ') +
      '. Only the last score is returned.'
    );
  if (mode === 'stream' || mode === 'windows') {
    return 'The ' + (mode === 'stream' ? 'prefix' : 'window') + ' scores add up to ' + scores.join(' + ') + '.';
  }
  if (mode === 'loss') return 'Removing each position in turn gives ' + scores.join(', ') + '. Take the smallest.';
  if (mode === 'divide') {
    const differences = scores.flatMap((v, i) => (i % 2 ? [Math.abs(v - scores[i - 1])] : []));
    return 'The differences at successive cuts add up to ' + differences.join(' + ') + '.';
  }
  if (mode === 'intervals') {
    return (
      'Check all ' +
      scores.length +
      ' intervals. The scores that qualify, counting repeats, are ' +
      (scores.filter((x) => x % 3 === 0).join(', ') || 'none') +
      '.'
    );
  }
  if (mode === 'bundles')
    return (
      'The minimum costs to cover prefixes of length 1 through ' +
      nums.length +
      ' are ' +
      states.at(-1).best.slice(1).join(', ') +
      '.'
    );
  let best = -1,
    example;
  for (let a = 0; a < nums.length; a++)
    for (let b = a + 1; b < nums.length; b++)
      for (let c = b; c < nums.length; c++)
        for (let d = c + 1; d <= nums.length; d++) {
          const left = nums.slice(a, b),
            right = nums.slice(c, d);
          const x = score(left) * left.length,
            y = score(right) * right.length;
          if (x + y > best) {
            best = x + y;
            example =
              'An optimal choice is [' +
              left +
              '] and [' +
              right +
              '] with weighted scores ' +
              x +
              ' and ' +
              y +
              '.';
          }
        }
  return example;
}

export const appliedPractice = [];
// Keep the compact exploratory oracle separate from online grading. In counting
// exercises even the largest answer must fit the native signed int signature.
export function gradingLimit(key, track, mode) {
  if (mode) return 12;
  if (key === 'jump-ways') return 32;
  if (track === 'Recursion & Backtracking') return 20;
  if (key === 'wait-time') return 10000;
  return 20000;
}
export const appliedTracks = Object.keys(metrics).map((track) => ({
  id: track.toLowerCase().replace(/[^a-z]+/g, '-'),
  title: track,
  tags: [track],
  description: 'Start with the core exercises, then combine them with windows, partitions and more.',
  problemSlugs: [],
}));
for (const [level, [mode, label, task, tip]] of tasks.entries()) {
  for (const [track, items] of Object.entries(metrics)) {
    for (const [key, name, rule, hint, score] of items) {
      const slug = mode ? mode + '-' + key : key;
      const maxLength = gradingLimit(key,track,mode);
      const functionName = slug.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      index.set(slug, { mode, score });
      appliedTracks.find((t) => t.title === track).problemSlugs.push(slug);
      const publicCases = examples
        .slice(0, 3)
        .map((nums) => ({ input: { nums }, expected: evaluateApplied(slug, nums) }));
      appliedPractice.push({
        slug,
        track,
        functionName,
        parameters: ['nums'],
        applied: true, mode, maxLength,
        baseSlug: key,
        pattern: name,
        title: mode ? name + ' · ' + label : name,
        difficulty:
          level >= 6 || (level >= 4 && track === 'Recursion & Backtracking')
            ? 'Hard'
            : level || ['Advanced Graphs', 'Recursion & Backtracking'].includes(track)
              ? 'Medium'
              : 'Easy',
        tags: [track, ...(level >= 6 ? ['Dynamic Programming'] : level === 3 ? ['Sliding Window'] : [])],
        description: mode
          ? task + ' ' + (rule.startsWith('the ') ? 'A sequence scores ' + rule : rule + '. This value is the score') +
            '. Evaluate each piece independently, indexing it from zero.'
          : (rule.startsWith('the ') ? 'Given nums, return ' + rule : rule) + '.',
        constraints: ['1 ≤ nums.length ≤ ' + maxLength, '0 ≤ nums[i] ≤ 31, integers only'],
        hints: mode ? [hint, tip] : [hint],
        order: 300 + appliedPractice.length,
        publicCases,
        examples: publicCases.map(({ input, expected }, i) => ({
          input: 'nums = ' + JSON.stringify(input.nums),
          output: String(expected),
          ...(i === 0 && { explanation: explain(slug, input.nums) }),
        })),
        starterCode: {
          JavaScript: 'function ' + functionName + '(nums) {\n  // Write your solution here.\n}\n',
          Python: pythonStarter(functionName, ['nums']),
        },
      });
    }
  }
}
export function appliedCases(slug, random) {
  const inputs = [
    ...examples.slice(0, 10),
    ...Array.from({ length: 2 }, (_, i) => Array.from({ length: 9 + i }, () => Math.floor(random() * 32))),
  ];
  return inputs.map((nums) => ({ input: { nums }, expected: evaluateApplied(slug, nums) }));
}
