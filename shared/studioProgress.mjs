export const day = 86400000;
// Group only observable mistakes. An incorrect output alone cannot prove a cause.
function errorKind(type, detail) {
  if (type === 'predict') return 'Step prediction';
  if (type === 'review') return 'Output prediction';
  if (type === 'variation' || type === 'retest') return 'Changed requirements';
  if (detail.includes('bounds now exclude')) return 'Pointer movement';
  if (detail.includes('One candidate remains')) return 'Boundary checks';
  if (detail.includes('index was returned twice')) return 'Reused index';
  if (detail.includes('Compile Error')) return 'Syntax';
  if (detail.includes('Time Limit')) return 'Time limit';
  if (detail.includes('Runtime Error')) return 'Runtime error';
  if (detail.includes('output difference')) return 'Output order or length';
  return 'Incorrect result';
}

// Keep aggregate counts and a bounded journal. Never persist a submission or its input here.
export function advance(record, type, passed, detail, now) {
  const next = { ...record };
  if (type === 'trace' && passed) next.observed = true;
  if (type === 'submission' && passed) next.implemented = true;
  if (type === 'predict' && passed) next.predicted = true;
  if (type === 'break' && passed) next.debugged = true;
  if (type === 'variation' && passed) next.adapted = true;
  if (type === 'retest' && passed && next.unlockAt <= now) next.mastered = true;
  if (!passed) {
    const category = errorKind(type, detail);
    next.categories = { ...record.categories, [category]: (record.categories?.[category] || 0) + 1 };
    next.errors = (next.errors || 0) + 1;
    next.reviews = 0;
    next.due = now;
    next.lastError = { type, category, detail, at: now };
  } else if (next.errors && next.due <= now && ['review', 'retest'].includes(type)) {
    next.reviews = (next.reviews || 0) + 1;
    next.due = now + day * [1, 3, 7, 14][Math.min(next.reviews - 1, 3)];
  }
  next.journal = [{ type, passed, detail, at: now }, ...(record.journal || [])].slice(0, 12);
  return next;
}

export function applyActivity(record, event) {
  const { type, passed, detail, at } = event;
  const next = advance(record, type, passed, detail, at);
  if (event.observed) next.observed = true;
  if (event.implemented) next.implemented = true;
  if (!next.unlockAt && next.observed && next.implemented && next.predicted && next.debugged && next.adapted)
    next.unlockAt = at + 3 * day;
  return next;
}
