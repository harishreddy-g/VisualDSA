// Public examples shared by the offline workspace and the server.
export const additionalExercises = [
  {
    title: 'Fibonacci Number',
    slug: 'fibonacci-number',
    difficulty: 'Easy',
    tags: ['Math', 'Dynamic Programming', 'Recursion'],
    description: 'The Fibonacci numbers, commonly denoted `F(n)` form a sequence, called the Fibonacci sequence, such that each number is the sum of the two preceding ones, starting from 0 and 1.\n\nThat is:\n- `F(0) = 0`, `F(1) = 1`\n- `F(n) = F(n - 1) + F(n - 2)`, for `n > 1`\n\nGiven `n`, calculate `F(n)`.',
    examples: [
      { input: 'n = 2', output: '1', explanation: 'F(2) = F(1) + F(0) = 1 + 0 = 1.' },
      { input: 'n = 3', output: '2', explanation: 'F(3) = F(2) + F(1) = 1 + 1 = 2.' },
      { input: 'n = 4', output: '3', explanation: 'F(4) = F(3) + F(2) = 2 + 1 = 3.' },
    ],
    constraints: ['0 <= n <= 30'],
    functionName: 'fib',
    starterCode: {
      JavaScript: 'function fib(n) {\n  // Write your code here\n}\n',
      Java: 'class Solution {\n    public int fib(int n) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    int fib(int n) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { n: 2 }, expected: 1 },
      { input: { n: 3 }, expected: 2 },
      { input: { n: 4 }, expected: 3 },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  },
  {
    title: 'Single Number',
    slug: 'single-number',
    difficulty: 'Easy',
    tags: ['Array', 'Bit Manipulation'],
    description: 'Given a non-empty array of integers `nums`, every element appears twice except for one. Find that single one.\n\nYou must implement a solution with a linear runtime complexity and use only constant extra space.',
    examples: [
      { input: 'nums = [2,2,1]', output: '1', explanation: '' },
      { input: 'nums = [4,1,2,1,2]', output: '4', explanation: '' },
      { input: 'nums = [1]', output: '1', explanation: '' },
    ],
    constraints: ['1 <= nums.length <= 3 * 10^4', '-3 * 10^4 <= nums[i] <= 3 * 10^4', 'Each element in the array appears twice except for one element which appears only once.'],
    functionName: 'singleNumber',
    starterCode: {
      JavaScript: 'function singleNumber(nums) {\n  // Write your code here\n}\n',
      Java: 'class Solution {\n    public int singleNumber(int[] nums) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    int singleNumber(vector<int>& nums) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { nums: [2, 2, 1] }, expected: 1 },
      { input: { nums: [4, 1, 2, 1, 2] }, expected: 4 },
      { input: { nums: [1] }, expected: 1 },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  },
  {
    title: 'Reverse String',
    slug: 'reverse-string',
    difficulty: 'Easy',
    tags: ['Array', 'Two Pointers', 'String'],
    description: 'Write a function that reverses a string. The input string is given as an array of characters `s`.\n\nYou must do this by modifying the input array in-place with `O(1)` extra memory.',
    examples: [
      { input: 's = ["h","e","l","l","o"]', output: '["o","l","l","e","h"]', explanation: '' },
      { input: 's = ["H","a","n","n","a","h"]', output: '["h","a","n","n","a","H"]', explanation: '' },
    ],
    constraints: ['1 <= s.length <= 10^5', 's[i] is a printable ascii character.'],
    functionName: 'reverseString',
    starterCode: {
      JavaScript: 'function reverseString(s) {\n  // Modify s in-place and return it\n  return s;\n}\n',
      Java: 'class Solution {\n    public void reverseString(char[] s) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    void reverseString(vector<char>& s) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { s: ['h', 'e', 'l', 'l', 'o'] }, expected: ['o', 'l', 'l', 'e', 'h'] },
      { input: { s: ['H', 'a', 'n', 'n', 'a', 'h'] }, expected: ['h', 'a', 'n', 'n', 'a', 'H'] },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  },
  {
    title: 'Longest Common Prefix',
    slug: 'longest-common-prefix',
    difficulty: 'Easy',
    tags: ['String', 'Trie'],
    description: 'Write a function to find the longest common prefix string amongst an array of strings.\n\nIf there is no common prefix, return an empty string `""`.',
    examples: [
      { input: 'strs = ["flower","flow","flight"]', output: '"fl"', explanation: '' },
      { input: 'strs = ["dog","racecar","car"]', output: '""', explanation: 'There is no common prefix among the input strings.' },
    ],
    constraints: ['1 <= strs.length <= 200', '0 <= strs[i].length <= 200', 'strs[i] consists of only lowercase English letters.'],
    functionName: 'longestCommonPrefix',
    starterCode: {
      JavaScript: 'function longestCommonPrefix(strs) {\n  // Write your code here\n}\n',
      Java: 'class Solution {\n    public String longestCommonPrefix(String[] strs) {\n        // Write your code here\n    }\n}\n',
      'C++': 'class Solution {\npublic:\n    string longestCommonPrefix(vector<string>& strs) {\n        // Write your code here\n    }\n};\n',
    },
    testCases: [
      { input: { strs: ['flower', 'flow', 'flight'] }, expected: 'fl' },
      { input: { strs: ['dog', 'racecar', 'car'] }, expected: '' },
    ],
    languages: ['JavaScript', 'Java', 'C', 'C++', 'Python'],
  },
];
