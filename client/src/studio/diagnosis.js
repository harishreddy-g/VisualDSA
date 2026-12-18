import { parse } from '@babel/parser';

// Insert probes at statement boundaries without moving user statements across scopes.
// This instrumented copy is used for replay only, never for a submission verdict.
export function instrument(code) {
  if (code.length > 24000 || code.includes('__studioCapture')) throw new Error('Replay requires a smaller function without the reserved name __studioCapture.');
  const tree = parse(code, { strictMode: true });
  const changes = [];
  function names(pattern, scope, writable = true) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') scope.set(pattern.name, writable);
    if (pattern.type === 'VariableDeclaration') pattern.declarations.forEach(d => names(d.id, scope, pattern.kind !== 'const'));
    if (pattern.type === 'ArrayPattern') pattern.elements.forEach(e => names(e, scope, writable));
    if (pattern.type === 'ObjectPattern') pattern.properties.forEach(p => names(p.value, scope, writable));
    if (pattern.type === 'AssignmentPattern') names(pattern.left, scope, writable);
  }
  function capture(line, scope) {
    const keys = [...scope.keys()].slice(-16);
    const writes = keys.filter(k => scope.get(k)).map(k => JSON.stringify(k) + ':function(){' + k + '=arguments[0]}');
    const reads = keys.map(k => JSON.stringify(k) + ':()=>' + k);
    return '__studioCapture(' + line + ',{' + reads.join(',') + '},{' + writes.join(',') + '})';
  }
  function probe(offset, line, scope) {
    changes.push([offset, ';' + capture(line, scope) + ';']);
  }
  function visit(node, outer) {
    if (!node?.type) return;
    const scope = new Map(outer);
    node.params?.forEach(p => names(p, scope));
    if (node.params && node.body?.type === 'BlockStatement' && !node.async && !node.generator) {
      visit(node.body,scope);
      changes.push([node.body.end-1,'}finally{__studioCapture.depth--;}']);
      changes.unshift([node.body.directives?.at(-1)?.end ?? node.body.start+1,';__studioCapture.depth=(__studioCapture.depth||0)+1;try{']);
      return;
    }
    if (node.type.startsWith('For')) names(node.init || node.left, scope);
    if (node.type === 'BlockStatement') {
      for (const item of node.body) {
        probe(item.start, item.loc.start.line, scope);
        visit(item, scope);
        names(item, scope);
      }
      probe(node.end - 1, node.loc.end.line, scope);
      return;
    }
    // Preserve the condition / loop around a single statement. The snapshot
    // must fire only when that arm actually executes.
    const arms = node.type === 'IfStatement' ? [node.consequent, node.alternate]
      : ['ForStatement','ForOfStatement','ForInStatement','WhileStatement','DoWhileStatement'].includes(node.type) ? [node.body] : [];
    for (const arm of arms) {
      if (!arm || !['ExpressionStatement','ReturnStatement','ThrowStatement','BreakStatement','ContinueStatement'].includes(arm.type)) continue;
      changes.push([arm.start, '{' + capture(arm.loc.start.line, scope) + ';'], [arm.end, '}']);
    }
    if (node.type === 'ArrowFunctionExpression' && node.body.type !== 'BlockStatement') {
      changes.push([node.body.start, '(' + capture(node.body.loc.start.line, scope) + ','], [node.body.end, ')']);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(c => visit(c, scope));
      else if (child?.type) visit(child, scope);
    }
  }
  visit(tree.program, new Map());
  let offset = 0;
  const output = [];
  for (const [index, text] of changes.sort((a, b) => a[0] - b[0])) {
    output.push(code.slice(offset, index), text);
    offset = index;
  }
  output.push(code.slice(offset));
  return output.join('');
}

export function bounds(values) {
  return [Number(values.low ?? values.left ?? values.lo ?? values.l), Number(values.high ?? values.right ?? values.hi ?? values.r)];
}

// Stop at the first stable, incorrect output prefix, even when variable names differ.
// A temporary scratch array that later changes is not an output prefix.
function outputStep(frames, actual, diff) {
  const end = frames.length - 1;
  if (diff >= actual.length || end < 0) return end;
  const output = JSON.stringify(actual);
  const keys = Object.keys(frames[end].values).filter(key => frames[end].values[key] === output);
  let at = end;
  for (const key of keys) {
    let i = end - 1;
    while (i >= 0) {
      try {
        const previous = JSON.parse(frames[i].values[key]);
        if (!Array.isArray(previous) || previous.length <= diff ||
          JSON.stringify(previous.slice(0, diff + 1)) !== JSON.stringify(actual.slice(0, diff + 1))) break;
        i--;
      } catch { break; }
    }
    at = Math.min(at, i + 1);
  }
  return at;
}

export function diagnose(slug, result) {
  const { frames = [], actual, expected } = result;
  if (result.passed) return { at: 0, note: 'This input passes. A different sequence of operations can be valid.' };
  if (slug === 'binary-search' && expected >= 0) {
    const at = frames.findIndex(({ values }) => {
      const [low, high] = bounds(values);
      return Number.isInteger(low) && Number.isInteger(high) && (low > expected || high < expected);
    });
    if (at >= 0) return { at, note: 'Check the preceding update. These bounds now exclude the target at index ' + expected + ' under the inclusive range convention.' };
    const last = frames.findLastIndex(({ values }) => bounds(values).every(v => v === expected));
    if (last >= 0) return { at: last, note: 'One candidate remains at index ' + expected + '. Check the stopping condition and final comparison.' };
  }
  let at = Math.max(0, frames.length - 1);
  let note = result.error || 'Check the return value against the expected result.';
  if (!result.error && actual === undefined) note = 'Your function returned undefined. Check that every branch returns a value.';
  else if (slug === 'binary-search' && !result.error) {
    note = expected < 0 ? 'The target is absent. Return -1 after the search range is empty.'
      : 'The target is at index ' + expected + '. Check that each update keeps that index in range and that you test the last remaining candidate.';
  }
  else if (slug === 'linear-search' && expected >= 0 && result.input.nums[actual] === result.input.target && actual > expected)
    note = 'A later match replaced the first one. Stop when index ' + expected + ' matches.';
  else if (slug === 'valid-palindrome' && actual === false && /[^a-z0-9]/i.test(result.input.s))
    note = 'This input is a palindrome after removing punctuation and normalizing case. Check both pointers before comparing.';
  else if (slug === 'valid-parentheses' && actual === true)
    note = 'A close must match the most recent opening, and no openings can remain. Inspect the reference stack.';
  else if (slug === 'number-of-islands' && Number.isInteger(actual))
    note = actual > expected ? 'The count is too high. Check that each connected group is visited just once.' : 'The count is too low. Diagonal contact alone does not join two islands.';
  if (Array.isArray(actual) && Array.isArray(expected)) {
    const first = expected.findIndex((v, i) => JSON.stringify(v) !== JSON.stringify(actual[i]));
    const diff = first < 0 ? expected.length : first;
    at = Math.max(0, outputStep(frames, actual, diff));
    note = slug === 'two-sum' && actual.length === 2 && actual[0] === actual[1]
      ? 'The same index was returned twice. Check when the current item enters the lookup table.'
      : 'The first output difference is at index ' + diff + '. Check ordering and missing items.';
  }
  return { at, note };
}
