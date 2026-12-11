export const validParentheses = {
  order: 6,
  title: 'Valid Parentheses',
  slug: 'valid-parentheses',
  difficulty: 'Easy',
  pattern: 'Stack',
  track: 'Stack',
  tags: ['String', 'Stack'],
  visualizer: '/learn/stack',
  description: 'Given a string `s` of bracket characters, return `true` if every bracket is correctly matched. Otherwise return `false`.\n\nA closing bracket must match the most recent unmatched opening bracket. At the end of the string, every opening bracket must have been closed.',
  examples: [
    { input: 's = "({[]})"', output: 'true', explanation: 'The brackets close from the innermost pair outward.' },
    { input: 's = "()[]{}"', output: 'true', explanation: 'Every opening bracket is matched before the next pair begins.' },
    { input: 's = "([)]"', output: 'false', explanation: 'The closing parenthesis arrives while the square bracket is on top of the stack.' },
  ],
  constraints: ['1 <= s.length <= 10^4', 's contains only (, ), [, ], { and }.'],
  functionName: 'isValid',
  starterCode: {
    JavaScript: 'function isValid(s) {\n  // Write your code here\n}\n',
    Python: 'def isValid(s):\n    # Write your code here\n    pass\n',
  },
  publicCases: [
    { input: { s: '({[]})' }, expected: true },
    { input: { s: '()[]{}' }, expected: true },
    { input: { s: '([)]' }, expected: false },
  ],
  languages: ['JavaScript', 'Python'],
  hints: [
    'Track opening brackets in the order you encounter them.',
    'A closing bracket must match the top. If the stack is empty or the types differ, return false.',
    'Once all characters have been read, check whether any opening brackets remain.',
  ],
  approach: {
    title: 'Bracket stack',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    explanation: 'Push each opening bracket. At a closing bracket, pop and compare the top. Return true only if every comparison matched and the stack is empty at the end.',
  },
};
