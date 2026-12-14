import { compiled, nativeStarter } from './signatures.mjs';

export function pythonStarter(functionName, parameters, instruction = 'Write your solution here.') {
  return `def ${functionName}(${parameters.join(', ')}):\n    # ${instruction}\n    pass\n`;
}

const legacyParameters = {
  'maximum-subarray': ['nums'],
  'climbing-stairs': ['n'],
  'fibonacci-number': ['n'],
  'single-number': ['nums'],
  'reverse-string': ['s'],
  'longest-common-prefix': ['strs'],
};

// Older seeded records can still have only the original starter templates.
export function getPracticeStarters(problem) {
  const stored = problem.starterCode;
  const starterCode = stored instanceof Map ? Object.fromEntries(stored) : stored || {};
  const result = { ...starterCode };
  if (!result.Python && Object.hasOwn(legacyParameters, problem.slug)) {
    result.Python = pythonStarter(problem.functionName, legacyParameters[problem.slug],
      problem.slug === 'reverse-string' ? 'Reverse s in place.' : undefined);
  }
  for (const lang of compiled) {
    const template = nativeStarter(problem, lang);
    if (template) result[lang] = template;
  }
  return result;
}
