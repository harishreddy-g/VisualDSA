import { getLocalProblem } from '../data/problemBank.js';
import { binarySearch } from './searchTrace.js';
import { countInsertions, countIslands, invertLevelOrder, mergeLists, readLevelOrder, reportCommands, trieQueries } from './structureTraces.js';
import { generateSearchSteps, generateSortingSteps, sortingInfo } from './visualizers.js';

const isInteger = (value) => Number.isInteger(value) && Math.abs(value) <= 1_000_000_000;
const numbers = (values, min, max) => Array.isArray(values) && values.length >= min && values.length <= max && values.every(isInteger);
const sorted = (values, strict) => values.every((value, index) => !index || (strict ? value > values[index - 1] : value >= values[index - 1]));
const row = (label, values, markers = [], extra = {}) => ({ label, values, markers, ...extra });
const marker = (index, label, color = 'cyan') => ({ index, label, color });
const commandLabel = ([operation, value]) => value === undefined ? operation : `${operation} ${value}`;

function commandEntries(commands, add, remove, maxLength) {
  return Array.isArray(commands) && commands.length <= maxLength && commands.every((command) => Array.isArray(command)
    && ((command[0] === add && command.length === 2 && isInteger(command[1]))
      || ((command[0] === remove || command[0] === 'peek') && command.length === 1)));
}

export const sortingAlgorithms = Object.keys(sortingInfo);

const binaryExamples = [
  { label: 'Narrow both sides', input: { nums: [-8, -3, 0, 4, 7, 11, 15, 20, 31], target: 11 } },
  { label: 'Target absent', input: { nums: [1, 4, 7, 9, 13], target: 8 } },
  { label: 'One element', input: { nums: [5], target: 5 } },
];

function binaryFrame(step, input) {
  const { phase, low, mid, high, value } = step;
  const { nums, target } = input;
  const copy = {
    ready: [0, 'Start with the whole array', 'Both ends of the range are included.'],
    compare: [2, `Compare ${target} with ${value}`, `mid = ${low} + floor((${high} − ${low}) / 2) = ${mid}.`],
    found: [3, `Found at index ${mid}`, `The middle value matches the target. Return ${mid}.`],
    'raise-low': [4, `Move low to ${low}`, `${value} is smaller than ${target}. Discard index ${mid} and everything to its left.`],
    'lower-high': [5, `Move high to ${high}`, `${value} is larger than ${target}. Discard index ${mid} and everything to its right.`],
    missing: [6, 'Return −1', 'Low has passed high. The search range is empty.'],
  };
  const [line, title, detail] = copy[phase];
  return {
    line, title, detail,
    stats: [['Target', target], ['Low', low], ['Mid', mid ?? '—'], ['High', high], ['Candidates', Math.max(0, high - low + 1)]],
    lists: [row('Sorted array', nums, [marker(low, 'Low'), marker(mid, 'Mid', 'amber'), marker(high, 'High', 'violet')], { low, high, indexed: true })],
  };
}

export const walkthroughs = {
  'binary-search': {
    examples: binaryExamples,
    explanation: 'Low and high are inclusive. After comparing the target with nums[mid], discard mid and the half that cannot contain the target.',
    pseudocode: ['low = 0; high = length - 1', 'while low <= high:', '  mid = low + floor((high - low) / 2)', '  if nums[mid] == target: return mid', '  if nums[mid] < target: low = mid + 1', '  else: high = mid - 1', 'return -1'],
    validate: ({ nums, target }, visual) => numbers(nums, 1, visual ? 16 : 10_000) && sorted(nums, true) && isInteger(target),
    evaluate: ({ nums, target }) => binarySearch(nums, target),
    trace(input) {
      const frames = [];
      binarySearch(input.nums, input.target, (step) => frames.push(binaryFrame(step, input)));
      return frames;
    },
  },
  'linear-search': {
    explanation: 'An unsorted array gives no reason to discard a range. Scan from the first index so the first match wins when values repeat.',
    pseudocode: ['for each index i from left to right:', '  if nums[i] matches target: return i', 'return -1'],
    validate: ({ nums, target }, visual) => numbers(nums, 0, visual ? 16 : 10_000) && isInteger(target),
    evaluate: ({ nums, target }) => nums.indexOf(target),
    trace({ nums, target }) {
      const stats = [['Target', target]];
      const frames = [{ line: 0, title: 'Start at the first index', stats, lists: [row('Array', nums, [], { indexed: true })] }];
      for (const step of generateSearchSteps('Linear Search', target, nums)) {
        frames.push({ line: step.found ? 1 : 0, title: step.found ? `Return ${step.index}` : `Check index ${step.index}`, detail: step.explanation, stats, lists: [row('Array', nums, [marker(step.index, 'Current')], { indexed: true })] });
      }
      if (!nums.includes(target)) frames.push({ line: 2, title: 'Return −1', detail: 'Every index was checked without a match.', stats, lists: [row('Array', nums, [], { indexed: true })] });
      return frames;
    },
  },
  'sort-an-array': {
    explanation: 'Compare how the same input changes under each algorithm. Highlighted indices show which positions the visualizer is examining or updating.',
    validate: ({ nums }, visual) => numbers(nums, 0, visual ? 10 : 10_000),
    evaluate: ({ nums }) => [...nums].sort((a, b) => a - b),
    trace({ nums, algorithm }) {
      const frames = [{ title: 'Start with the input array', lists: [row('Array', nums, [], { indexed: true })] }];
      for (const step of generateSortingSteps(algorithm, nums)) {
        frames.push({ title: step.explanation, lists: [row('Array', step.array, [marker(step.left, 'Active'), marker(step.right, 'Compare', 'amber')], { indexed: true })] });
      }
      frames.push({ title: 'Sorted array', lists: frames.at(-1).lists.map((list) => ({ ...list, markers: [] })) });
      return frames;
    },
  },
  'merge-two-sorted-lists': {
    explanation: 'Each head points to the next unused value. The smaller head can be appended immediately because the rest of its list is already sorted.',
    pseudocode: ['first = head of list 1; second = head of list 2', 'while either head exists:', '  take first when it is smaller or second is empty', '  otherwise take second', 'return merged list'],
    validate: ({ list1, list2 }, visual) => [list1, list2].every((values) => numbers(values, 0, visual ? 8 : 50) && sorted(values, false) && values.every((n) => Math.abs(n) <= 100)),
    evaluate: ({ list1, list2 }) => mergeLists(list1, list2),
    trace({ list1, list2 }) {
      const frames = [];
      mergeLists(list1, list2, (step) => frames.push({
        line: step.line, title: step.detail,
        lists: [row('List 1', list1, [marker(step.first, 'Head 1')], { low: step.first, high: list1.length - 1, links: true }), row('List 2', list2, [marker(step.second, 'Head 2', 'amber')], { low: step.second, high: list2.length - 1, links: true }), row('Merged', step.values, [], { links: true })],
      }));
      return frames;
    },
  },
  'minimum-bracket-insertions': {
    explanation: 'For a single bracket type, a count can stand in for a stack. Count pending openings and the partners you already had to insert.',
    pseudocode: ['pending = 0; insertions = 0', 'opening: pending++', 'closing with pending opening: pending--', 'otherwise: insertions++', 'return insertions + pending'],
    validate: ({ s }, visual) => typeof s === 'string' && s.length <= (visual ? 32 : 10_000) && !/[^()]/.test(s),
    evaluate: ({ s }) => countInsertions(s),
    trace({ s }) {
      const frames = [];
      countInsertions(s, (step) => frames.push({ line: step.line, title: step.detail, stats: [['Pending openings', step.open], ['Insertions so far', step.added]], lists: [row('Input', [...s], [marker(step.index, 'Current')])] }));
      return frames;
    },
  },
  'number-of-islands': {
    explanation: 'Each land cell is a graph vertex. The flood fill follows only edges to horizontal or vertical neighbors. Mark land visited when enqueuing it so a cell enters the queue only once.',
    pseudocode: ['scan the grid', 'if unvisited land: count an island and enqueue it', 'while the queue is not empty:', '  visit the front and enqueue unseen land neighbors', 'return the island count'],
    validate: ({ grid }, visual) => {
      const max = visual ? 6 : 300;
      const width = grid?.[0]?.length;
      return Array.isArray(grid) && grid.length >= 1 && grid.length <= max && width >= 1 && width <= max && grid.every((values) => Array.isArray(values) && values.length === width && values.every((cell) => cell === '0' || cell === '1'));
    },
    evaluate: ({ grid }) => countIslands(grid),
    trace({ grid }) {
      const frames = [];
      countIslands(grid, (step) => frames.push({ line: step.line, title: step.detail, stats: [['Islands', step.count]], grid: { input: grid, visited: step.visited, active: step.active }, lists: [row('BFS queue', (step.queue || []).map(([r, c]) => `${r},${c}`))] }));
      return frames;
    },
  },
  'invert-binary-tree': {
    explanation: 'Read the level-order data into child links. Visit every node, exchange its children, and read out the new level order.',
    pseudocode: ['read the root and child links', 'visit each existing node', '  swap its left and right children', '  continue with the children', 'return the new level-order array'],
    validate: ({ root }, visual) => Array.isArray(root) && root.length <= (visual ? 31 : 201)
      && (!root.length || root[0] !== null) && root.every((value) => value === null || (Number.isInteger(value) && Math.abs(value) <= 100))
      && root.filter((value) => value !== null).length <= 100 && readLevelOrder(root).consumed === root.length,
    evaluate: ({ root }) => invertLevelOrder(root),
    trace({ root }) {
      const frames = [];
      invertLevelOrder(root, (step) => frames.push({ line: step.line, title: step.detail, links: step.links, active: step.active, lists: [row('Level order', step.values)] }));
      return frames;
    },
  },
  'trie-queries': {
    explanation: 'An edge consumes one character. A path is enough for a prefix query. A complete-word query also needs the end-of-word marker at the final node.',
    pseudocode: ['start at the root', 'insert: create missing letter edges', 'query: follow existing letter edges', 'insert: mark the final node as a word', 'report query results in command order'],
    validate: ({ commands }, visual) => Array.isArray(commands) && commands.length <= (visual ? 10 : 1000) && commands.every((command) => Array.isArray(command) && command.length === 2
      && ['insert', 'search', 'startsWith'].includes(command[0]) && typeof command[1] === 'string' && /^[a-z]+$/.test(command[1]) && command[1].length <= (visual ? 12 : 40)),
    evaluate: ({ commands }) => trieQueries(commands),
    trace({ commands }) {
      const frames = [];
      trieQueries(commands, (step) => frames.push({ line: step.line, title: step.detail, trie: step.rows, active: step.active, lists: [row('Commands', commands.map(commandLabel), [marker(step.index, 'Current')]), row('Reports', step.answers)] }));
      return frames;
    },
  },
};

function commandWalkthrough(isStack) {
  const add = isStack ? 'push' : 'enqueue';
  const remove = isStack ? 'pop' : 'dequeue';
  const end = isStack ? 'top' : 'front';
  return {
    explanation: isStack ? 'The last value added is the first one removed.' : 'The first value added is the first one removed. Advance a head index to avoid shifting the entire array.',
    pseudocode: ['start with no values or reports', `${add}: add a value at the ${isStack ? 'top' : 'back'}`, `peek: report the ${end} without removing it`, `${remove}: report and remove the ${end}`, 'return reports; an empty structure reports null'],
    validate: ({ commands }, visual) => commandEntries(commands, add, remove, visual ? 12 : 10_000),
    evaluate: ({ commands }) => reportCommands(commands, isStack),
    trace({ commands }) {
      const frames = [];
      reportCommands(commands, isStack, (step) => {
        const ends = isStack ? [marker(step.values.length - 1, 'Top')] : [marker(0, 'Front'), marker(step.values.length - 1, 'Back', 'amber')];
        frames.push({ line: step.line, title: step.detail, lists: [row('Commands', commands.map(commandLabel), [marker(step.index, 'Current')]), row(isStack ? 'Stack · bottom to top' : 'Queue · front to back', step.values, ends), row('Reports', step.reports)] });
      });
      return frames;
    },
  };
}

walkthroughs['stack-commands'] = commandWalkthrough(true);
walkthroughs['queue-commands'] = commandWalkthrough(false);

export function getWalkthroughExamples(slug) {
  const problem = getLocalProblem(slug);
  return walkthroughs[slug].examples || (problem.publicCases || problem.testCases.slice(0, problem.sampleCount)).map(({ input }, index) => ({ label: `Example ${index + 1}`, input }));
}

export function parseWalkthroughInput(slug, value, visual = false) {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    return { error: 'Use a JSON object. Keep property names and text values in double quotes.' };
  }
  const problem = getLocalProblem(slug);
  const keys = Object.keys(problem.testCases[0].input);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length !== keys.length || keys.some((key) => !Object.hasOwn(parsed, key))) {
    return { error: `Use the input fields ${keys.join(', ')} from the selected example.` };
  }
  const input = Object.fromEntries(keys.map((key) => [key, parsed[key]]));
  if (!walkthroughs[slug].validate(input, visual)) return { error: visual ? 'Use a small input with the same types and constraints as the example.' : 'Check the input types and limits in the problem statement.' };
  return { input };
}

export function buildWalkthroughCase(slug, raw) {
  const { input, error } = parseWalkthroughInput(slug, raw);
  if (error) return { error };
  return { testCase: { input, expected: walkthroughs[slug].evaluate(input) } };
}
