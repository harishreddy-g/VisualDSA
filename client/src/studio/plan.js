import { getLocalProblem, problemBank } from '../data/problemBank.js';

export function learningPlan(rows, submissions = [], now = Date.now()) {
  const scores = new Map();
  const solved = new Set();
  const actions = [];
  const recent = new Map(submissions.map((s) => [s.slug, s]));
  for (const { slug, record, flags, ready, nextPath } of rows) {
    const problem = getLocalProblem(slug);
    if (!problem) continue;
    const online = recent.get(slug);
    const done = flags[2] || online?.accepted > 0;
    if (done) solved.add(slug);
    const due = record.due <= now && record.errors > 0 && !record.mastered;
    const misses = Math.max(record.errors || 0, (online?.attempts || 0) - (online?.accepted || 0));
    const weight = Math.max(0, misses - (record.reviews || 0)) + (due ? 2 : 0);
    if (weight && !record.mastered) scores.set(problem.track, (scores.get(problem.track) || 0) + weight);
    if (ready)
      actions.push({
        slug,
        label: 'Check mastery',
        reason: 'Your delayed challenge is ready.',
        url: '/studio/change/' + slug,
        priority: 100,
      });
    else if (due)
      actions.push({
        slug,
        label: 'Review',
        reason: record.lastError?.category || 'Revisit a previous mistake.',
        url: '/studio/review/' + slug,
        priority: 70 + Math.min(weight, 20),
      });
    else if (!done && misses)
      actions.push({
        slug,
        label: 'Retry',
        reason: 'An exercise you attempted is still open.',
        url: '/problems/' + slug,
        priority: 50 + Math.min(misses, 15),
      });
    else if (!record.mastered && !record.unlockAt && (flags.some(Boolean) || done)) {
      const [label, reason, url] = !done && flags[0]
        ? ['Practice in code', 'You watched this example. Try solving it in your own words and code.', '/problems/' + slug]
        : !flags[0]
          ? ['Trace a solution', 'Follow the example and check why each step works.', nextPath]
          : !flags[1]
            ? ['Predict the next step', 'Turn on prediction mode and test your understanding before the next move.', nextPath]
            : !flags[3]
              ? ['Find a failing case', 'Test your approach on edge cases or try a prepared bug.', '/studio/break/' + slug]
              : ['Try a variation', 'Apply the pattern when one requirement changes.', '/studio/change/' + slug];
      actions.push({
        slug, label, reason, url,
        priority: done ? 12 : 20,
      });
    }
  }
  const weak = [...scores].sort((a, b) => b[1] - a[1]).map(([topic]) => topic);
  const queue = actions.sort((a, b) => b.priority - a.priority).slice(0, 2);
  const available = problemBank.filter((p) => !solved.has(p.slug) && !queue.some((q) => q.slug === p.slug));
  for (const topic of [...weak, null, null, null]) {
    if (queue.length === 3) break;
    const at = available.findIndex((p) => !topic || p.track === topic);
    if (at < 0) continue;
    const p = available.splice(at, 1)[0];
    queue.push({
      slug: p.slug,
      label: 'Learn & visualize',
      reason: topic
        ? 'Extra practice in ' + topic + ' based on recent mistakes.'
        : 'Next unsolved exercise in roadmap order.',
      url: rows.find((r) => r.slug === p.slug)?.path || '/problems/' + p.slug,
    });
  }
  return { weak, queue };
}
