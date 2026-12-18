import { getPracticeStarters } from '../../../shared/practice/starters.mjs';
import { languages } from '../../../shared/practice/signatures.mjs';

export function editorOptions(problem) {
  if (!problem) return { starters: {}, choices: [] };
  const starters = getPracticeStarters(problem);
  return { starters, choices: languages.filter(lang => starters[lang]) };
}

export function submissionRoute({ language, hasBrowserTests, signedIn, browserPractice, submit, configured }) {
  if (submit && !signedIn) return 'signin';
  const canUseBrowser = language === 'JavaScript' && hasBrowserTests;
  if (canUseBrowser && (!submit || browserPractice || !configured)) return 'browser';
  return submit ? 'account' : 'practice';
}

// These are adjustable simulation defaults, never a measurement or a complexity verdict.
export function costSuggestion(code, slug) {
  const clean = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|^\s*#.*$/gm, '');
  const loops = clean.match(/\b(for|while|foreach)\b/g)?.length || 0;
  const hashed = /\b(Map|Set|HashMap|HashSet|Dictionary|unordered_map|unordered_set|dict|set)\b|=\s*\{\s*\}/.test(clean);
  const sorted = /\b(sort|sorted|qsort|Sort)\s*\(/.test(clean);
  const binary = /\b(mid|middle|bisect|binary_search)\b/i.test(clean);
  let first = 'Linear scan', reason = 'Start with a linear baseline and select the closest model for your approach.';
  if (binary) {
    first = 'Binary search';
    reason = 'A midpoint or binary search appears in this submission. This model assumes the search range halves each step.';
  } else if (sorted) {
    first = 'Merge sort';
    reason = 'A sort appears in this submission. Compare against a typical n log n sorting model.';
  } else if (hashed) {
    first = 'Hash table build';
    reason = 'The submission appears to use a lookup collection. This model assumes average constant-time lookups.';
  } else if (loops > 1) {
    first = 'Nested loops';
    reason = 'Several loops appear in the code. Use the quadratic model only if one full scan runs inside another.';
  }
  const second = slug === 'two-sum' && first !== 'Hash table build' ? 'Hash table build' :
    first === 'Linear scan' || first === 'Hash table build' ? 'Nested loops' : 'Linear scan';
  return { pair: [first, second], reason };
}

export function tutorFallback(question, { problem, attempt } = {}) {
  const text = question.toLowerCase();
  if (/cost|complex|space|time|big.?o/.test(text)) {
    return problem?.approach?.timeComplexity
      ? 'The reference approach uses ' + problem.approach.timeComplexity + ' time and ' + problem.approach.spaceComplexity + ' space. Compare how often your code visits each item and what it stores.'
      : 'Double the input size. A linear scan does about twice as much work. Two nested full scans do about four times as much. After submitting, open Simulate cost to compare them.';
  }
  if (attempt && /wrong|fail|bug|fix|error|submission|debug|result|improve/.test(text)) {
    if (attempt.status === 'Accepted') return 'Your submission passed the available checks. Try Simulate cost and double the input size. Can you remove a repeated scan or avoid extra storage?';
    if (attempt.diagnostic) return 'Start with the first compiler message. ' + attempt.diagnostic.slice(0, 280);
    if (attempt.status === 'Time Limit Exceeded') return 'Check that every loop changes its stopping condition. Then look for a repeated scan that a lookup table could replace.';
    if (attempt.status === 'Compile Error') return 'Compare the function name, parameters and return type with the starter. Check unmatched brackets and syntax before testing the algorithm.';
    const fail = attempt.failure;
    if (fail) return 'For ' + JSON.stringify(fail.input).slice(0,180) + ' the expected answer is ' + JSON.stringify(fail.expected) + '. Your code produced ' + (fail.error || JSON.stringify(fail.actual) || 'no return value') + '. Step through this example and locate the first difference.';
    return 'Use Break my algorithm under the submission to try a small example. Check the smallest valid input, repeated values and both ends of the input.';
  }
  if (/binary search/.test(text)) return 'On sorted data, compare the middle value with your target. Discard only the half that cannot contain it. With inclusive bounds, low equal to high still leaves one candidate.';
  if (/two sum/.test(text)) return 'For each value x, look for target − x among earlier values. Looking up the complement before inserting x prevents using the same index twice.';
  if (/stack|queue/.test(text)) return 'A stack removes the newest item first. A queue removes the oldest. Try adding 2 and then 7. Which value should come out first in this problem?';
  if (/start|where|website|tool/.test(text) && !problem) return 'Open Problems, pick an exercise and select your language. Run the examples first. Submit to get a verdict, then investigate errors or compare performance.';
  return problem?.hints?.[0] || problem?.approach?.explanation ||
    'Open a problem to get a specific hint. You can also ask about binary search, stacks, queues, Two Sum or time complexity.';
}

// Actionable hints supplement the exact compiler output.
export function compilerGuidance(language,diagnostic='',name) {
  const text=String(diagnostic);
  if(/indent|inconsistent use of tabs/i.test(text)) return 'Use consistent indentation inside each Python block. Avoid mixing tabs and spaces.';
  if(/missing return|not all code paths return|control reaches end/i.test(text)) return 'Check the last branch. Every path must return a value of the declared type.';
  if(/cannot find symbol|undeclared|not declared|does not exist in the current context/i.test(text)) return 'Check the spelling and scope of the first unknown name. The runner calls '+name+'.';
  if(/incompatible types|cannot convert|no matching function|invalid conversion/i.test(text)) return 'Compare the argument and return types with the '+language+' starter, including array and element types.';
  if(/unexpected end|never closed|unterminated|end of input/i.test(text)) return 'Check the matching quotes, parentheses and braces before the reported location.';
  if(/expected|unexpected token/i.test(text)) return 'Look just before the first reported token for a missing delimiter or operator.';
  return 'Compare your '+language+' function with the '+name+' starter. Fix the first reported error and run the examples again.';
}
