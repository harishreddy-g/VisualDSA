import { edgeCase } from './edgeCases.js';

export function studyGuide(problem, cases) {
  const sample = edgeCase(problem) || cases.find(c => JSON.stringify(c.expected) !== JSON.stringify(cases[0].expected)) || cases[0];
  const pattern = problem.pattern || problem.track || problem.tags?.[0];
  return {
    sample,
    prompt: sample.reason || problem.hints?.[0],
    pattern,
    idea: problem.approach?.explanation || problem.hints?.at(-1),
  };
}

// This is a writing checklist, never a claim that a student's reasoning is correct.
export function explanationChecks(text, problem) {
  const terms = [problem.functionName, ...Object.keys(problem.testCases[0].input), ...(problem.pattern || problem.track || '').split(/\s+/)];
  return [
    [terms.some(term => term.length > 1 && text.toLowerCase().includes(term.toLowerCase())), 'Name the pattern or the input you use.'],
    [/\b(because|since|always|maintain|ensure|invariant|therefore|guarantee|remains?)\b/i.test(text), 'Explain why a key step is correct.'],
    [/\b(example|case|empty|single|duplicate|boundary|zero|negative)\b|\[.*\]/i.test(text), 'Trace a concrete edge case.'],
    [/\bO\s*\([^)]*\)|\b(linear|quadratic|logarithmic|constant)\b/i.test(text) && /\b(memory|space|storage)\b/i.test(text), 'Discuss time and extra space.'],
  ];
}

export function compareChecks(before, after, cases) {
  const find = (batch, index) => batch.results?.find(row => row.case === index + 1);
  const rows = cases.map((test, i) => ({ test, original: find(before, i), revision: find(after, i) }));
  return {
    rows,
    before: rows.filter(row => row.original?.passed).length,
    after: rows.filter(row => row.revision?.passed).length,
    regressions: rows.filter(row => row.original?.passed && row.revision && !row.revision.passed).length,
    passed: rows.length > 0 && rows.every(row => row.revision?.passed === true),
  };
}
