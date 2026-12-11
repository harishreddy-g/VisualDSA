const closingFor = { '(': ')', '[': ']', '{': '}' };

export function traceBrackets(input) {
  const stack = [];
  const steps = [{ stack: [], index: -1, action: 'Ready', detail: 'Start with an empty stack.', line: 0 }];

  for (const [index, bracket] of [...input].entries()) {
    if (Object.hasOwn(closingFor, bracket)) {
      stack.push(bracket);
      steps.push({ index, stack: [...stack], action: `Push ${bracket}`, detail: `Remember this opening bracket. It needs a ${closingFor[bracket]} later.`, line: 2 });
      continue;
    }

    const top = stack.at(-1);
    if (!top || closingFor[top] !== bracket) {
      const detail = top ? `The top is ${top}, so the next close must be ${closingFor[top]}.` : `There is no opening bracket for ${bracket}.`;
      steps.push({ index, stack: [...stack], action: 'Invalid', detail, line: 4, valid: false });
      return steps;
    }

    stack.pop();
    steps.push({ index, stack: [...stack], action: `Pop ${top}`, detail: `${bracket} matches the most recent opening bracket.`, line: 5 });
  }

  const valid = stack.length === 0;
  steps.push({ index: input.length, stack: [...stack], action: valid ? 'Valid' : 'Invalid', detail: valid ? 'Every opening bracket was matched.' : 'The stack still contains unmatched opening brackets.', line: 6, valid });
  return steps;
}

export function isValidBracketInput(input, maxLength = 10000) {
  return typeof input === 'string' && input.length <= maxLength && /^[()[\]{}]+$/.test(input);
}

export function evaluateBrackets(input) {
  const stack = [];
  for (const bracket of input) {
    if (Object.hasOwn(closingFor, bracket)) stack.push(bracket);
    else if (closingFor[stack.pop()] !== bracket) return false;
  }
  return stack.length === 0;
}
