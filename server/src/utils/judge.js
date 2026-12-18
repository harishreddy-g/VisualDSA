import { regressionChecks } from './regressionChecks.js';
import { scenarioProblems } from '../../../shared/practice/scenarios.mjs';
import { scenarioChecks } from './scenarioChecks.js';
import { reserve, failure } from './operations.js';
import { appliedPractice } from '../../../shared/practice/applied.mjs';
import { sequenceChecks } from './scoreChecks.js';
import { validReplayEdit } from '../../../shared/replayEdit.mjs';
import { instrumentNative, readSnapshots } from './trace.js';
import { validParentheses } from '../../../shared/validParentheses.mjs';
import { twoSum } from '../../../shared/twoSum.mjs';
import { validPalindrome } from '../../../shared/validPalindrome.mjs';
import { algorithmExercises } from '../../../shared/algorithmExercises.mjs';
import { stackExercises } from '../../../shared/stackExercises.mjs';
import { foundationExercises } from '../../../shared/foundationExercises.mjs';
import { getPracticeStarters } from '../../../shared/practice/starters.mjs';
import { expandedPractice, practiceCasesFromArguments } from '../../../shared/practice/catalog.mjs';
import { expandedGradingCases } from './expandedGradingCases.js';
import { compiled } from '../../../shared/practice/signatures.mjs';
import { nativeRequest, nativeResults } from './nativeJudge.js';

const runtimes = {
  JavaScript: { name: 'javascript', versionKey: 'PISTON_JAVASCRIPT_VERSION', filename: 'main.js' },
  Python: { name: 'python', versionKey: 'PISTON_PYTHON_VERSION', filename: 'main.py' },
  Java: { name: 'java', versionKey: 'PISTON_JAVA_VERSION', filename: 'Main.java' },
  C: { name: 'c', versionKey: 'PISTON_C_VERSION', filename: 'main.c' },
  'C++': { name: 'c++', versionKey: 'PISTON_CPP_VERSION', filename: 'main.cpp' },
  'C#': { name: 'csharp', versionKey: 'PISTON_CSHARP_VERSION', filename: 'Main.cs' },
};

let installed;
export async function discoverRuntimes() {
  if (!process.env.PISTON_EXECUTE_URL) return;
  try {
    const response = await fetch(new URL('runtimes', process.env.PISTON_EXECUTE_URL), {
      signal: AbortSignal.timeout(3500), redirect: 'error',
    });
    if (!response.ok) return;
    const entries = await response.json();
    installed = {};
    for (const [language, runtime] of Object.entries(runtimes)) {
      const version = process.env[runtime.versionKey];
      const found = entries.find(entry => [entry.language, ...(entry.aliases || [])].includes(runtime.name)
        && (!version || version === '*' || version === entry.version));
      if (found) installed[language] = { version: found.version, name: found.language };
    }
  } catch { /* Explicit versions still work with judges that do not support discovery. */ }
}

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
    // Exercise both immediate neighbors of a midpoint on a shrinking interval.
    { input: { nums: [-6, -2, 7], target: 7 }, expected: 2 },
    { input: { nums: [-6, -2, 7], target: -6 }, expected: 0 },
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

const appliedChecks = [[8,7,6,5,4,31],[8,7,6,5,4,8,7,6,5,4],[0],[31],[1,0],[1,2,3],[0,0,0,0],[4,3,4,3,2,1],[31,16,8,4,2,1],[3,2,1,0,3,0,2],[0,31,0,31,0,31,4,0],[1,1,1,1,1,1,1,1,1,1,1,1],[4,2,0,8,16,11,5,31,3,9,2,7]];
const curatedProblems = new Map([
  ...scenarioProblems.map(definition => [definition.slug, {
    definition, gradingCases: [...definition.publicCases, ...scenarioChecks(definition.slug)],
  }]),
  ...appliedPractice.map(definition => [definition.slug, {
    definition,
    gradingCases: [...definition.publicCases, ...sequenceChecks(definition, appliedChecks)],
  }]),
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

// Longer adversarial shapes catch errors that short mutation tests miss.
// Use scalar results to stay within the runner's output budget.
const scaleChecks = {
  'contains-duplicate': [{nums:[...Array.from({length:9000},(_,i)=>i),0]},true],
  'best-time-to-buy-and-sell-stock': [{prices:[10000,...Array(16000).fill(5),1,9999]},9998],
  'target-sum-subarrays': [{nums:Array(20000).fill(0),target:0},200010000],
  'largest-histogram-rectangle': [{heights:[...Array(9999).fill(9),1,...Array(9999).fill(9)]},89991],
  'maximum-fixed-window-sum': [{nums:[...Array(10000).fill(0),...Array(10000).fill(4)],k:10000},40000],
  'shortest-positive-target-window': [{nums:[...Array(10000).fill(1),9999],target:10000},2],
  'longest-distinct-substring': [{s:'a'.repeat(45000)+'abcdefghijklmnopqrstuvwxyz'},26],
  'longest-ones-with-flips': [{bits:Array.from({length:20000},(_,i)=>i%2),k:5000},10001],
  'minimum-frog-jump-energy': [{heights:Array.from({length:19001},(_,i)=>i%2 ? 9 : 1)},0],
};
for (const [slug,[input,expected]] of Object.entries(scaleChecks))
  curatedProblems.get(slug).gradingCases.push({input,expected});

for (const [slug, cases] of Object.entries(regressionChecks)) {
  const suite = curatedProblems.get(slug)?.gradingCases;
  if (!suite) continue;
  const used = new Set(suite.map(test => JSON.stringify(test.input)));
  for (const [input, expected] of cases) {
    if (!used.has(JSON.stringify(input))) suite.push({input,expected});
  }
}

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
const maxConcurrentRuns = () => Math.min(32, Math.max(1, Math.floor(Number(process.env.RUNNER_CONCURRENCY) || 4)));
function unavailable(message) {
  failure('runner');
  return { ...verdict('Runner Unavailable'), message };
}

export function getRunnerLanguages(problem) {
  if (!process.env.PISTON_EXECUTE_URL) return [];
  const definition = getCuratedProblem(problem.slug) || problem;
  const starters = getPracticeStarters(definition);
  return Object.keys(runtimes).filter((language) => (installed ? installed[language] : process.env[runtimes[language].versionKey])
    && starters[language]);
}

export function validSubmissionCode(code) {
  return typeof code === 'string' && code.trim().length > 0 && code.length <= 25000;
}

function verdict(status, results = []) {
  return { status, message: verdictMessages[status], results };
}

function executeJavaScript(functionName, mutatesInput, measure) {
  return `const { code, inputs } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
let load;
try {
  load = new Function('"use strict";\\n' + code + '\\n;return ${functionName};');
} catch (error) {
  if (!(error instanceof SyntaxError)) throw error;
  console.log(JSON.stringify({ syntaxError: true, diagnostic: error.message }));
  process.exit(0);
}
const outputs = inputs.map((args, index) => {
  console.error('@vdcase:' + index);
  const solve = load();
  ${measure ? 'const start=process.hrtime.bigint();' : ''}
  const actual = solve(...args);
  ${measure ? 'console.error("@vdms:"+Number(process.hrtime.bigint()-start)/1000000);' : ''}
  return { actual: ${mutatesInput ? 'actual === undefined ? args[0] : actual' : 'actual'} };
});
${measure ? 'console.error("@vdmem:"+process.memoryUsage().rss);' : ''}
console.log(JSON.stringify({ outputs }));`;
}

function executePython(functionName, mutatesInput, trace, measure) {
  return `import json, sys, time
def snapshot(frame, event, arg):
    if frame.f_code.co_filename != 'solution.py':
        return
    if event == 'line' and snapshot.left > 0:
        values = []
        editable = []
        local = frame.f_locals
        edit = data.get('edit')
        if edit and snapshot.step == edit['step'] and type(local.get(edit['name'])) is int:
            local[edit['name']] = edit['value']
        snapshot.step += 1
        for k,v in list(local.items())[:16]:
            if k.startswith('__'): continue
            if type(v) is int: editable.append(k)
            try:
                values.append(k+'='+json.dumps(v, separators=(',', ':'))[:96])
            except Exception:
                continue
        cursor, depth = frame, 0
        while cursor and cursor.f_code.co_filename == 'solution.py':
            depth += 1
            cursor = cursor.f_back
        values.append('@depth='+str(depth))
        if editable: values.append('@edit='+','.join(editable))
        msg = '@vdstep:'+str(frame.f_lineno)+'\\t'+'\\t'.join(values)
        snapshot.left -= len(msg)+1
        if snapshot.left >= 0: print(msg, file=sys.stderr, flush=True)
    return snapshot
snapshot.left = 7200
snapshot.step = 0
data = json.load(sys.stdin)
try:
    program = compile(data['code'], 'solution.py', 'exec')
except SyntaxError as error:
    print(json.dumps({'syntaxError': True, 'diagnostic': f'Line {error.lineno}: {error.msg}'}))
    sys.exit(0)
outputs = []
for index, args in enumerate(data['inputs']):
    print('@vdcase:' + str(index), file=sys.stderr, flush=True)
    scope = {}
    exec(program, scope)
    ${trace ? 'sys.settrace(snapshot)' : ''}
    ${measure ? 'start = time.perf_counter_ns()' : ''}
    actual = scope['${functionName}'](*args)
    ${measure ? 'print("@vdms:"+str((time.perf_counter_ns()-start)/1000000), file=sys.stderr)' : ''}
    ${trace ? 'sys.settrace(None)' : ''}
    outputs.append({'actual': ${mutatesInput ? 'args[0] if actual is None else actual' : 'actual'}})
${measure ? 'import resource\nprint("@vdmem:"+str(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss*1024), file=sys.stderr)' : ''}
print(json.dumps({'outputs': outputs}))`;
}

function matches(slug, actual, expected) {
  if (slug === twoSum.slug) {
    return Array.isArray(actual) && actual.length === 2 && ((actual[0] === expected[0] && actual[1] === expected[1])
      || (actual[0] === expected[1] && actual[1] === expected[0]));
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

export async function evaluateSubmission({ language, code, problem, submit = false, probes, trace=false, measure=false, adaptation, edit }) {
  const curated = curatedProblems.get(problem.slug);
  const original = curated?.definition || problem;
  trace = !submit && !adaptation && trace && probes?.length===1;
  if (edit !== undefined && (!trace || !validReplayEdit(edit) || language === 'JavaScript')) {
    throw Error('Invalid replay edit.');
  }
  measure = !submit && !trace && !!probes && measure;
  const definition = !submit && probes && adaptation ? { ...original, functionName:'adapt', adaptation } : original;
  const { functionName, slug } = definition;
  const testCases = !submit && probes ? probes : curated
    ? (submit ? curated.gradingCases : definition.publicCases)
    : (submit ? [...(problem.testCases || []), ...(regressionChecks[problem.slug] || []).map(([input,expected])=>({input,expected}))] : problem.testCases?.slice(0, 2));

  if (!getRunnerLanguages(problem).includes(language) || !testCases?.length
      || !validSubmissionCode(code) || !/^[$A-Z_a-z][$\w]*$/.test(functionName || '')
      ) return unavailable('This language is offline or the request is incomplete. Check the language and try again.');

  const runtime = runtimes[language];
  const mutatesInput = !definition.adaptation && slug === 'reverse-string';
  if (trace && compiled.includes(language)) code=await instrumentNative(language,code,functionName,edit);
  const native = compiled.includes(language) ? nativeRequest(language, definition, code, testCases, measure) : null;
  const content = native?.content ?? (language === 'JavaScript' ? executeJavaScript(functionName, mutatesInput, measure) : executePython(functionName, mutatesInput, trace, measure));
  let run, compilation;
  if (activeRuns >= maxConcurrentRuns()) return unavailable('All compilers are busy. Wait a few seconds and run again.');
  if (!reserve('runner')) return unavailable('The daily execution budget is used up. Browser practice is still available for JavaScript.');
  activeRuns += 1;
  try {
    const response = await fetch(process.env.PISTON_EXECUTE_URL, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(native ? 18000 : 6500),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: installed?.[language]?.name || runtime.name,
        version: installed?.[language]?.version || process.env[runtime.versionKey],
        files: [{ name: runtime.filename, content }],
        stdin: native?.stdin ?? JSON.stringify({ code, edit, inputs: testCases.map(({ input }) => Object.values(input)) }),
        run_timeout: language === 'Java' ? 3000 : 2000,
        run_memory_limit: (language === 'Java' || language === 'C#' ? 512 : 128) * 1024 * 1024,
      }),
    });
    if (!response.ok) return unavailable('The compiler service could not accept the job. Try again shortly.');
    ({ run, compile: compilation } = await response.json());
  } catch (error) {
    return unavailable(error.name === 'TimeoutError' ? 'The compiler did not respond in time. Please retry.' : 'The compiler service could not be reached. Please retry.');
  } finally {
    activeRuns -= 1;
  }

  if (compilation?.status === 'TO') return verdict('Time Limit Exceeded');
  if (compilation && (compilation.status || compilation.code !== 0)) {
    const diagnostic = (compilation.stderr || compilation.stdout || '').slice(0, 1000);
    return { ...verdict('Compile Error'), diagnostic };
  }
  if (!run) return verdict('Runner Unavailable');
  function stopped(status) {
    if (submit) return verdict(status);
    // Only a public replay can identify a crashing input. Never forward a
    // student's stderr or case index from a graded submission.
    const stderr = String(run.stderr || '');
    const marker = [...stderr.matchAll(/^@vdcase:(\d+)\s*$/gm)].at(-1);
    const index = Number(marker?.[1]);
    const item = testCases[index];
    const diagnostic = stderr.replace(/^@vd(?:case|step|ms):.*$/gm, '').trim().slice(-900) || run.message || verdictMessages[status];
    const results = item ? [{ case: index + 1, input: item.input, expected: item.expected, passed: false, error: diagnostic, ...(trace && {frames:readSnapshots(stderr)}) }] : [];
    return { ...verdict(status, results), diagnostic };
  }
  if (run.status === 'TO') return stopped('Time Limit Exceeded');
  // Source-file Java reports compilation errors during the run stage. Only
  // show run-stage diagnostics from public cases to keep private inputs private.
  if (language === 'Java' && /error: compilation failed/.test(run.stderr)) {
    return { ...verdict('Compile Error'), ...(!submit && { diagnostic: run.stderr.slice(0, 1000) }) };
  }
  if (run.status || run.code !== 0 || typeof run.stdout !== 'string') return stopped('Runtime Error');

  let output;
  try {
    output = native ? nativeResults(run.stdout, native.output, testCases.length) : JSON.parse(run.stdout.trim().split('\n').at(-1));
  } catch {
    return stopped('Runtime Error');
  }

  if (output?.syntaxError === true) return { ...verdict('Compile Error'),
    ...(!submit && { diagnostic: String(output.diagnostic || '').slice(0, 500) }) };
  if (!Array.isArray(output?.outputs) || output.outputs.length !== testCases.length) return verdict('Runtime Error');
  const times=measure ? [...String(run.stderr||'').matchAll(/^@vdms:([0-9.+e-]+)\s*$/gmi)].map(m=>Number(m[1])) : [];
  const results = testCases.map(({ input, expected }, index) => {
    const actual = output.outputs[index]?.actual;
    return { case: index + 1, passed: matches(definition.adaptation?'adapt':slug, actual, expected), input, expected, actual,
      ...(trace && {frames:readSnapshots(run.stderr)}),
      ...(measure && times.length===testCases.length && Number.isFinite(times[index]) && times[index]>=0 && {durationMs:times[index]}) };
  });
  const passed = results.filter((result) => result.passed).length;
  const status = passed === testCases.length ? 'Accepted' : 'Wrong Answer';
  const runtimeMs = Number.isFinite(run.cpu_time) ? run.cpu_time : null;
  if (submit) return { ...verdict(status), runtimeMs, message: `${passed} of ${testCases.length} server checks passed.` };
  if (!measure) return { ...verdict(status, results), runtimeMs };
  const sample = Number(/^@vdmem:(\d+)\s*$/m.exec(run.stderr || '')?.[1]);
  const memoryBytes = sample > 0 && Number.isSafeInteger(sample) ? sample : run.memory;
  const memoryLabel = sample > 0 ? ({
    Java: 'JVM heap in use', 'C#': 'Managed heap in use', JavaScript: 'Process resident memory',
  })[language] || 'Peak resident memory' : 'Judge process memory';
  return { ...verdict(status, results), runtimeMs,
    ...(Number.isFinite(memoryBytes) && memoryBytes > 0 && { memoryBytes, memoryLabel }) };
}
