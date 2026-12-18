import { apiFetch } from '../config/api.js';
import { lessonProgressFields } from '../../../shared/lessonProgressFields.mjs';

export function readSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// Legacy device history belongs to guest mode. Keep signed-in work separate.
export function activityKey(name) {
  const id=accountCacheKey();
  return id ? id+':'+name : name;
}

export function readSubmissions(slug) {
  const entries = readSaved(activityKey('submissions:'+slug), []);
  return Array.isArray(entries) ? entries : [];
}

export function mergeSubmissionHistory(...histories) {
  const unique = new Map();
  for (const history of histories) {
    for (const entry of history) {
      const id = entry.id || entry._id;
      if (!unique.has(id)) unique.set(id, entry);
    }
  }
  return [...unique.values()].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)).slice(0, 20);
}

export function saveSubmission(slug, submission) {
  const history = [submission, ...readSubmissions(slug)].slice(0, 20);
  localStorage.setItem(activityKey('submissions:'+slug), JSON.stringify(history));
  if (submission.status === 'Accepted') {
    const solves = { ...readSaved(activityKey('practiceSolves'), {}), [slug]: submission.createdAt };
    const days = [...new Set([...readSaved(activityKey('practiceDays'), []), submission.createdAt.slice(0, 10)])];
    localStorage.setItem(activityKey('practiceSolves'), JSON.stringify(solves));
    localStorage.setItem(activityKey('practiceDays'), JSON.stringify(days));
  }
  return history;
}

export function readLessonProgress(lessonId) {
  return readSaved(`lesson:${lessonId}`, {});
}

export function saveLessonProgress(lessonId, patch) {
  const next = { ...readLessonProgress(lessonId), ...patch };
  localStorage.setItem(`lesson:${lessonId}`, JSON.stringify(next));
}

function accountCacheKey() {
  const user = readSaved('user', null);
  return localStorage.getItem('token') && user?.id ? `account-progress:${user.id}` : null;
}

function readAccountProgress() {
  const key = accountCacheKey();
  return key ? readSaved(key, {}) : {};
}

// Studio events follow one account across devices. Only the guest view
// should inherit device-wide solves from the original practice workspace.
export function studioMilestones() {
  if (!accountCacheKey()) return { solved: new Set(getLearnerSolvedSlugs()), traced: hasTracedLesson };
  const account = readAccountProgress();
  return {
    solved: new Set(Object.keys(account.accepted || {})),
    traced: id => !!account[lessonProgressFields[id]],
  };
}

export function getLearnerSolvedSlugs() {
  const browserSolves = readSaved(activityKey('solvedProblems'), []);
  return [...new Set([...(Array.isArray(browserSolves) ? browserSolves : []), ...Object.keys(readAccountProgress().accepted || {})])];
}

export function hasTracedLesson(lessonId) {
  return Boolean(readLessonProgress(lessonId).traced || readAccountProgress()[lessonProgressFields[lessonId]]);
}

export async function syncAccountProgress() {
  const key = accountCacheKey();
  if (!key) return;
  const token = localStorage.getItem('token');
  const progress = await apiFetch('/progress/me', { signal: AbortSignal.timeout(4000) });
  if (token !== localStorage.getItem('token')) return;
  const cached = readAccountProgress();
  const accepted = { ...progress.accepted };
  for (const [slug, timestamp] of Object.entries(cached.accepted || {})) {
    const serverTimestamp = accepted[slug];
    if (!serverTimestamp || timestamp > serverTimestamp) accepted[slug] = timestamp;
  }
  const completed = Object.fromEntries(Object.values(lessonProgressFields).map((field) => [field, Boolean(progress[field] || cached[field])]));
  const activityDays = [...new Set([...(progress.activityDays || []), ...(cached.activityDays || [])])];
  localStorage.setItem(key, JSON.stringify({ ...progress, ...completed, accepted, activityDays }));
  await Promise.allSettled(Object.keys(lessonProgressFields).filter((lessonId) => readLessonProgress(lessonId).traced)
    .map(syncLessonCompletion));
}

export async function syncLessonCompletion(lessonId) {
  const key = accountCacheKey();
  const field = lessonProgressFields[lessonId];
  if (!key || !field || readAccountProgress()[field]) return;
  const token = localStorage.getItem('token');
  const path = lessonId === 'stack' ? '/progress/me/stack-lesson' : `/progress/me/lessons/${lessonId}`;
  await apiFetch(path, { method: 'PUT', signal: AbortSignal.timeout(4000) });
  if (token === localStorage.getItem('token')) {
    localStorage.setItem(key, JSON.stringify({ ...readAccountProgress(), [field]: true }));
  }
}

export function saveOnlineSolve(slug, createdAt) {
  const key = accountCacheKey();
  if (!key) return;
  const progress = readAccountProgress();
  const activityDays = [...new Set([...(progress.activityDays || []), createdAt.slice(0, 10)])];
  const latest = progress.accepted?.[slug];
  const accepted = { ...progress.accepted, [slug]: latest > createdAt ? latest : createdAt };
  localStorage.setItem(key, JSON.stringify({ ...progress, accepted, activityDays }));
}

export function recentSolves(problems) {
  const online = readAccountProgress().accepted || {};
  const local = readSaved(activityKey('practiceSolves'), {});
  return problems.flatMap((problem) => {
    const accepted = readSubmissions(problem.slug).find(({ status }) => status === 'Accepted');
    const latest = [local[problem.slug], accepted?.createdAt, online[problem.slug]].filter(Boolean).sort().at(-1);
    return latest ? [{ ...problem, solvedAt: latest }] : [];
  }).sort((left, right) => Date.parse(right.solvedAt) - Date.parse(left.solvedAt));
}

export function getPracticeStreak(problems, now = new Date()) {
  const days = new Set([...(readAccountProgress().activityDays || []), ...readSaved(activityKey('practiceDays'), [])]);
  for (const { slug } of problems) {
    for (const { createdAt, status } of readSubmissions(slug)) {
      if (createdAt && status === 'Accepted') days.add(createdAt.slice(0, 10));
    }
  }
  const day = new Date(now);
  if (!days.has(day.toISOString().slice(0, 10))) day.setUTCDate(day.getUTCDate() - 1);

  let streak = 0;
  while (days.has(day.toISOString().slice(0, 10))) {
    streak += 1;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return streak;
}
