export const palindromeMaxLength = 200_000;

export const validPalindrome = {
  order: 4,
  title: 'Valid Palindrome',
  slug: 'valid-palindrome',
  difficulty: 'Easy',
  pattern: 'Two Pointers',
  track: 'Two Pointers',
  tags: ['String', 'Two Pointers'],
  visualizer: '/learn/two-pointers',
  description: 'Given a string `s`, return `true` if it reads the same forward and backward after ignoring case and characters other than ASCII letters and digits. Return `false` otherwise.\n\nIf no letters or digits remain, return `true`.',
  examples: [
    { input: 's = "A man, a plan, a canal: Panama"', output: 'true', explanation: 'The letters form "amanaplanacanalpanama" after ignoring punctuation and case.' },
    { input: 's = "race a car"', output: 'false', explanation: 'The letters form "raceacar", which differs in reverse.' },
    { input: 's = " "', output: 'true', explanation: 'No letters or digits remain to compare.' },
  ],
  constraints: ['1 ≤ s.length ≤ 200,000', 's contains only printable ASCII characters.'],
  functionName: 'isPalindrome',
  starterCode: {
    JavaScript: 'function isPalindrome(s) {\n  // Compare letters and digits from both ends.\n}\n',
    Python: 'def isPalindrome(s):\n    # Compare letters and digits from both ends.\n    pass\n',
  },
  publicCases: [
    { input: { s: 'A man, a plan, a canal: Panama' }, expected: true },
    { input: { s: 'race a car' }, expected: false },
    { input: { s: ' ' }, expected: true },
  ],
  languages: ['JavaScript', 'Python'],
  hints: ['Start one pointer at the first index and one at the last.', 'Move each pointer past spaces and punctuation. Digits count as characters to compare.', 'Compare the characters without regard to case, then move both pointers inward after a match.'],
  approach: {
    title: 'Compare from both ends',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    explanation: 'Move inward from opposite ends of the original string. Skip non-alphanumeric characters, then compare the two letters or digits without regard to case. Stop at the first mismatch, or return true when the pointers meet or cross.',
  },
};
