// A small comparison grammar over recorded values. No student expression is executed.
const identifier = '[a-zA-Z_$][\\w$]*';
const operand = '(?:(?:(?:prev|initial)\\.)?' + identifier + '(?:\\.length)?|-?\\d+)';
const relation = new RegExp('^(' + operand + ')\\s*(<=|>=|==|!=|<|>)\\s*(' + operand + ')(?:\\s*([+-])\\s*(\\d+))?$');

function valueOf(token, frames, index, language) {
  if (/^-?\d+$/.test(token)) return Number(token);
  const parts = token.split('.');
  if (parts[0] === 'initial' && parts.length > 1) {
    index = 0;
    parts.shift();
  } else if (parts[0] === 'prev' && parts.length > 1) {
    index--;
    parts.shift();
  }
  const values = frames[index]?.values;
  if (!values || !Object.hasOwn(values, parts[0])) return;
  const raw = values[parts[0]];
  if (raw === '?' || raw === 'undefined' || raw.length >= (language === 'JavaScript' ? 240 : 96)) return;
  if (!parts[1]) return /^-?\d+$/.test(raw) ? Number(raw) : raw;
  try {
    const decoded = JSON.parse(raw);
    if (Array.isArray(decoded)) {
      if (decoded.length >= 16 && ['C', 'C++', 'C#'].includes(language)) return;
      return decoded.length;
    }
    if (typeof decoded === 'string') return decoded.length;
  } catch { /* Native string values do not carry type information. */ }
}

function compare(a, op, b) {
  if (op === '==') return a === b;
  if (op === '!=') return a !== b;
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return;
  if (op === '<') return a < b;
  if (op === '<=') return a <= b;
  if (op === '>') return a > b;
  return a >= b;
}

export function checkInvariant(frames, rule, language, line) {
  const match = relation.exec(rule.trim());
  if (!match) return { error: 'Compare two values, for example i >= 0 or left <= right + 1.' };
  const [, lhs, op, rhs, sign, amount] = match;
  let checked = 0;
  let skipped = 0;
  for (const [at, frame] of frames.entries()) {
    if (line && frame.line !== Number(line)) continue;
    const a = valueOf(lhs, frames, at, language);
    let b = valueOf(rhs, frames, at, language);
    if (sign) b = Number.isSafeInteger(b) ? b + Number(sign + amount) : undefined;
    const ok = a === undefined || b === undefined ? undefined : compare(a, op, b);
    if (ok === undefined) { skipped++; continue; }
    checked++;
    if (!ok) return { at, checked, skipped, detail: String(a) + ' ' + op + ' ' + String(b) };
  }
  return checked ? { checked, skipped } : { error: 'No comparable snapshots. Check spelling, scope, value type and the selected line.' };
}

export function recommendedRules(result, slug, language) {
  const { frames, expected, input } = result;
  const names = [...new Set(frames.flatMap(f => Object.keys(f.values)))].filter(k => /^[a-zA-Z_$][\w$]*$/.test(k));
  const rules = [];
  function offer(rule, why) {
    if (!checkInvariant(frames, rule, language).error && !rules.some(row => row.rule === rule))
      rules.push({ rule, why });
  }
  const left = names.find(k => /^(lo|low|left|l)$/.test(k));
  const right = names.find(k => /^(hi|high|right|r)$/.test(k));
  if (slug === 'binary-search' && expected >= 0) {
    if (left) offer(left + ' <= ' + expected, 'An inclusive search must keep the target in range until it is found.');
    if (right) offer(right + ' >= ' + expected, 'Check that the upper bound still includes the matching index.');
  }
  if (left && right) offer(left + ' <= ' + right + ' + 1', 'For a shrinking range, the ends should cross by at most one.');
  const collection = names.find(k => Array.isArray(input[k]) || typeof input[k] === 'string');
  const index = names.find(k => /^(i|index|mid|start|front|pos)$/.test(k));
  if (index && collection) offer(index + ' < ' + collection + '.length', 'Try this on a line where the collection is indexed. A final loop counter may reach its length.');
  for (const key of names.filter(k => /^(low|left|lo|i|index|start|count|size|depth|length|len|head|front|end|pos|mid)$/i.test(k))) {
    offer(key + ' >= 0', 'Use this when negative values are outside the intended range.');
    offer(key + ' >= prev.' + key, 'For a forward scan, check that this value never moves backwards.');
  }
  if (collection) offer(collection + '.length == initial.' + collection + '.length', 'Check whether this input keeps its original length.');
  for (const key of names.filter(k => Object.hasOwn(input, k))) {
    offer(key + ' == initial.' + key, 'Use this when the original input should stay unchanged.');
  }
  if (!rules.length && names.length) offer(names[0] + ' == prev.' + names[0], 'Find the first change to this value.');
  return rules.slice(0, 10);
}
