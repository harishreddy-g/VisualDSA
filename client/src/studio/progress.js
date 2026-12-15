import { problemBank } from '../data/problemBank.js';
import { apiFetch } from '../config/api.js';
import { applyActivity } from '../../../shared/studioProgress.mjs';
export { advance, day } from '../../../shared/studioProgress.mjs';
import { guidedLessons, supplementalLessons } from '../data/guidedLessons.js';
import { studioMilestones, readSaved } from '../utils/learningProgress.js';

export const lessons = [...guidedLessons, ...supplementalLessons];
const catalog = problemBank.map(
  (p) =>
    lessons.find((l) => l.problemSlug === p.slug) || {
      problemSlug: p.slug,
      problemTitle: p.title,
      pattern: p.pattern || p.track,
      path: '/studio/learn/' + p.slug,
    },
);
export const stages = ['Observed', 'Understood', 'Implemented', 'Debugged', 'Mastered'];

export const skills = {
  'two-sum': 'Distinct indices',
  'binary-search': 'Search boundaries',
  'valid-palindrome': 'Skipping punctuation',
  'valid-parentheses': 'Bracket nesting',
  'sort-an-array': 'Numeric order',
  'merge-two-sorted-lists': 'Remaining nodes',
  'stack-commands': 'Stack order',
  'queue-commands': 'Queue order',
  'trie-queries': 'Word endings',
  'invert-binary-tree': 'Child positions',
  'number-of-islands': 'Connected cells',
  'linear-search': 'First match',
  'minimum-bracket-insertions': 'Unmatched brackets',
};

function storageKey() {
  const user = readSaved('user', {});
  return 'studio:v1:' + ((localStorage.getItem('token') && user.id) || 'guest');
}

export function loadStudio() {
  return readSaved(storageKey(), {});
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
  return [...summary.values()].sort((a, b) => b.due - a.due || b.count - a.count);
}

export function recordEvent(slug, type, passed, detail = '') {
  const data = loadStudio();
  const now = Date.now();
  const lesson = lessons.find((l) => l.problemSlug === slug);
  const { solved, traced } = studioMilestones();
  const event = {
    slug,
    type,
    passed,
    detail: String(detail).slice(0, 180),
    at: now,
    id:
      globalThis.crypto.randomUUID?.() ??
      Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join(''),
    observed: !!lesson && traced(lesson.id),
    implemented: solved.has(slug),
  };
  const key = storageKey();
  try {
    if (!key.endsWith(':guest')) {
      prepareMigration(key, data);
      const pending = readSaved(key + ':pending', []);
      localStorage.setItem(key + ':pending', JSON.stringify([...pending, event]));
      scheduleSync();
    }
    data[slug] = applyActivity(data[slug] || {}, event);
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event('studio-progress'));
  } catch {
    // A full browser store must not turn a successful judge run into a failure.
    window.dispatchEvent(new Event('studio-storage-error'));
  }
}

export function progressRows(now = Date.now()) {
  const { solved, traced } = studioMilestones();
  const data = loadStudio();
  return catalog.map((lesson) => {
    const slug = lesson.problemSlug;
    const record = data[slug] || {};
    const flags = [
      !!record.observed || (!!lesson.id && traced(lesson.id)),
      !!record.predicted,
      !!record.implemented || solved.has(slug),
      !!record.debugged,
      !!record.mastered,
    ];
    const next = [
      lesson.path,
      lesson.path,
      '/problems/' + slug,
      '/studio/break/' + slug,
      '/studio/change/' + slug,
    ];
    const missing = flags.findIndex((done) => !done);
    return {
      ...lesson,
      slug,
      record,
      flags,
      nextPath: next[missing] || lesson.path,
      ready: !!record.unlockAt && record.unlockAt <= now && !record.mastered,
    };
  });
}

export function reviewQueue(data = loadStudio(), now = Date.now()) {
  return Object.entries(data)
    .filter(([, record]) => record.errors)
    .map(([slug, record]) => ({ slug, ...record, dueNow: record.due <= now }))
    .sort((a, b) => Number(b.dueNow) - Number(a.dueNow) || a.due - b.due || b.errors - a.errors);
}

// Preserve the old browser journal once. Events after migration are retried
// by ID, so an interrupted request never counts the same miss twice.
function prepareMigration(key, data) {
  if (localStorage.getItem(key + ':legacy') !== null) return;
  localStorage.setItem(key + ':legacy', JSON.stringify(data));
}
let timer;
const syncing = new Set();
const statuses = new Map();
export const studioStatus = () =>
  statuses.get(storageKey()) ||
  (storageKey().endsWith(':guest') ? 'Saved on this device' : 'Syncing practice history…');
function scheduleSync() {
  clearTimeout(timer);
  const key = storageKey();
  statuses.set(key, 'Saving practice history…');
  timer = setTimeout(syncStudio, 400);
}
export async function syncStudio() {
  clearTimeout(timer);
  const key = storageKey(),
    token = localStorage.getItem('token');
  if (!token || key.endsWith(':guest') || syncing.has(key)) return;
  syncing.add(key);
  try {
    prepareMigration(key, loadStudio());
    const pending = readSaved(key + ':pending', []).slice(0, 100);
    const legacy = readSaved(key + ':legacy', {});
    const { records } = await apiFetch('/progress/me/studio', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ events: pending, legacy }),
    });
    if (storageKey() !== key || localStorage.getItem('token') !== token || !records) return;
    const ids = new Set(pending.map((e) => e.id));
    const remaining = readSaved(key + ':pending', []).filter((e) => !ids.has(e.id));
    for (const event of remaining) records[event.slug] = applyActivity(records[event.slug] || {}, event);
    localStorage.setItem(key, JSON.stringify(records));
    localStorage.setItem(key + ':pending', JSON.stringify(remaining));
    localStorage.setItem(key + ':legacy', '{}');
    statuses.set(key, 'Practice history synced to your account');
    if (remaining.length) scheduleSync();
  } catch {
    statuses.set(key, 'Saved on this device · Sync will retry when you reconnect');
  } finally {
    syncing.delete(key);
    window.dispatchEvent(new Event('studio-progress'));
  }
}
