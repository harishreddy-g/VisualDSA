self.onmessage = ({ data: { code, functionName, testCases, compare } }) => {
  let makeSolution;
  try {
    makeSolution = new Function(`"use strict";\n${code}\n;return ${functionName};`);
  } catch {
    self.postMessage({ status: 'Compile Error', message: 'Check your JavaScript syntax.', results: [] });
    return;
  }

  const stringify = JSON.stringify;
  const parse = JSON.parse;
  const copy = structuredClone;
  const results = testCases.map(({ input, expected }, index) => {
    const args = Object.values(copy(input));
    try {
      const returned = makeSolution()(...args);
      const actual = returned;
      const result = stringify(actual);
      const expectedResult = stringify(expected);
      const passed = compare === 'unordered-pair' && Array.isArray(actual) && actual.length === 2
        ? (actual[0] === expected[0] && actual[1] === expected[1]) || (actual[0] === expected[1] && actual[1] === expected[0])
        : result === expectedResult;
      const display = result === undefined ? undefined : result.length > 5000 ? 'Output is too large to display.' : parse(result);
      return { case: index + 1, input, expected, passed, actual: display };
    } catch (error) {
      return { case: index + 1, input, expected, passed: false, error: String(error?.message || 'Execution failed.').slice(0, 500) };
    }
  });

  const status = results.some((result) => result.error) ? 'Runtime Error'
    : results.every((result) => result.passed) ? 'Accepted' : 'Wrong Answer';
  self.postMessage({ status, results });
};
