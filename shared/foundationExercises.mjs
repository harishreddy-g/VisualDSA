import { pythonStarter } from './practice/starters.mjs';

export const validAnagram = {
  order: 2,
  title: 'Valid Anagram',
  slug: 'valid-anagram',
  difficulty: 'Easy',
  pattern: 'Frequency Counter',
  track: 'Arrays & Hashing',
  tags: ['String', 'Hash Table'],
  description: 'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.',
  examples: [
    { input: 's = "anagram", t = "nagaram"', output: 'true', explanation: '' },
    { input: 's = "rat", t = "car"', output: 'false', explanation: '' },
  ],
  constraints: ['1 <= s.length, t.length <= 5 * 10^4', 's and t consist of lowercase English letters.'],
  functionName: 'isAnagram',
  starterCode: {
    JavaScript: 'function isAnagram(s, t) {\n  // Write your code here\n}\n',
    Python: pythonStarter('isAnagram', ['s', 't']),
    Java: 'class Solution {\n    public boolean isAnagram(String s, String t) {\n        // Write your code here\n    }\n}\n',
    'C++': 'class Solution {\npublic:\n    bool isAnagram(string s, string t) {\n        // Write your code here\n    }\n};\n',
  },
  publicCases: [
    { input: { s: 'anagram', t: 'nagaram' }, expected: true },
    { input: { s: 'rat', t: 'car' }, expected: false },
  ],
  languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  hints: ['If lengths differ, the answer is immediately false.', 'Count each character in the first string.', 'Subtract counts while scanning the second string.'],
  approach: {
    title: 'Character frequency map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    explanation: 'Because the alphabet is bounded, count characters from one string and cancel them with the other.',
  },
};

export const containsDuplicate = {
  order: 3,
  title: 'Contains Duplicate',
  slug: 'contains-duplicate',
  difficulty: 'Easy',
  pattern: 'Hash Set',
  track: 'Arrays & Hashing',
  tags: ['Array', 'Hash Table'],
  description: 'Given an integer array `nums`, return `true` if any value appears at least twice. Return `false` if every element is distinct.',
  examples: [
    { input: 'nums = [1,2,3,1]', output: 'true', explanation: '' },
    { input: 'nums = [1,2,3,4]', output: 'false', explanation: '' },
  ],
  constraints: ['1 <= nums.length <= 10^5', '-10^9 <= nums[i] <= 10^9'],
  functionName: 'containsDuplicate',
  starterCode: {
    JavaScript: 'function containsDuplicate(nums) {\n  // Write your code here\n}\n',
    Python: pythonStarter('containsDuplicate', ['nums']),
    Java: 'class Solution {\n    public boolean containsDuplicate(int[] nums) {\n        // Write your code here\n    }\n}\n',
    'C++': 'class Solution {\npublic:\n    bool containsDuplicate(vector<int>& nums) {\n        // Write your code here\n    }\n};\n',
  },
  publicCases: [
    { input: { nums: [1, 2, 3, 1] }, expected: true },
    { input: { nums: [1, 2, 3, 4] }, expected: false },
  ],
  languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  hints: ['Sorting makes duplicates adjacent but costs O(n log n).', 'A set can tell you whether a value has already appeared.', 'Return as soon as you see a repeated value.'],
  approach: {
    title: 'Seen set',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    explanation: 'Scan once and keep a set of values already seen. A second appearance proves a duplicate exists.',
  },
};

export const bestTimeToBuyAndSellStock = {
  order: 7,
  title: 'Best Time to Buy and Sell Stock',
  slug: 'best-time-to-buy-and-sell-stock',
  difficulty: 'Easy',
  pattern: 'Sliding Window',
  track: 'Sliding Window',
  tags: ['Array', 'Sliding Window'],
  description: 'You are given an array `prices` where `prices[i]` is the price of a stock on day `i`.\n\nChoose one day to buy and a later day to sell. Return the maximum profit. If no profit is possible, return `0`.',
  examples: [
    { input: 'prices = [7,1,5,3,6,4]', output: '5', explanation: 'Buy at 1 and sell at 6.' },
    { input: 'prices = [7,6,4,3,1]', output: '0', explanation: 'No profitable transaction exists.' },
  ],
  constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
  functionName: 'maxProfit',
  starterCode: {
    JavaScript: 'function maxProfit(prices) {\n  // Write your code here\n}\n',
    Python: pythonStarter('maxProfit', ['prices']),
    Java: 'class Solution {\n    public int maxProfit(int[] prices) {\n        // Write your code here\n    }\n}\n',
    'C++': 'class Solution {\npublic:\n    int maxProfit(vector<int>& prices) {\n        // Write your code here\n    }\n};\n',
  },
  publicCases: [
    { input: { prices: [7, 1, 5, 3, 6, 4] }, expected: 5 },
    { input: { prices: [7, 6, 4, 3, 1] }, expected: 0 },
  ],
  languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  hints: ['You only need the best buy price seen so far.', 'For each day, ask how much profit selling today would make.', 'Update the lowest price before moving on.'],
  approach: {
    title: 'Track the minimum price',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    explanation: 'Scan prices once, keeping the cheapest earlier buy and the best profit so far.',
  },
};

export const foundationExercises = [validAnagram, containsDuplicate, bestTimeToBuyAndSellStock];
