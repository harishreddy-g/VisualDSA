// Read-only, bounded smoke load against the developer's local API.
import assert from 'node:assert/strict';
const port = Number(process.env.VISUALDSA_LOAD_PORT || 5000);
assert(Number.isInteger(port) && port >= 1024 && port <= 65535);
const paths = ['/health', '/problems?compact=1', '/problems/binary-search', '/problems/bundles-join-ropes'];
const results = paths.map(() => []);
let next = 0;
async function worker() {
  while (next < 120) {
    const i = next++ % paths.length;
    const start = performance.now();
    const response = await fetch('http://127.0.0.1:' + port + '/api' + paths[i], {
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200, paths[i]);
    const body = await response.json();
    if (i === 1) assert(body.length >= 500 && !body.some((p) => p.testCases || p.solution || p.starterCode));
    if (i > 1) assert.equal('/problems/' + body.slug, paths[i]);
    results[i].push(Math.round(performance.now() - start));
  }
}
const start = performance.now();
await Promise.all(Array.from({ length: 6 }, worker));
console.table(
  results.map((times, i) => {
    times.sort((a, b) => a - b);
    return {
      endpoint: paths[i],
      requests: times.length,
      medianMs: times[14],
      p95Ms: times[28],
      maxMs: times.at(-1),
    };
  }),
);
console.log('120 reads at concurrency 6 completed in', Math.round(performance.now() - start), 'ms');
