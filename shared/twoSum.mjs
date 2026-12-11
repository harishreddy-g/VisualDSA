export const twoSumLimit = 1_000_000_000;
export const twoSumMaxLength = 10_000;

export const twoSum = {
  order: 1,
  title: 'Two Sum',
  slug: 'two-sum',
  difficulty: 'Easy',
  pattern: 'Hash Map',
  track: 'Arrays & Hashing',
  tags: ['Array', 'Hash Table'],
  visualizer: '/learn/arrays-hashing',
  description: 'Given an array `nums` and an integer `target`, return the zero-based indices of two distinct elements whose values add up to `target`. Return the indices in either order.\n\nEach input has exactly one solution. Two equal values can form the pair if they are at different indices.',
  comparison: 'unordered-pair',
  examples: [
    { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'The values 2 and 7 at indices 0 and 1 add up to 9.' },
    { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'The pair uses indices 1 and 2. The value 3 occurs only once.' },
    { input: 'nums = [3, 3], target = 6', output: '[0, 1]', explanation: 'Both values are 3, and they are at different indices.' },
  ],
  constraints: ['2 ≤ nums.length ≤ 10,000', '−10^9 ≤ nums[i], target ≤ 10^9', 'Exactly one pair of distinct indices forms a valid answer.'],
  functionName: 'twoSum',
  starterCode: {
    JavaScript: 'function twoSum(nums, target) {\n  // Return the indices of the matching pair.\n}\n',
    Python: 'def twoSum(nums, target):\n    # Return the indices of the matching pair.\n    pass\n',
  },
  publicCases: [
    { input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
    { input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
    { input: { nums: [3, 3], target: 6 }, expected: [0, 1] },
  ],
  languages: ['JavaScript', 'Python'],
  hints: ['At each index, subtract the current value from the target to find the value its partner must have.', 'Use a map from each previously seen value to its index.', 'Look up the partner before storing the current index so that one element can never match itself.'],
  approach: {
    title: 'One-pass hash map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    explanation: 'Scan left to right. Look up the complement in the map of earlier values. If it is present, return its index and your current index. Otherwise, store the current value and index and continue.',
  },
};
