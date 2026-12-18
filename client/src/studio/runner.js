import { apiFetch } from '../config/api.js';
import { runJavaScriptLocally } from '../utils/localJudge.js';
import { referenceFrames } from './challenges.js';
import { simplerCases } from './explore.js';

export async function runChecks(problem, attempt, cases, signal, mode = 'probe', index = 0, edit) {
  const { language, code } = attempt;
  // Keep device-only JavaScript off the network. Online submissions can also
  // measure process memory in the same sandbox used for grading.
  const onlineTiming = mode === 'benchmark' && attempt.source !== 'local' && !!attempt.submission;
  if (language === 'JavaScript' && !onlineTiming) {
    const source = mode === 'trace' ? (await import('./diagnosis.js')).instrument(code) : code;
    return runJavaScriptLocally(source, mode === 'adapt' ? 'adapt' : problem.functionName, cases, {
      compare: mode === 'adapt' ? undefined : problem.comparison,
      signal,
      trace: mode === 'trace',
      edit,
      measure: mode === 'benchmark',
    });
  }
  return apiFetch('/practice/' + problem.slug + '/' + mode, {
    method: 'POST',
    signal,
    body: JSON.stringify({
      language,
      code,
      cases: cases.map(({ input, expected }) => ({ input, expected })),
      index,
      edit,
    }),
  });
}

export async function replayCase(problem, attempt, example, signal) {
  const { slug } = problem;
  const { bounds, diagnose } = await import('./diagnosis.js');
  const traced = await runChecks(problem, attempt, [example], signal, 'trace');
  const result = traced.results?.[0];
  if (
    !result?.frames?.length ||
    result.passed !== example.passed ||
    Boolean(result.error) !== Boolean(example.error) ||
    JSON.stringify(result.actual) !== JSON.stringify(example.actual)
  )
    throw new Error(
      'A reliable replay was unavailable. Check the input and output below, or try a smaller example with a block body.',
    );
  const diagnosis = diagnose(slug, result);
  if (example.reason && !example.passed) diagnosis.note += ' ' + example.reason;
  return {
    result,
    code: attempt.code,
    language: attempt.language,
    bounds,
    diagnosis,
    reference: referenceFrames(slug, example.input, example.expected),
  };
}

// One extra batch keeps the online compiler cost predictable. Only show a
// smaller witness if running the same submission reproduces the same failure.
export async function simplify(problem, attempt, example, signal) {
  const tests = simplerCases(problem.slug, example.input);
  if (!tests.length) return null;
  const checked = await runChecks(problem, attempt, tests, signal);
  return checked.results?.find((r) => !r.passed && Boolean(r.error) === Boolean(example.error));
}
