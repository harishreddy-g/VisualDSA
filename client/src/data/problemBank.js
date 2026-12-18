import { appliedPractice, appliedTracks } from '../../../shared/practice/applied.mjs';
import { scenarioProblems } from '../../../shared/practice/scenarios.mjs';
import { additionalExercises } from '../../../shared/additionalExercises.mjs';
import { bestTimeToBuyAndSellStock, containsDuplicate, validAnagram } from '../../../shared/foundationExercises.mjs';
import { validParentheses } from '../../../shared/validParentheses.mjs';
import { stackExercises } from '../../../shared/stackExercises.mjs';
import { twoSum } from '../../../shared/twoSum.mjs';
import { validPalindrome } from '../../../shared/validPalindrome.mjs';
import { algorithmExercises } from '../../../shared/algorithmExercises.mjs';
import { expandedPractice } from '../../../shared/practice/catalog.mjs';
import { arraysLesson, getProblemLesson, stackLesson, twoPointersLesson } from './guidedLessons.js';

const practiceCases = {
  'binary-search': [
    { input: { nums: [5], target: 5 }, expected: 0 },
    { input: { nums: [5], target: 4 }, expected: -1 },
    { input: { nums: [-8, -3, 0, 4, 7, 11, 15, 20, 31], target: 11 }, expected: 5 },
    { input: { nums: [-1_000_000_000, 0, 1_000_000_000], target: -1_000_000_000 }, expected: 0 },
  ],
  'linear-search': [
    { input: { nums: [], target: 1 }, expected: -1 },
    { input: { nums: [4, 0, 0], target: 0 }, expected: 1 },
    { input: { nums: [5, 4, -3], target: -3 }, expected: 2 },
  ],
  'sort-an-array': [
    { input: { nums: [] }, expected: [] },
    { input: { nums: [6, 5, 4, 3, 2, 1] }, expected: [1, 2, 3, 4, 5, 6] },
    { input: { nums: [1_000_000_000, 0, -1_000_000_000] }, expected: [-1_000_000_000, 0, 1_000_000_000] },
  ],
  'merge-two-sorted-lists': [
    { input: { list1: [], list2: [] }, expected: [] },
    { input: { list1: [-4, -4, 5], list2: [-10, 0, 6] }, expected: [-10, -4, -4, 0, 5, 6] },
    { input: { list1: [0, 1], list2: [] }, expected: [0, 1] },
  ],
  'queue-commands': [
    { input: { commands: [] }, expected: [] },
    { input: { commands: [['enqueue', -2], ['dequeue'], ['enqueue', 8], ['peek'], ['dequeue'], ['peek']] }, expected: [-2, 8, 8, null] },
  ],
  'number-of-islands': [
    { input: { grid: [['1', '0'], ['0', '1']] }, expected: 2 },
    { input: { grid: [['1', '1', '1'], ['1', '1', '1']] }, expected: 1 },
    { input: { grid: [['1']] }, expected: 1 },
    { input: { grid: [['0']] }, expected: 0 },
  ],
  'invert-binary-tree': [
    { input: { root: [] }, expected: [] },
    { input: { root: [1, null, 2, null, 3] }, expected: [1, 2, null, 3] },
    { input: { root: [5, 5, 5, null, 6] }, expected: [5, 5, 5, null, null, 6] },
  ],
  'trie-queries': [
    { input: { commands: [] }, expected: [] },
    { input: { commands: [['insert', 'a'], ['insert', 'a'], ['search', 'a'], ['search', 'ab'], ['startsWith', 'b']] }, expected: [true, false, false] },
    { input: { commands: [['insert', 'bee'], ['insert', 'be'], ['search', 'be'], ['startsWith', 'bee'], ['search', 'b']] }, expected: [true, true, false] },
  ],
};

const algorithmProblems = new Map(algorithmExercises.map((problem) => [problem.slug, {
  ...problem,
  testCases: [...problem.publicCases, ...practiceCases[problem.slug]],
  sampleCount: problem.publicCases.length,
}]));

export const problemBank = [
  {
    ...twoSum,
    testCases: [
      ...twoSum.publicCases,
      { input: { nums: [-4, 2, 7, -1], target: 3 }, expected: [0, 2] },
      { input: { nums: [0, 2, 0], target: 0 }, expected: [0, 2] },
      { input: { nums: [-1_000_000_000, 17, 1_000_000_000], target: 0 }, expected: [0, 2] },
      { input: { nums: [...Array(9998).fill(1), -2, -4], target: -6 }, expected: [9998, 9999] },
    ],
    sampleCount: twoSum.publicCases.length,
  },
  {
    ...validAnagram,
    testCases: [
      ...validAnagram.publicCases,
      { input: { s: 'aacc', t: 'ccac' }, expected: false },
    ],
    sampleCount: validAnagram.publicCases.length,
  },
  {
    ...containsDuplicate,
    testCases: [
      ...containsDuplicate.publicCases,
      { input: { nums: [1, 1, 1, 3, 3, 4, 3, 2, 4, 2] }, expected: true },
    ],
    sampleCount: containsDuplicate.publicCases.length,
  },
  {
    ...validPalindrome,
    testCases: [
      ...validPalindrome.publicCases,
      { input: { s: '0P' }, expected: false },
      { input: { s: '1a, A1' }, expected: true },
      { input: { s: '?,.-' }, expected: true },
      { input: { s: 'Z' }, expected: true },
      { input: { s: 'A'.repeat(99_999) + '0,' + 'a'.repeat(99_999) }, expected: true },
    ],
    sampleCount: validPalindrome.publicCases.length,
  },
  algorithmProblems.get('binary-search'),
  {
    ...validParentheses,
    testCases: [
      ...validParentheses.publicCases,
      { input: { s: ']' }, expected: false },
      { input: { s: '([]' }, expected: false },
      { input: { s: '(]' }, expected: false },
      { input: { s: '({})[(){}]' }, expected: true },
      { input: { s: '('.repeat(5000) + ')'.repeat(5000) }, expected: true },
    ],
    sampleCount: validParentheses.publicCases.length,
  },
  {
    ...bestTimeToBuyAndSellStock,
    testCases: [
      ...bestTimeToBuyAndSellStock.publicCases,
      { input: { prices: [2, 4, 1] }, expected: 2 },
    ],
    sampleCount: bestTimeToBuyAndSellStock.publicCases.length,
  },
  {
    order: 8,
    title: 'Maximum Subarray',
    slug: 'maximum-subarray',
    difficulty: 'Medium',
    pattern: 'Dynamic Programming',
    track: 'Dynamic Programming',
    tags: ['Array', 'Dynamic Programming'],
    description: 'Given an integer array `nums`, find the contiguous subarray with the largest sum and return that sum.',
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'The subarray [4,-1,2,1] has the largest sum.' },
      { input: 'nums = [1]', output: '1', explanation: '' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    functionName: 'maxSubArray',
    starterCode: {
      JavaScript: 'function maxSubArray(nums) {\n  // Write your code here\n}\n',
      Java: 'class Solution {\n    public int maxSubArray(int[] nums) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] }, expected: 6 },
      { input: { nums: [1] }, expected: 1 },
      { input: { nums: [5, 4, -1, 7, 8] }, expected: 23 },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
    hints: ['A negative running sum hurts future subarrays.', 'At each index, decide whether to extend the previous subarray or start fresh.', 'Keep both current best ending here and global best.'],
    approach: {
      title: "Kadane's algorithm",
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
      explanation: 'Maintain the best subarray ending at the current index and the best value seen overall.',
    },
  },
  {
    order: 9,
    title: 'Climbing Stairs',
    slug: 'climbing-stairs',
    difficulty: 'Easy',
    pattern: 'Dynamic Programming',
    track: 'Dynamic Programming',
    tags: ['Math', 'Dynamic Programming'],
    description: 'You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can climb either 1 or 2 steps. Return the number of distinct ways to reach the top.',
    examples: [
      { input: 'n = 2', output: '2', explanation: '1+1 or 2.' },
      { input: 'n = 3', output: '3', explanation: '1+1+1, 1+2, or 2+1.' },
    ],
    constraints: ['1 <= n <= 45'],
    functionName: 'climbStairs',
    starterCode: {
      JavaScript: 'function climbStairs(n) {\n  // Write your code here\n}\n',
      Java: 'class Solution {\n    public int climbStairs(int n) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    int climbStairs(int n) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { n: 2 }, expected: 2 },
      { input: { n: 3 }, expected: 3 },
      { input: { n: 5 }, expected: 8 },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
    hints: ['The number of ways to reach step n depends on n-1 and n-2.', 'This is the Fibonacci recurrence in disguise.', 'You only need the previous two values.'],
    approach: {
      title: 'Bottom-up DP',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
      explanation: 'Build from the base cases using two rolling variables.',
    },
  },
  algorithmProblems.get('merge-two-sorted-lists'),
  algorithmProblems.get('number-of-islands'),
  algorithmProblems.get('invert-binary-tree'),
  ...stackExercises,
  algorithmProblems.get('sort-an-array'),
  algorithmProblems.get('linear-search'),
  algorithmProblems.get('queue-commands'),
  algorithmProblems.get('trie-queries'),
  ...additionalExercises.map((problem, index) => ({
    ...problem, sampleCount: problem.examples.length, order: 20 + index,
    track: ['Dynamic Programming', 'Arrays & Hashing', 'Two Pointers', 'Tries'][index],
    hints: [['Keep the previous two terms.'], ['Equal values cancel under XOR.'], ['Swap the outermost pair first.'], ['Shorten the prefix until every word starts with it.']][index],
  })),
  ...[...expandedPractice, ...scenarioProblems, ...appliedPractice].map((problem) => ({ ...problem, testCases: problem.publicCases, sampleCount: problem.publicCases.length })),
];

export const roadmapTracks = [
  {
    id: 'arrays-hashing',
    title: 'Arrays & Hashing',
    description: 'Learn counting, lookup tables, and constant-time membership checks.',
    tags: ['Array', 'Hash Table', 'String'],
    lesson: arraysLesson.path,
    problemSlugs: [arraysLesson.problemSlug, 'contains-duplicate', 'single-number', 'valid-anagram'],
  },
  {
    id: twoPointersLesson.id,
    title: 'Two Pointers',
    description: 'Use opposite-end or same-direction pointers to avoid nested loops.',
    tags: ['Two Pointers', 'String'],
    lesson: twoPointersLesson.path,
    problemSlugs: [twoPointersLesson.problemSlug, 'reverse-string'],
  },
  {
    id: 'binary-search',
    title: 'Searching',
    description: 'Compare a sequential scan with a search range that halves at each step.',
    tags: ['Search', 'Binary Search'],
    lesson: getProblemLesson('binary-search').path,
    problemSlugs: ['binary-search', 'linear-search'],
  },
  {
    id: 'sorting',
    title: 'Sorting',
    description: 'Compare, move, and merge values with six sorting algorithms.',
    tags: ['Sorting', 'Array'],
    lesson: getProblemLesson('sort-an-array').path,
    problemSlugs: ['sort-an-array'],
  },
  {
    id: 'stack',
    title: 'Stack',
    description: 'Model nested structure, matching, and last-in-first-out workflows.',
    tags: ['Stack', 'String'],
    lesson: stackLesson.path,
    problemSlugs: ['stack-commands', stackLesson.problemSlug, 'minimum-bracket-insertions'],
  },
  {
    id: 'sliding-window',
    title: 'Sliding Window',
    description: 'Maintain a moving window instead of recomputing ranges.',
    tags: ['Sliding Window', 'Array'],
    problemSlugs: ['best-time-to-buy-and-sell-stock'],
  },
  {
    id: 'linked-list',
    title: 'Linked List',
    description: 'Practice pointer movement and sentinel-node patterns.',
    tags: ['Linked List', 'Recursion'],
    lesson: getProblemLesson('merge-two-sorted-lists').path,
    problemSlugs: ['merge-two-sorted-lists'],
  },
  {
    id: 'queue',
    title: 'Queue',
    description: 'Track the front and back as items enter and leave in order.',
    tags: ['Queue', 'Simulation'],
    lesson: getProblemLesson('queue-commands').path,
    problemSlugs: ['queue-commands'],
  },
  {
    id: 'trees',
    title: 'Trees',
    description: 'Build recursive intuition for hierarchical data.',
    tags: ['Tree', 'DFS', 'Binary Tree'],
    lesson: getProblemLesson('invert-binary-tree').path,
    problemSlugs: ['invert-binary-tree'],
  },
  {
    id: 'graphs',
    title: 'Graphs',
    description: 'Use BFS and DFS to explore connected components.',
    tags: ['Graph', 'DFS', 'BFS'],
    lesson: getProblemLesson('number-of-islands').path,
    problemSlugs: ['number-of-islands'],
  },
  {
    id: 'tries',
    title: 'Tries',
    description: 'Share letter prefixes and distinguish a prefix from a full word.',
    tags: ['Trie', 'String'],
    lesson: getProblemLesson('trie-queries').path,
    problemSlugs: ['trie-queries', 'longest-common-prefix'],
  },
  {
    id: 'dynamic-programming',
    title: 'Dynamic Programming',
    description: 'Reuse overlapping subproblems instead of recomputing them.',
    tags: ['Dynamic Programming', 'Math'],
    problemSlugs: ['climbing-stairs', 'fibonacci-number', 'maximum-subarray'],
  },
].map((track) => ({
  ...track,
  problemSlugs: [...track.problemSlugs, ...expandedPractice.filter((problem) => problem.track === track.title).map(({ slug }) => slug)],
}));

export const allTracks = [...roadmapTracks, ...appliedTracks].map(track => ({
  ...track,
  problemSlugs: [...track.problemSlugs, ...scenarioProblems.filter(p => p.track === track.title).map(p => p.slug)],
}));

const localBySlug = new Map(problemBank.map((problem) => [problem.slug, problem]));

export function getLocalProblem(slug) {
  return localBySlug.get(slug) || null;
}

export function mergeProblemData(problem) {
  if (!problem?.slug) return problem;
  const local = getLocalProblem(problem.slug);
  return local ? {
    ...problem,
    ...local,
    starterCode: { ...problem.starterCode, ...local.starterCode },
    runnerLanguages: problem.runnerLanguages,
  } : problem;
}

export function mergeProblemLists(remoteProblems = []) {
  const merged = new Map(problemBank.map((problem) => [problem.slug, problem]));
  remoteProblems.forEach((problem) => {
    merged.set(problem.slug, mergeProblemData(problem));
  });
  return [...merged.values()].sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
}

export function getAllTags(problems = problemBank) {
  return [...new Set(problems.flatMap((problem) => problem.tags || []))].sort();
}

export function getAllTracks(problems = problemBank) {
  return [...new Set(problems.map((problem) => problem.track).filter(Boolean))];
}

export function getStoredSlugs(key) {
  try {
    const entries = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

export function setStoredSlugs(key, slugs) {
  localStorage.setItem(key, JSON.stringify([...new Set(slugs)]));
}
