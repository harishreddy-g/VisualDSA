// Per-process budgets and telemetry. Never retain request bodies, URLs or user identifiers.
const started = Date.now();
const totals = { requests: 0, failures: 0, throttled: 0, inFlight: 0, peak: 0, runnerFailures: 0, aiFailures: 0 };
const bounds = [25, 100, 250, 500, 1000, 3000, 10000, Infinity];
const buckets = bounds.map(() => 0);
const incidents = [];
let today;
let usage;
function daily() {
  const date = new Date().toISOString().slice(0, 10);
  if (date !== today) {
    today = date;
    usage = { runner: 0, ai: 0 };
  }
  return usage;
}
const limit = (kind) => {
  const value = Number(process.env[kind.toUpperCase() + '_DAILY_LIMIT']);
  return Number.isSafeInteger(value) && value >= 0 ? value : kind === 'ai' ? 500 : 5000;
};
export function reserve(kind) {
  if (daily()[kind] >= limit(kind)) return false;
  usage[kind]++;
  return true;
}
export function failure(kind) {
  totals[kind + 'Failures']++;
}
export function observe(req, res, next) {
  const start = performance.now();
  totals.requests++;
  totals.peak = Math.max(totals.peak, ++totals.inFlight);
  res.once('close', () => {
    totals.inFlight--;
    const elapsed = performance.now() - start;
    buckets[bounds.findIndex((n) => elapsed <= n)]++;
    if (res.statusCode === 429) totals.throttled++;
    if (res.statusCode >= 500 || !res.writableFinished) {
      totals.failures++;
      incidents.unshift({
        at: new Date(),
        method: req.method,
        route: req.route?.path || 'middleware',
        status: res.writableFinished ? res.statusCode : 499,
      });
      incidents.length = Math.min(incidents.length, 20);
    }
  });
  next();
}
export function metrics() {
  const used = daily();
  return {
    started,
    ...totals,
    today,
    used,
    limits: { ai: limit('ai'), runner: limit('runner') },
    latency: bounds.map((n, i) => ({ upToMs: Number.isFinite(n) ? n : 'above', count: buckets[i] })),
    incidents,
  };
}
