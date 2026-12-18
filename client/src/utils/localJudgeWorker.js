self.onmessage = ({ data: { code, functionName, testCases, compare, trace, measure, edit } }) => {
  let makeSolution;
  try {
    makeSolution = new Function(...(trace ? ['__studioCapture'] : []), `"use strict";\n${code}\n;return ${functionName};`);
  } catch (error) {
    self.postMessage({ status: 'Compile Error', message: 'Check your JavaScript syntax.', diagnostic: error.message, results: [] });
    return;
  }

  const stringify = JSON.stringify;
  const parse = JSON.parse;
  const copy = structuredClone;
  const results = testCases.map(({ input, expected }, index) => {
    const args = Object.values(copy(input));
    const frames = [];
    function capture(line, read, writes = {}) {
      if (frames.length >= 160) return;
      const values = Object.create(null);
      const editable = [];
      for (const [key, get] of Object.entries(read)) {
        try {
          let item = get();
          if (Number.isSafeInteger(item) && Object.hasOwn(writes, key) && /^[a-zA-Z_$][\w$]{0,79}$/.test(key)) {
            editable.push(key);
            if (edit?.step === frames.length && edit.name === key) {
              writes[key](edit.value);
              item = get();
            }
          }
          const value = item instanceof Map || item instanceof Set ? [...item] : item;
          values[key] = (stringify(value) ?? 'undefined').slice(0, 240);
        } catch { /* Uninitialized binding or cyclic structure. */ }
      }
      frames.push({ line, values, editable, depth: capture.depth || 1 });
    }
    try {
      const solve = trace ? makeSolution(capture) : makeSolution();
      const start=measure ? performance.now() : 0;
      const returned = solve(...args);
      let durationMs=measure ? performance.now()-start : 0;
      let runs=1;
      if (measure && durationMs<2) {
        // Batch small calls to overcome browser clock granularity. Copy
        // arguments before timing to support in-place solutions.
        const samples=Array.from({length:128},()=>Object.values(copy(input)));
        const before=performance.now();
        for (const sample of samples) solve(...sample);
        durationMs+=performance.now()-before;
        runs+=samples.length;
      }
      const actual = functionName === 'reverseString' && returned === undefined ? args[0] : returned;
      const result = stringify(actual);
      const expectedResult = stringify(expected);
      const passed = compare === 'unordered-pair' && Array.isArray(actual) && actual.length === 2
        ? (actual[0] === expected[0] && actual[1] === expected[1]) || (actual[0] === expected[1] && actual[1] === expected[0])
        : result === expectedResult;
      const display = result === undefined ? undefined : result.length > 5000 ? 'Output is too large to display.' : parse(result);
      return { case: index + 1, input, expected, passed, actual: display, ...(measure && {durationMs:durationMs/runs, runs}), ...(trace && { frames }) };
    } catch (error) {
      return { case: index + 1, input, expected, passed: false, error: String(error?.message || 'Execution failed.').slice(0, 500), ...(trace && { frames }) };
    }
  });

  const status = results.some((result) => result.error) ? 'Runtime Error'
    : results.every((result) => result.passed) ? 'Accepted' : 'Wrong Answer';
  self.postMessage({ status, results });
};
