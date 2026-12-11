import { validParentheses } from '../../../shared/validParentheses.mjs';
import { twoSum } from '../../../shared/twoSum.mjs';
import { validPalindrome } from '../../../shared/validPalindrome.mjs';
import { algorithmExercises } from '../../../shared/algorithmExercises.mjs';
import { stackExercises } from '../../../shared/stackExercises.mjs';
import { foundationExercises } from '../../../shared/foundationExercises.mjs';
import { getPracticeStarters } from '../../../shared/practice/starters.mjs';
import { expandedPractice, practiceCasesFromArguments } from '../../../shared/practice/catalog.mjs';
import { expandedGradingCases } from './expandedGradingCases.js';

const runtimes = {
  JavaScript: { name: 'javascript', versionKey: 'PISTON_JAVASCRIPT_VERSION', filename: 'main.js' },
  Python: { name: 'python', versionKey: 'PISTON_PYTHON_VERSION', filename: 'main.py' },
};

const bracketGradingCases = [
  ...validParentheses.publicCases,
  { input: { s: '}' }, expected: false },
  { input: { s: '{[}' }, expected: false },
  { input: { s: '[({})][][' }, expected: false },
  { input: { s: '[{}]({}[])' }, expected: true },
  { input: { s: '['.repeat(4999) + ']'.repeat(4999) + '{}' }, expected: true },
  { input: { s: '['.repeat(5000) + ']'.repeat(4999) + ')' }, expected: false },
];

const twoSumGradingCases = [
  ...twoSum.publicCases,
  { input: { nums: [-7, 6, 4, -2], target: -1 }, expected: [0, 1] },
  { input: { nums: [19, -4, 0, -4], target: -8 }, expected: [1, 3] },
  { input: { nums: [1_000_000_000, -1_000_000_000, 12], target: -999_999_988 }, expected: [1, 2] },
  { input: { nums: [...Array(9997).fill(22), 3, -1, -10], target: -11 }, expected: [9998, 9999] },
];

const palindromeGradingCases = [
  ...validPalindrome.publicCases,
  { input: { s: '9.,A9' }, expected: true },
  { input: { s: 'a7, 8A' }, expected: false },
  { input: { s: '1b' }, expected: false },
  { input: { s: '~!?--' }, expected: true },
  { input: { s: 'z'.repeat(3998) + 'Aa' + 'Z'.repeat(3998) }, expected: true },
  { input: { s: 'b'.repeat(3998) + '6,7' + 'B'.repeat(3998) }, expected: false },
];

const extraGradingCases = {
  'valid-anagram': [
    { input: { s: 'abbcc', t: 'bcbac' }, expected: true },
    { input: { s: 'aacc', t: 'ccac' }, expected: false },
    { input: { s: 'b', t: 'bb' }, expected: false },
  ],
  'contains-duplicate': [
    { input: { nums: [0] }, expected: false },
    { input: { nums: [-5, 0, -2, -5] }, expected: true },
    { input: { nums: [-1_000_000_000, 0, 1_000_000_000] }, expected: false },
  ],
  'best-time-to-buy-and-sell-stock': [
    { input: { prices: [2, 4, 1] }, expected: 2 },
    { input: { prices: [8, 2, 4, 0, 5] }, expected: 5 },
    { input: { prices: [5] }, expected: 0 },
  ],
  'binary-search': [
    { input: { nums: [-9, -4, 0, 2, 6, 11], target: -9 }, expected: 0 },
    { input: { nums: [3, 5, 7, 11], target: 11 }, expected: 3 },
    { input: { nums: [0], target: -1 }, expected: -1 },
    { input: { nums: [0], target: 0 }, expected: 0 },
    { input: { nums: [-8, 0, 2, 9], target: 1 }, expected: -1 },
  ],
  'linear-search': [{ input: { nums: [], target: 4 }, expected: -1 }, { input: { nums: [9, -5, 7, -5], target: -5 }, expected: 1 }],
  'sort-an-array': [{ input: { nums: [] }, expected: [] }, { input: { nums: [8, 5, 4, -3, -6, -7, -7] }, expected: [-7, -7, -6, -3, 4, 5, 8] }],
  'merge-two-sorted-lists': [{ input: { list1: [-5, 0, 5], list2: [-5, 3, 5, 10] }, expected: [-5, -5, 0, 3, 5, 5, 10] }, { input: { list1: [], list2: [] }, expected: [] }],
  'queue-commands': [{ input: { commands: [['enqueue', 1], ['enqueue', 2], ['dequeue'], ['enqueue', 0], ['peek'], ['dequeue'], ['dequeue'], ['dequeue']] }, expected: [1, 2, 2, 0, null] }],
  'number-of-islands': [{ input: { grid: [['1', '0', '1'], ['0', '1', '0']] }, expected: 3 }, { input: { grid: [['1', '1', '1', '1']] }, expected: 1 }],
  'invert-binary-tree': [{ input: { root: [8, null, 6, 2, null, 4] }, expected: [8, 6, null, null, 2, null, 4] }, { input: { root: [] }, expected: [] }],
  'trie-queries': [{ input: { commands: [['insert', 'go'], ['insert', 'gone'], ['search', 'gon'], ['search', 'gone'], ['startsWith', 'gone'], ['startsWith', 'goner'], ['insert', 'go'], ['search', 'go']] }, expected: [false, true, true, false, true] }],
  'stack-commands': [{ input: { commands: [['push', 5], ['push', 0], ['peek'], ['pop'], ['push', -3], ['pop'], ['pop'], ['pop']] }, expected: [0, 0, -3, 5, null] }],
  'minimum-bracket-insertions': [{ input: { s: ')()((' }, expected: 3 }, { input: { s: '())(()' }, expected: 2 }],
};

const curatedProblems = new Map([
  [validParentheses.slug, { definition: validParentheses, gradingCases: bracketGradingCases }],
  [twoSum.slug, { definition: twoSum, gradingCases: twoSumGradingCases }],
  [validPalindrome.slug, { definition: validPalindrome, gradingCases: palindromeGradingCases }],
  ...[...algorithmExercises, ...foundationExercises].map((definition) => [definition.slug, {
    definition,
    gradingCases: [...definition.publicCases, ...extraGradingCases[definition.slug]],
  }]),
  ...stackExercises.map(({ testCases, ...problem }) => [problem.slug, {
    definition: { ...problem, publicCases: testCases.slice(0, problem.sampleCount) },
    gradingCases: [...testCases, ...extraGradingCases[problem.slug]],
  }]),
  ...expandedPractice.map((definition) => [definition.slug, {
    definition,
    gradingCases: [...definition.publicCases, ...practiceCasesFromArguments(definition.parameters, expandedGradingCases[definition.slug])],
  }]),
]);

export function getCuratedProblem(slug) {
  return curatedProblems.get(slug)?.definition;
}

const verdictMessages = {
  Accepted: 'Every test passed.',
  'Wrong Answer': 'Your solution returned a different result for at least one test.',
  'Compile Error': 'Check the syntax of your solution.',
  'Runtime Error': 'Your solution could not finish normally.',
  'Time Limit Exceeded': 'Your solution exceeded the execution time limit.',
  'Runner Unavailable': 'The online judge is unavailable. Try again or practice in the browser.',
};

let activeRuns = 0;
const maxConcurrentRuns = 4;

export function getRunnerLanguages(problem) {
  if (!process.env.PISTON_EXECUTE_URL) return [];
  const definition = getCuratedProblem(problem.slug) || problem;
  const starters = getPracticeStarters(definition);
  return Object.keys(runtimes).filter((language) => process.env[runtimes[language].versionKey]
    && starters[language]);
}

export function validSubmissionCode(code) {
  return typeof code === 'string' && code.trim().length > 0 && code.length <= 25000;
}

function verdict(status, results = []) {
  return { status, message: verdictMessages[status], results };
}

function executeJavaScript(functionName, mutatesInput) {
  return `const { code, inputs } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
let load;
try {
  load = new Function('"use strict";\\n' + code + '\\n;return ${functionName};');
} catch (error) {
  if (!(error instanceof SyntaxError)) throw error;
  console.log(JSON.stringify({ syntaxError: true }));
  process.exit(0);
}
const outputs = inputs.map((args) => {
  const actual = load()(...args);
  return { actual: ${mutatesInput ? 'actual === undefined ? args[0] : actual' : 'actual'} };
});
console.log(JSON.stringify({ outputs }));`;
}

function executePython(functionName, mutatesInput) {
  return `import json, sys
data = json.load(sys.stdin)
try:
    program = compile(data['code'], 'solution.py', 'exec')
except SyntaxError:
    print(json.dumps({'syntaxError': True}))
    sys.exit(0)
outputs = []
for args in data['inputs']:
    scope = {}
    exec(program, scope)
    actual = scope['${functionName}'](*args)
    outputs.append({'actual': ${mutatesInput ? 'args[0] if actual is None else actual' : 'actual'}})
print(json.dumps({'outputs': outputs}))`;
}

function matches(slug, actual, expected) {
  if (slug === twoSum.slug) {
    return Array.isArray(actual) && actual.length === 2 && ((actual[0] === expected[0] && actual[1] === expected[1])
      || (actual[0] === expected[1] && actual[1] === expected[0]));
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

export async function evaluateSubmission({ language, code, problem, submit = false }) {
  const curated = curatedProblems.get(problem.slug);
  const definition = curated?.definition || problem;
  const { functionName, slug } = definition;
  const testCases = curated
    ? (submit ? curated.gradingCases : definition.publicCases)
    : (submit ? problem.testCases : problem.testCases?.slice(0, 2));

  if (!getRunnerLanguages(problem).includes(language) || !testCases?.length
      || !validSubmissionCode(code) || !/^[$A-Z_a-z][$\w]*$/.test(functionName || '')
      || activeRuns >= maxConcurrentRuns) return verdict('Runner Unavailable');

  const runtime = runtimes[language];
  const mutatesInput = slug === 'reverse-string';
  const content = language === 'JavaScript' ? executeJavaScript(functionName, mutatesInput) : executePython(functionName, mutatesInput);
  let run;
  activeRuns += 1;
  try {
    const response = await fetch(process.env.PISTON_EXECUTE_URL, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: runtime.name,
        version: process.env[runtime.versionKey],
        files: [{ name: runtime.filename, content }],
        stdin: JSON.stringify({ code, inputs: testCases.map(({ input }) => Object.values(input)) }),
        run_timeout: 2000,
        run_memory_limit: 128 * 1024 * 1024,
      }),
    });
    if (!response.ok) return verdict('Runner Unavailable');
    ({ run } = await response.json());
  } catch {
    return verdict('Runner Unavailable');
  } finally {
    activeRuns -= 1;
  }

  if (!run) return verdict('Runner Unavailable');
  if (run.status === 'TO') return verdict('Time Limit Exceeded');
  if (run.status || run.code !== 0 || typeof run.stdout !== 'string') return verdict('Runtime Error');

  let output;
  try {
    output = JSON.parse(run.stdout.trim().split('\n').at(-1));
  } catch {
    return verdict('Runtime Error');
  }

  if (output?.syntaxError === true) return verdict('Compile Error');
  if (!Array.isArray(output?.outputs) || output.outputs.length !== testCases.length) return verdict('Runtime Error');
  const results = testCases.map(({ input, expected }, index) => {
    const actual = output.outputs[index]?.actual;
    return { case: index + 1, passed: matches(slug, actual, expected), input, expected, actual };
  });
  const passed = results.filter((result) => result.passed).length;
  const status = passed === testCases.length ? 'Accepted' : 'Wrong Answer';
  if (submit) return { ...verdict(status), message: `${passed} of ${testCases.length} server checks passed.` };
  return verdict(status, results);
}
