import { appliedPractice } from '../../../shared/practice/applied.mjs';
import { scenarioProblems } from '../../../shared/practice/scenarios.mjs';
import { additionalExercises } from '../../../shared/additionalExercises.mjs';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Problem from '../models/Problem.js';
import { validParentheses } from '../../../shared/validParentheses.mjs';
import { stackExercises } from '../../../shared/stackExercises.mjs';
import { twoSum } from '../../../shared/twoSum.mjs';
import { validPalindrome } from '../../../shared/validPalindrome.mjs';
import { algorithmExercises } from '../../../shared/algorithmExercises.mjs';
import { foundationExercises } from '../../../shared/foundationExercises.mjs';
import { getPracticeStarters } from '../../../shared/practice/starters.mjs';
import { expandedPractice } from '../../../shared/practice/catalog.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const extraChecks = {
  'fibonacci-number': [{ input: { n: 10 }, expected: 55 }],
  'longest-common-prefix': [{ input: { strs: ['interview', 'inter', 'internal'] }, expected: 'inter' }],
};

export const problems = [
  { ...twoSum, testCases: twoSum.publicCases },
  { ...validParentheses, testCases: validParentheses.publicCases },
  {
    title: 'Maximum Subarray',
    slug: 'maximum-subarray',
    difficulty: 'Medium',
    tags: ['Array', 'Dynamic Programming'],
    description: 'Given an integer array `nums`, find the subarray with the largest sum, and return its sum.',
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'The subarray [4,-1,2,1] has the largest sum 6.' },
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
  },
  ...additionalExercises.map(problem => ({
    ...problem,
    testCases: [...problem.testCases, ...(extraChecks[problem.slug] || [])],
  })),
  { ...validPalindrome, testCases: validPalindrome.publicCases },
  {
    title: 'Climbing Stairs',
    slug: 'climbing-stairs',
    difficulty: 'Easy',
    tags: ['Math', 'Dynamic Programming', 'Memoization'],
    description: 'You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?',
    examples: [
      { input: 'n = 2', output: '2', explanation: 'There are two ways to climb to the top.\n1. 1 step + 1 step\n2. 2 steps' },
      { input: 'n = 3', output: '3', explanation: 'There are three ways to climb to the top.\n1. 1 step + 1 step + 1 step\n2. 1 step + 2 steps\n3. 2 steps + 1 step' },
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
  },
  ...stackExercises,
  ...[...algorithmExercises, ...foundationExercises, ...expandedPractice, ...scenarioProblems, ...appliedPractice].map((problem) => ({ ...problem, testCases: problem.publicCases })),
].map(problem => {
  const starterCode = getPracticeStarters(problem);
  return { ...problem, starterCode, languages: Object.keys(starterCode) };
});

export const seedProblems = async () => {
  const now = new Date();
  await Problem.bulkWrite(problems.map((problem) => ({
    updateOne: {
      filter: { slug: problem.slug },
      update: { $setOnInsert: { ...problem, createdAt: now, updatedAt: now } },
      upsert: true,
      timestamps: false,
    },
  })));
  return Problem.find();
};

if (process.argv[1]?.includes('seed.js')) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
      await seedProblems();
      console.log(`Ensured ${problems.length} seed problems exist`);
      process.exit(0);
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
