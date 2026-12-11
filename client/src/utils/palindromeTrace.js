import { palindromeMaxLength } from '../../../shared/validPalindrome.mjs';

const alphanumeric = /[a-z0-9]/i;

export function isValidPalindromeInput(value, maxLength = palindromeMaxLength) {
  return typeof value === 'string' && value.length <= maxLength && /^[ -~]+$/.test(value);
}

// Each pointer only moves inward. An optional observer records the same steps for the lesson.
export function evaluatePalindrome(value, onStep) {
  let left = 0;
  let right = value.length - 1;
  onStep?.({ phase: 'ready', left, right });

  while (left < right) {
    if (!alphanumeric.test(value[left])) {
      onStep?.({ phase: 'skip-left', left, right });
      left += 1;
      continue;
    }
    if (!alphanumeric.test(value[right])) {
      onStep?.({ phase: 'skip-right', left, right });
      right -= 1;
      continue;
    }
    if (value[left].toLowerCase() !== value[right].toLowerCase()) {
      onStep?.({ phase: 'mismatch', left, right });
      return false;
    }

    onStep?.({ phase: 'match', left, right });
    left += 1;
    right -= 1;
    onStep?.({ phase: 'move-inward', left, right });
  }

  onStep?.({ phase: 'finished', left, right });
  return true;
}

export function tracePalindrome(value) {
  const steps = [];
  evaluatePalindrome(value, (step) => steps.push(step));
  return steps;
}
