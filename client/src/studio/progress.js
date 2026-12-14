import { guidedLessons, supplementalLessons } from '../data/guidedLessons.js';
import { getLearnerSolvedSlugs, hasTracedLesson, readSaved } from '../utils/learningProgress.js';

export const lessons = [...guidedLessons, ...supplementalLessons];
export const day = 86400000;
export const stages = ['Observed', 'Understood', 'Implemented', 'Debugged', 'Mastered'];

export const skills = {
  'two-sum': 'Distinct indices', 'binary-search': 'Search boundaries',
  'valid-palindrome': 'Skipping punctuation', 'valid-parentheses': 'Bracket nesting',
  'sort-an-array': 'Numeric order', 'merge-two-sorted-lists': 'Remaining nodes',
  'stack-commands': 'Stack order', 'queue-commands': 'Queue order',
  'trie-queries': 'Word endings', 'invert-binary-tree': 'Child positions',
  'number-of-islands': 'Connected cells', 'linear-search': 'First match',
  'minimum-bracket-insertions': 'Unmatched brackets',
};

function storageKey() {
  const user = readSaved('user', {});
  return 'studio:v1:' + ((localStorage.getItem('token') && user.id) || 'guest');
}

export function loadStudio() {
  return readSaved(storageKey(), {});
}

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

export function recurringMistakes(queue) {
  const summary = new Map();
  for (const entry of queue) {
    const categories = entry.categories || { 'Incorrect result': entry.errors };
    for (const [name, count] of Object.entries(categories)) {
      const group = summary.get(name) || { name, count: 0, slug: entry.slug, due: 0, problems: 0 };
      group.count += count;
      group.problems++;
      if (entry.dueNow) group.due++;
      summary.set(name, group);
    }
  }
  return [...summary.values()].sort((a,b) => b.due - a.due || b.count - a.count);
}

// Keep aggregate counts and a bounded journal. Never persist a submission or its input here.
export function advance(record, type, passed, detail, now) {
  const next = { ...record };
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

export function recordEvent(slug, type, passed, detail = '') {
  const data = loadStudio();
  const now = Date.now();
  const entry = advance(data[slug] || {}, type, passed, String(detail).slice(0, 180), now);
  data[slug] = entry;
  const lesson = lessons.find(l => l.problemSlug === slug);
  if (lesson && !entry.unlockAt && entry.predicted && entry.debugged && entry.adapted &&
    hasTracedLesson(lesson.id) && getLearnerSolvedSlugs().includes(slug)) {
    entry.unlockAt = now + 3 * day;
  }
  try {
    localStorage.setItem(storageKey(), JSON.stringify(data));
    window.dispatchEvent(new Event('studio-progress'));
  } catch {
    // A full browser store must not turn a successful judge run into a failure.
    window.dispatchEvent(new Event('studio-storage-error'));
  }
}

export function progressRows(now = Date.now()) {
  const solved = new Set(getLearnerSolvedSlugs());
  const data = loadStudio();
  return lessons.map(lesson => {
    const slug = lesson.problemSlug;
    const record = data[slug] || {};
    const flags = [hasTracedLesson(lesson.id), !!record.predicted, solved.has(slug), !!record.debugged, !!record.mastered];
    const next = [lesson.path, lesson.path, '/problems/' + slug, '/studio/break/' + slug, '/studio/change/' + slug];
    const missing = flags.findIndex(done => !done);
    return { ...lesson, slug, record, flags, nextPath: next[missing] || lesson.path,
      ready: !!record.unlockAt && record.unlockAt <= now && !record.mastered };
  });
}

export function reviewQueue(data = loadStudio(), now = Date.now()) {
  return Object.entries(data).filter(([, record]) => record.errors)
    .map(([slug, record]) => ({ slug, ...record, dueNow: record.due <= now }))
    .sort((a, b) => Number(b.dueNow) - Number(a.dueNow) || a.due - b.due || b.errors - a.errors);
}
