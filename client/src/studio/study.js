import { owner } from './notebook.js';

export const tasks = {
  run: 'Run a problem example',
  replay: 'Start a replay in Practice lab',
  review: 'Find your mistake reviews',
};

const key = () => 'study:' + owner();
export function currentStudy() {
  try {
    if (owner() === 'guest') return null;
    const data = JSON.parse(sessionStorage.getItem(key()));
    if (!Number.isFinite(data?.start) || !Array.isArray(data.completed)) return null;
    return { start: data.start, completed: Object.keys(tasks).filter(t => data.completed.includes(t)) };
  } catch {
    return null;
  }
}

export function updateStudy(session) {
  if (owner() === 'guest') return false;
  try {
    if (session) sessionStorage.setItem(key(), JSON.stringify(session));
    else sessionStorage.removeItem(key());
    window.dispatchEvent(new Event('study-progress'));
    return true;
  } catch {
    return false;
  }
}

// Completion is recorded independently of whether the progress banner has mounted.
export function completeStudyTask(task) {
  const session = currentStudy();
  if (!session || !Object.hasOwn(tasks, task) || session.completed.includes(task)) return;
  updateStudy({ ...session, completed: [...session.completed, task] });
}

export function studyResponse(session, rating, friction, now = Date.now()) {
  return {
    consent: true,
    completed: session.completed,
    rating: Number(rating),
    friction,
    seconds: Math.max(0, Math.min(3600, Math.round((now - session.start) / 1000))),
  };
}
