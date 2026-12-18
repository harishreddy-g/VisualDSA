// Independent, small exhaustive checks. Large cases have closed-form answers so
// the judge never needs to run a learner's algorithm to compute its target.
function longestMatch(items, matches) {
  for (let width = items.length; width; width--)
    for (let i = 0; i + width <= items.length; i++)
      if (matches(items.slice(i, i + width))) return width;
  return 0;
}
function bestPay(pay, rest, i = 0) {
  if (i >= pay.length) return 0;
  return Math.max(bestPay(pay, rest, i + 1), pay[i] + bestPay(pay, rest, i + rest[i] + 1));
}

const oracles = {
  'cache-span': ({ files, limit }) => longestMatch(files, part => new Set(part).size <= limit),
  'repair-shifts': ({ pay, rest }) => bestPay(pay, rest),
  'station-express': ({ express }) => {
    // Relax all outgoing connections until no simple path can improve.
    const dist = express.map((_, i) => i);
    for (let n = 1; n < express.length; n++)
      express.forEach((to, i) => {
        for (const j of [i - 1, i + 1, to])
          if (j >= 0 && j < dist.length) dist[j] = Math.min(dist[j], dist[i] + 1);
      });
    return dist.at(-1);
  },
  'upload-credits': ({ fees, credits }) => [...fees].sort((a, b) => b - a).slice(credits).reduce((a,b) => a+b, 0),
  'village-signal': ({ sites, radius }) => {
    let best = sites.length;
    for (let mask = 1; mask < 2 ** sites.length; mask++) {
      const towers = sites.filter((_, i) => mask & (1 << i));
      if (towers.length < best && sites.every(x => towers.some(y => Math.abs(x-y) <= radius))) best = towers.length;
    }
    return best;
  },
  'drone-loop': ({ moves }) => longestMatch(moves, part => {
    const count = c => part.split(c).length;
    return count('E') === count('W') && count('N') === count('S');
  }),
};

const range = (n, fn) => Array.from({length:n}, (_,i) => fn(i));
// Native adapters send one escaped newline per value. Keep long fixtures
// compact to leave space for source and wrappers in a 100 KiB request.
const stress = {
  'cache-span': [{files:range(20000, i => i % 9), limit:8}, 8],
  'repair-shifts': [{pay:Array(10000).fill(9), rest:Array(10000).fill(2)}, 30006],
  'station-express': [{express:range(20000, i => i % 20 === 0 ? Math.min(i+20, 19999) : 0)}, 1000],
  'upload-credits': [{fees:range(20000, i => i % 2 ? 9 : 1), credits:9999}, 10009],
  'village-signal': [{sites:range(20000, i => Math.floor(i/2000)), radius:1}, 4],
  'drone-loop': [{moves:'N'.repeat(5001) + 'ESWN'.repeat(3749) + 'EEE'}, 14996],
};
export function scenarioChecks(slug) {
  let seed = 8317;
  const pick = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % n;
  const cases = range(28, i => {
    const n = 1 + i % 10;
    const make = {
      'cache-span': () => ({files:range(n, () => pick(4) || 1000000), limit:1 + i % 3}),
      'repair-shifts': () => ({pay:range(n, () => pick(20)), rest:range(n, () => pick(4))}),
      'station-express': () => ({express:range(n, () => pick(n))}),
      'upload-credits': () => ({fees:range(n, () => pick(8)), credits:pick(n+1)}),
      'village-signal': () => ({sites:range(n, () => 999999980 + pick(21)).sort((a,b) => a-b), radius:i % 5}),
      'drone-loop': () => ({moves:range(n, () => 'NESW'[pick(4)]).join('')}),
    };
    const input = make[slug]();
    return {input, expected:oracles[slug](input)};
  });
  const [input, expected] = stress[slug];
  return [...cases, {input, expected}];
}
