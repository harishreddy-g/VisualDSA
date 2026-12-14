import { walkthroughs, sortingAlgorithms, parseWalkthroughInput } from '../utils/algorithmWalkthroughs.js';
import { getLocalProblem } from '../data/problemBank.js';
import { traceBrackets, evaluateBrackets, isValidBracketInput } from '../utils/brackets.js';
import { tracePalindrome, evaluatePalindrome, isValidPalindromeInput } from '../utils/palindromeTrace.js';
import { buildTwoSumCase, traceTwoSum } from '../utils/twoSumTrace.js';

// Each puzzle has an initially passing input, a counterexample and a faulty decision.
// The displayed function bodies run only inside the local judge.
export const puzzles = {
  'two-sum': [
    { nums: [1, 4], target: 5 }, { nums: [3, 2, 4], target: 6 },
    `const seen = new Map();
for (const [i, n] of nums.entries()) {
  seen.set(n, i);
  if (seen.has(target - n))
    return [seen.get(target - n), i];
}
return [];`, 'Look up the complement before inserting the current index. One item cannot fill both slots.'],
  'binary-search': [
    { nums: [1, 2, 3], target: 2 }, { nums: [1, 2, 3], target: 3 },
    `let low = 0, high = nums.length - 1;
while (low < high) {
  const mid = Math.floor((low + high) / 2);
  if (nums[mid] === target) return mid;
  if (nums[mid] < target) low = mid + 1;
  else high = mid - 1;
}
return -1;`, 'An inclusive interval can still contain one candidate when low equals high.'],
  'linear-search': [
    { nums: [1, 4], target: 4 }, { nums: [5, 1, 5], target: 5 },
    `let answer = -1;
for (let i = 0; i < nums.length; i++) {
  if (nums[i] === target) answer = i;
}
return answer;`, 'A later match must not replace the first one.'],
  'valid-parentheses': [
    { s: '([])' }, { s: '([)]' },
    `let count = 0;
for (const c of s) {
  count += '([{'.includes(c) ? 1 : -1;
  if (count < 0) return false;
}
return count === 0;`, 'The closing bracket must match the most recent opening type. A count loses that information.'],
  'valid-palindrome': [
    { s: 'Abba' }, { s: 'A,ba' },
    `const text = s.toLowerCase();
return text === [...text].reverse().join('');`, 'Ignore punctuation and spaces before comparing the two ends.'],
  'sort-an-array': [
    { nums: [4, 1, 2] }, { nums: [2, 12] },
    'return nums.sort();', 'JavaScript sorts by text by default. Comparing numbers requires a numeric comparator.'],
  'merge-two-sorted-lists': [
    { list1: [1], list2: [2] }, { list1: [5], list2: [1] },
    `const out = [];
while (list1.length && list2.length) {
  out.push(list1[0] <= list2[0] ? list1.shift() : list2.shift());
}
return out.concat(list2);`, 'Either list may still contain values after the other runs out.'],
  'stack-commands': [
    { commands: [['push', 1], ['pop']] }, { commands: [['push', 1], ['push', 2], ['pop']] },
    `const stack = [], out = [];
for (const [op, n] of commands) {
  if (op === 'push') stack.push(n);
  else out.push((op === 'peek' ? stack.at(-1) : stack.shift()) ?? null);
}
return out;`, 'A pop removes the most recently pushed item.'],
  'queue-commands': [
    { commands: [['enqueue', 1], ['dequeue']] }, { commands: [['enqueue', 1], ['enqueue', 2], ['peek']] },
    `const queue = [], out = [];
for (const [op, n] of commands) {
  if (op === 'enqueue') queue.push(n);
  else out.push((op === 'peek' ? queue.at(-1) : queue.shift()) ?? null);
}
return out;`, 'Peek reads the oldest waiting item without removing it.'],
  'trie-queries': [
    { commands: [['insert', 'app'], ['search', 'app']] }, { commands: [['insert', 'apple'], ['search', 'app']] },
    `const words = [], reports = [];
for (const [op, word] of commands) {
  if (op === 'insert') words.push(word);
  else reports.push(words.some(w => w.startsWith(word)));
}
return reports;`, 'A prefix is enough for startsWith. A search needs a complete word.'],
  'number-of-islands': [
    { grid: [['1', '0', '1']] }, { grid: [['1', '1']] },
    `let count = 0;
for (const row of grid) {
  for (const cell of row) if (cell === '1') count++;
}
return count;`, 'One island can contain multiple connected cells. Mark the whole component when you find land.'],
  'invert-binary-tree': [
    { root: [1, 2, 3] }, { root: [1, 2, 3, 4, 5] },
    `if (root.length >= 3) {
  [root[1], root[2]] = [root[2], root[1]];
}
return root;`, 'Swap children at every node, including nodes with only one child.'],
  'minimum-bracket-insertions': [
    { s: '(()' }, { s: ')(' },
    `let balance = 0;
for (const c of s) balance += c === '(' ? 1 : -1;
return Math.abs(balance);`, 'An unmatched close needs its own opening. A later opening cannot fix it.'],
};

export function practiceCases(slug) {
  const problem = getLocalProblem(slug);
  const samples = problem.testCases.slice(0, problem.sampleCount);
  if (!puzzles[slug]) return samples;
  const [sample, counter] = puzzles[slug];
  const inputs = [counter, sample, ...samples.map(t => t.input)].map(v => JSON.stringify(v));
  return [...new Set(inputs)].map(v => readCase(slug, v)).filter(c => !c.error);
}

export function readCase(slug, raw) {
  if (raw.length > 3000) return { error: 'Use a smaller input for the replay.' };
  if (!puzzles[slug]) return practiceCases(slug).find(c => JSON.stringify(c.input) === raw) || { error: 'Select a sample input.' };
  if (walkthroughs[slug]) {
    const { error, input } = parseWalkthroughInput(slug, raw, true);
    return error ? { error } : { input, expected: walkthroughs[slug].evaluate(input) };
  }
  let data;
  try { data = JSON.parse(raw); } catch { return { error: 'Enter valid JSON using double quotes.' }; }
  if (slug === 'two-sum') {
    if (!Array.isArray(data?.nums) || data.nums.length > 12 || !data.nums.every(Number.isInteger) || !Number.isInteger(data.target))
      return { error: 'Use 2–12 integers and an integer target.' };
    const result = buildTwoSumCase(data.nums.join(','), String(data.target));
    return result.testCase || result;
  }
  const palindrome = slug === 'valid-palindrome';
  if (!(palindrome ? isValidPalindromeInput(data?.s, 48) : isValidBracketInput(data?.s, 24)))
    return { error: palindrome ? 'Use 1–48 printable characters.' : 'Enter 1–24 bracket characters.' };
  return { input: { s: data.s }, expected: (palindrome ? evaluatePalindrome : evaluateBrackets)(data.s) };
}

export function referenceFrames(slug, input, knownAnswer) {
  if (!puzzles[slug]) {
    const expected = knownAnswer === undefined ? readCase(slug, JSON.stringify(input)).expected : knownAnswer;
    const list = ([label, data]) => ({
      label, values: (Array.isArray(data) ? data : [data]).map(value => JSON.stringify(value)), indexed: true, markers: [],
    });
    return [{ title: 'Sample input and expected result', lists: [...Object.entries(input), ['Expected', expected]].map(list) }];
  }
  if (walkthroughs[slug]) return walkthroughs[slug].trace({ ...input, algorithm: sortingAlgorithms[0] });
  const list = (label, values, indices = []) => ({ label, values, indexed: true, markers: indices.map((index, i) => ({ index, color: 'cyan', label: indices.length === 1 ? 'Here' : i ? 'R' : 'L' })) });
  if (slug === 'two-sum') return traceTwoSum(input).map(s => ({
    title: ({ ready: 'Start with an empty map', lookup: 'Look up ' + s.complement, store: 'Store index ' + s.index, found: 'Return ' + s.pair })[s.phase],
    lists: [list('Numbers', input.nums, [s.index]), list('Map · value → index', s.entries.map(([v, i]) => v + ' → ' + i))],
  }));
  if (slug === 'valid-palindrome') return tracePalindrome(input.s).map(s => ({
    title: s.phase.replaceAll('-', ' '), lists: [list('Characters', [...input.s], [s.left, s.right])],
  }));
  return traceBrackets(input.s).map(s => ({
    title: s.action, detail: s.detail, lists: [list('Input', [...input.s], [s.index]), list('Stack', s.stack)],
  }));
}

// Parameters are exposed as a single object to keep the editor contract uniform.
const variant = (title, task, cases, evaluate) => ({ title, task, cases, evaluate });
const pairs = ({ nums, target }) => nums.flatMap((x, i) => nums.flatMap((y, j) => i < j && x + y === target ? [[i, j]] : []));
const counts = [{ nums: [1, 3, 3, 5], target: 6 }, { nums: [], target: 1 }, { nums: [-1, 0, 1, 0], target: 0 }, { nums: [2, 2, 2], target: 4 }];
const orderCases = [{ nums: [4, 1, 1, 12, -2] }, { nums: [] }, { nums: [1, 12] }, { nums: [3, 3] }];
const texts = (...strings) => strings.map(s => ({ s }));
const commands = (...sets) => sets.map(commands => ({ commands }));
export const variants = {
  'two-sum': [
    variant('Sorted prices', 'Prices are sorted. Return the two matching indices in ascending order. Try two pointers with constant extra space.', [
      { nums: [1, 2, 4, 7], target: 6 }, { nums: [3, 3], target: 6 }, { nums: [-3, 0, 5], target: 2 }, { nums: [1, 2, 3, 4], target: 7 },
    ], x => pairs(x)[0]),
    variant('Count every pair', 'Return the number of index pairs i < j whose values add to target. Repeated values count separately.', counts, x => pairs(x).length),
    variant('Live stream', 'Return the first zero-based arrival index at which any pair reaches target, or −1 if none does.', counts, x => {
      const matches = pairs(x);
      return matches.length ? Math.min(...matches.map(p => p[1])) : -1;
    }),
    variant('Three items', 'Return true if three distinct positions add to target.', [...counts, { nums: [1, 2, 3], target: 6 }], ({ nums, target }) => nums.some((n, i) => pairs({ nums: nums.slice(i + 1), target: target - n }).length > 0)),
  ],
  'binary-search': [variant('First occurrence', 'The sorted array can contain duplicates. Return the first matching index or −1.', [
    { nums: [1, 2, 2, 2, 5], target: 2 }, { nums: [], target: 0 }, { nums: [1, 3], target: 2 }, { nums: [4], target: 4 },
  ], x => x.nums.indexOf(x.target))],
  'linear-search': [variant('All matches', 'Return every index of target in ascending order.', counts, x => x.nums.flatMap((n, i) => n === x.target ? [i] : []))],
  'sort-an-array': [variant('Leaderboard', 'Return distinct scores in descending numeric order.', orderCases, x => [...new Set(x.nums)].sort((a, b) => b - a))],
  'valid-palindrome': [variant('Strict text', 'Return whether s is a palindrome. Keep punctuation, spaces and case.', texts('Aba', 'a,b,a', 'a ba', '', 'racecar'), x => [...x.s].reverse().join('') === x.s)],
  'valid-parentheses': [variant('Peak nesting', 'For valid bracket strings return the greatest number of simultaneously open brackets.', texts('([])', '{}()[]', '', '({[]})'), ({ s }) => {
    let depth = 0;
    return Math.max(0, ...[...s].map(c => depth += '([{'.includes(c) ? 1 : -1));
  })],
  'minimum-bracket-insertions': [variant('Missing openings', 'Return only the number of opening brackets needed to match premature closes. Ignore leftover opens.', texts(')(', '(()', '))(', '()'), ({ s }) => {
    let balance = 0;
    return -Math.min(0, ...[...s].map(c => balance += c === '(' ? 1 : -1));
  })],
  'merge-two-sorted-lists': [variant('Union', 'Merge both sorted lists into one increasing array with no duplicates.', [
    { list1: [1, 3], list2: [2, 3] }, { list1: [], list2: [2, 2] }, { list1: [-2, 12], list2: [3] }, { list1: [], list2: [] },
  ], x => [...new Set([...x.list1, ...x.list2])].sort((a, b) => a - b))],
  'number-of-islands': [variant('Coastline', 'Return the total number of land edges touching water or the outside of the grid.', [
    { grid: [['1', '1']] }, { grid: [['0']] }, { grid: [['1', '0'], ['0', '1']] }, { grid: [['1', '1'], ['1', '1']] },
  ], ({ grid }) => grid.reduce((n, row, i) => n + row.reduce((m, c, j) => c === '0' ? m : m + [grid[i-1]?.[j], grid[i+1]?.[j], row[j-1], row[j+1]].filter(v => v !== '1').length, 0), 0))],
  'invert-binary-tree': [variant('Mirror preview', 'Mirror the tree, then return the non-null values in level order, omitting empty slots.', [
    { root: [1, 2, 3, 4] }, { root: [] }, { root: [0] }, { root: [1, null, 3, 4, 5] },
  ], x => walkthroughs['invert-binary-tree'].evaluate(x).filter(n => n !== null))],
  'trie-queries': [variant('Autocomplete counts', 'Insert unique words. For each startsWith command report how many different stored words have that prefix. Return an array.', commands(
    [['insert', 'cat'], ['insert', 'car'], ['startsWith', 'ca']], [['startsWith', 'a']], [], [['insert', 'x'], ['insert', 'x'], ['startsWith', 'x']],
  ), ({ commands }) => {
    const words = new Set();
    return commands.flatMap(([op, word]) => {
      if (op === 'insert') { words.add(word); return []; }
      return [[...words].filter(w => w.startsWith(word)).length];
    });
  })],
};
for (const isStack of [true, false]) {
  const add = isStack ? 'push' : 'enqueue';
  const remove = isStack ? 'pop' : 'dequeue';
  variants[isStack ? 'stack-commands' : 'queue-commands'] = [variant('Remaining items', 'Return the final contents in removal order. Ignore peek and removals from empty structures.', commands(
    [[add, 1], [add, 2], [add, 3], [remove]], [[remove], [add, 0]], [], [[add, 5], ['peek'], [add, 2]],
  ), ({ commands }) => {
    const items = [];
    for (const [op, n] of commands) {
      if (op === add) items.push(n);
      if (op === remove) isStack ? items.pop() : items.shift();
    }
    return isStack ? items.reverse() : items;
  })];
}

// Reserve new inputs for the delayed check instead of replaying the practice examples.
const reserved = {
  'Sorted prices': [{ nums: [-8,-3,1,4,8,15], target: 7 }, { nums: [-2,0,0,5], target: 0 }],
  'First occurrence': [{ nums: [-5,-5,-5,2], target: -5 }, { nums: [2,3,4,4], target: 4 }],
  'All matches': [{ nums: [2,2,1,2], target: 2 }, { nums: [-1,0], target: -1 }],
  Leaderboard: [{ nums: [0,-7,42,0,-2] }, { nums: [-10,-2,-10] }],
  'Strict text': texts(' a ', 'Hello!', 'Noon'),
  'Peak nesting': texts('{[()()]}[]', '[[[[{}]]]]'),
  'Missing openings': texts('())(()())', ')))()('),
  Union: [{ list1: [-3,2,2,4], list2: [-3,0,4] }, { list1: [0], list2: [] }],
  Coastline: [{ grid: [['1','1','1'],['1','0','1'],['1','1','1']] }, { grid: [['1'],['1'],['0']] }],
  'Mirror preview': [{ root: [8,null,5,3,null,1] }, { root: [2,2,0,null,9] }],
  'Autocomplete counts': commands([['insert','in'],['startsWith','i'],['insert','ink'],['startsWith','in']], [['insert','ab'],['startsWith','abc']]),
};

export function variationTests(item, retest, seed = 0) {
  const add = item.cases[0].commands?.[0]?.[0];
  const extra = item.title === 'Remaining items' ? commands([[add, 0], [add, -3], ['peek'], [add, 7]]) : reserved[item.title];
  const cases = retest ? [...(extra || []), ...item.cases] : item.cases;
  return cases.map((data, i, all) => {
    if (!retest) return { input: { data }, expected: item.evaluate(data) };
    const batch = Array.from({ length: i + 1 }, (_, j) => all[(i + j + seed) % all.length]);
    return { input: { data: batch }, expected: batch.map(item.evaluate) };
  });
}
