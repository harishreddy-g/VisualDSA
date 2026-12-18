import { evaluateApplied } from '../../../../shared/practice/applied.mjs';
import { recorder, scenarioAnswer } from './scenes.js';
import { drawSteps } from './lessons.js';
import { sequence } from './sequences.js';
import { structures } from './structures.js';
import { graphs, trees, dictionary } from './graphs.js';
import { windows, dynamic } from './windows.js';

const algorithms = {
  Stack: structures,
  Queue: structures,
  'Linked List': structures,
  Graphs: graphs,
  Trees: trees,
  Tries: dictionary,
  'Sliding Window': windows,
  'Dynamic Programming': dynamic,
};
const integer = (x) => Number.isInteger(x) && Math.abs(x) <= 1e9;
const lower = (x) => typeof x === 'string' && /^[a-z]*$/.test(x);
const word = (x) => lower(x) && x.length > 0 && x.length <= 40;
const ascii = (x) => typeof x === 'string' && /^[ -~]*$/.test(x);
const binary = (x) => x === 0 || x === 1;
const distinct = (xs) => new Set(xs).size === xs.length;
const sorted = (xs, strict = false) => xs.every((x, i) => !i || (strict ? xs[i - 1] < x : xs[i - 1] <= x));
const valid = (condition) => {
  if (!condition) throw Error();
};
const tuple = (row, len) => Array.isArray(row) && row.length === len;
const within = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

// Bound the domain before any reference algorithm allocates memory or follows links.
function validate(problem, input) {
  const { slug } = problem;
  const { nums, k, n, s, root, graph, values, target, start, end, grid, maze } = input;
  const inside = (i) => within(i, 0, (n ?? graph.length) - 1);
  for (const [key, x] of Object.entries(input)) {
    const sample = problem.testCases[0].input[key];
    if (typeof sample === 'number') {
      valid(slug === 'integer-square-root' ? within(x, 0, 1e12) : integer(x));
      continue;
    }
    if (typeof sample === 'string') {
      valid(ascii(x) && x.length <= 64);
      if (key === 'path') valid(x.startsWith('/'));
      else if (slug === 'count-digit-decodings') valid(/^\d{1,45}$/.test(x));
      else if (slug === 'equal-after-backspaces') valid(/^[a-z#]*$/.test(x));
      else if (!['reverse-vowel-positions', 'expand-repeated-text'].includes(slug)) valid(lower(x));
      if (key === 'pattern' || key === 'target') valid(x.length);
      continue;
    }
    valid(Array.isArray(x) && x.length <= 40);
    switch (key) {
      case 's':
        valid(x.length && x.every((c) => ascii(c) && c.length === 1));
        break;
      case 'strs':
        valid(x.length && x.every((v) => lower(v) && v.length <= 40));
        break;
      case 'words':
      case 'suffixes':
      case 'roots':
        valid(x.every(word));
        break;
      case 'patterns':
        valid(x.every((v) => ascii(v) && /^[a-z.]{1,24}$/.test(v) && v.split('.').length <= 4));
        break;
      case 'actions':
        valid(x.every((v) => ascii(v) && v.length > 0 && v.length <= 40));
        break;
      case 'signals':
        valid(x.every((v) => typeof v === 'boolean') && sorted(x));
        break;
      case 'root': {
        let slots = 1;
        for (const v of x) {
          valid(slots > 0 && (integer(v) || v === null));
          slots += v === null ? -1 : 1;
        }
        valid(!x.length || x[0] !== null);
        break;
      }
      case 'tokens':
        valid(x.every((v) => integer(v) || ['+', '-', '*'].includes(v)));
        break;
      case 'commands':
        valid(
          x.every(
            (r) =>
              Array.isArray(r) &&
              (slug === 'mutable-prefix-count'
                ? r.length === 2 && ['insert', 'count', 'delete'].includes(r[0]) && word(r[1])
                : r[0] === 'push'
                  ? r.length === 2 && integer(r[1])
                  : r.length === 1 && ['pop', input.capacity ? 'front' : 'min'].includes(r[0])),
          ),
        );
        break;
      case 'rows':
        valid(x.every((r) => tuple(r, 2) && word(r[0]) && integer(r[1])) && distinct(x.map((r) => r[0])));
        break;
      case 'meetings':
      case 'intervals':
        valid(
          x.every((r) => tuple(r, 2) && r.every(integer) && (key === 'meetings' ? r[0] < r[1] : r[0] <= r[1])),
        );
        break;
      case 'edges':
        valid(
          x.every(
            (r) =>
              tuple(r, slug === 'weighted-distance-table' ? 3 : 2) &&
              inside(r[0]) &&
              inside(r[1]) &&
              (r.length === 2 || within(r[2], 0, 10000)),
          ),
        );
        break;
      case 'trust':
        valid(
          x.every((r) => tuple(r, 2) && r.every((v) => within(v, 1, n)) && r[0] !== r[1]) &&
            distinct(x.map(String)),
        );
        break;
      case 'graph':
        valid(
          x.every(
            (r) => Array.isArray(r) && r.length <= 40 && r.every(inside) && (start === undefined || distinct(r)),
          ),
        );
        break;
      case 'matrix':
      case 'grid':
        valid(x.every((r) => Array.isArray(r) && r.length <= 20 && r.length === x[0].length && r.every(integer)));
        if (grid)
          valid(
            x.length &&
              x[0].length &&
              x.flat().every((v) => binary(v) || (slug === 'grid-spread-time' && v === 2)),
          );
        else valid(sorted(x.flat(), true));
        break;
      case 'maze':
        valid(x.length && x.every((row) => ascii(row) && row.length === x[0].length && /^[.#]{1,20}$/.test(row)));
        break;
      case 'entrance':
        valid(tuple(x, 2) && x.every(integer) && maze[x[0]]?.[x[1]] === '.');
        break;
      default:
        valid(x.every(integer));
    }
  }
  if (n !== undefined && slug !== 'integer-square-root')
    valid(within(n, 0, 40) || (slug === 'climbing-stairs' && n <= 45 && n > 0));
  if (start !== undefined) valid(inside(start) && (end === undefined || inside(end)));
  if (input.nextIndices)
    valid(
      [...input.nextIndices, input.head ?? -1, input.headA ?? -1, input.headB ?? -1].every((v) =>
        within(v, -1, input.nextIndices.length - 1),
      ),
    );
  if (input.tickets)
    valid(input.tickets.every((x) => x > 0 && x <= 10000) && within(k, 0, input.tickets.length - 1));
  if (input.students)
    valid(
      input.students.length === input.sandwiches.length && [...input.students, ...input.sandwiches].every(binary),
    );
  if (input.pushed)
    valid(
      distinct(input.pushed) &&
        input.pushed.length === input.popped.length &&
        distinct(input.popped) &&
        input.popped.every((v) => input.pushed.includes(v)),
    );
  if (input.times) valid(sorted(input.times, true) && input.times.every((v) => v >= 0) && input.window >= 0);
  if (input.deck) valid(distinct(input.deck));
  if (input.bits) valid(input.bits.every(binary) && within(k, 0, input.bits.length));
  if (input.heights)
    valid(input.heights.every((x) => Math.abs(x) <= 10000 && (slug === 'minimum-frog-jump-energy' || x >= 0)));
  if (input.prices) valid(input.prices.every((x) => within(x, 0, 10000)));
  if (input.capacity !== undefined) valid(within(input.capacity, 1, 50000));
  if (slug.includes('window') && k !== undefined) valid(within(k, 1, (nums ?? s).length));
  if (
    [
      'sorted-pair-exists',
      'sorted-squares',
      'count-pairs-below-limit',
      'lower-bound-index',
      'upper-bound-index',
      'count-target-occurrences',
    ].includes(slug)
  )
    valid(sorted(nums));
  if (
    slug === 'sorted-squares' ||
    slug === 'maximum-subarray' ||
    slug === 'largest-nonadjacent-sum' ||
    slug === 'maximum-fixed-window-sum'
  )
    valid(nums.every((v) => Math.abs(v) <= 10000));
  switch (slug) {
    case 'single-number': {
      const freq = [...new Set(nums)].map((v) => nums.filter((x) => x === v).length);
      valid(
        freq.filter((c) => c === 1).length === 1 &&
          freq.every((c) => c <= 2) &&
          nums.every((x) => Math.abs(x) <= 30000),
      );
      break;
    }
    case 'valid-anagram':
      valid(s.length && input.t.length);
      break;
    case 'contains-duplicate':
    case 'smallest-mode':
    case 'maximum-subarray':
      valid(nums.length);
      break;
    case 'best-time-to-buy-and-sell-stock':
      valid(input.prices.length);
      break;
    case 'climbing-stairs':
      valid(n > 0);
      break;
    case 'fibonacci-number':
      valid(n <= 30);
      break;
    case 'sorted-array-union':
      valid(sorted(input.a) && sorted(input.b));
      break;
    case 'find-in-rotated-array':
      valid(distinct(nums) && nums.filter((x, i) => x > nums[(i + 1) % nums.length]).length <= 1);
      break;
    case 'mountain-peak-index': {
      const i = nums.indexOf(Math.max(...nums));
      valid(
        i > 0 &&
          i < nums.length - 1 &&
          sorted(nums.slice(0, i + 1), true) &&
          sorted(nums.slice(i).reverse(), true),
      );
      break;
    }
    case 'kth-missing-positive':
      valid(sorted(nums, true) && nums.every((x) => x > 0) && k > 0);
      break;
    case 'minimum-parcel-capacity':
      valid(input.weights.every((x) => x > 0 && x <= 10000) && within(input.days, 1, input.weights.length));
      break;
    case 'sort-binary-values':
      valid(nums.every(binary));
      break;
    case 'sort-three-colors':
      valid(input.colors.every((v) => within(v, 0, 2)));
      break;
    case 'smallest-sorted-gap':
      valid(nums.length >= 2);
      break;
    case 'kth-largest-value':
      valid(within(k, 1, nums.length));
      break;
    case 'shortest-positive-target-window':
      valid(within(target, 1, 10000) && nums.every((x) => within(x, 1, 10000)));
      break;
    case 'count-windows-with-small-product':
      valid(input.limit >= 0 && nums.every((x) => within(x, 1, 10000)));
      break;
    case 'longest-window-with-limited-spread':
      valid(input.limit >= 0);
      break;
    case 'remove-node-from-end':
      valid(within(n, 1, values.length));
      break;
    case 'rotate-list-right':
    case 'rotate-queue-left':
      valid(k >= 0);
      break;
    case 'reverse-list-prefix':
      valid(within(k, 0, values.length));
      break;
    case 'interleave-queue-halves':
      valid(values.length % 2 === 0);
      break;
    case 'circle-elimination-survivor':
      valid(n >= 1 && k >= 1);
      break;
    case 'find-town-judge':
      valid(n >= 1);
      break;
    case 'shortest-unique-prefixes':
      valid(distinct(input.words));
      break;
    case 'fewest-coins-for-amount':
      valid(input.coins.length && input.coins.every((x) => x > 0) && within(input.amount, 0, 200));
      break;
    case 'has-subset-with-sum':
      valid(nums.every((v) => v >= 0) && within(target, 0, 10000));
      break;
    case 'minimum-frog-jump-energy':
      valid(input.heights.length);
      break;
  }
}

export function reference(problem, data, trace = false) {
  const keys = Object.keys(problem.testCases[0].input);
  valid(Object.keys(data).length === keys.length && keys.every((k) => Object.hasOwn(data, k)));
  const input = Object.fromEntries(keys.map((k) => [k, data[k]]));
  if (!problem.applied && !problem.scenario) validate(problem, input);
  const { frames, emit } = recorder();
  const draw = trace && drawSteps[problem.slug];
  function step(title, state, range) {
    if (!trace || frames.length >= 80) return;
    const lists = Object.entries(state).map(([label, value]) => ({
      label,
      indexed: Array.isArray(value),
      markers: [],
      values: (Array.isArray(value) ? value : [value]).slice(0, 40).map((x) => JSON.stringify(x).slice(0, 100)),
    }));
    const scene = range && problem.applied ? {kind:'window',values:input.nums,...range} : undefined;
    frames.push({ title, lists, scene, detail: scene?.detail || problem.hints?.[0] });
  }
  const solve = problem.parameters ? algorithms[problem.track] || sequence : sequence;
  step('Start with the input', input);
  let expected;
  if (problem.scenario) expected = scenarioAnswer(problem.slug, input, trace ? emit : undefined);
  else if (problem.applied) expected = evaluateApplied(problem.slug, input.nums, trace && !draw ? step : undefined);
  else expected = solve(problem.slug, input, draw ? () => {} : step);
  if (draw) draw(input, emit, problem.slug);
  valid(expected !== undefined);
  if (frames.length === 80) frames.pop();
  step('Return the answer', { result: expected });
  if (frames[1]?.scene) {
    const last = frames.at(-1);
    last.scene = frames.at(-2).scene;
    last.detail = problem.hints?.at(-1) || last.detail;
  }
  return { input, expected, frames };
}
