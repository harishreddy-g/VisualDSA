// Small, exact scoring oracles. Each works on a nonempty sequence of 0..31.
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const asc = (xs) => [...xs].sort((a, b) => a - b);
const bits = (x) => x.toString(2).split('1').length - 1;
const pairs = (xs, fn) => xs.flatMap((x, i) => xs.slice(i + 1).map((y) => fn(x, y)));
const xor = (xs) => xs.reduce((a, b) => a ^ b, 0);
function subsets(xs, fn, i = 0, chosen = []) {
  if (i === xs.length) return fn(chosen);
  return subsets(xs, fn, i + 1, chosen) + subsets(xs, fn, i + 1, [...chosen, xs[i]]);
}
function mergeCost(xs, width = 2) {
  const q = asc(xs);
  if (width === 3 && q.length % 2 === 0) q.unshift(0);
  let cost = 0;
  while (q.length > 1) {
    const total = sum(q.splice(0, width));
    cost += total;
    q.push(total);
    q.sort((a, b) => a - b);
  }
  return cost;
}
function simulate(xs, process) {
  const q = [];
  return xs.reduce((score, x, i) => {
    q.push(x);
    q.sort((a, b) => a - b);
    return score + process(q, i);
  }, 0);
}
function jumps(xs, start) {
  const seen = new Map();
  let v = start;
  while (!seen.has(v)) {
    seen.set(v, seen.size);
    v = (v + xs[v]) % xs.length;
  }
  return { cycle: seen.size - seen.get(v), tail: seen.get(v), count: seen.size };
}
const graphRule = 'At index i the only edge goes to (i + nums[i]) modulo the sequence length. ';
function path(xs, mode) {
  const dp = [mode === 'ways' ? 1 : 0];
  for (let j = 1; j < xs.length; j++) {
    const from = dp.flatMap((d, i) =>
      i + xs[i] >= j ? [mode === 'ways' ? d : d + (mode === 'cost' ? xs[i] : 1)] : [],
    );
    dp.push(mode === 'ways' ? sum(from) : Math.min(...from));
  }
  return Number.isFinite(dp.at(-1)) ? dp.at(-1) : 0;
}
const dagRule = 'From index i you may jump forward by 1 to nums[i] positions, staying in bounds. ';
function greedy(xs, fits) {
  let used = 0,
    count = 0;
  for (const x of asc(xs))
    if (fits(x, used, count)) {
      used += x;
      count++;
    }
  return count;
}
function sequenceDP(xs, rule, weight = () => 1) {
  const scores = [];
  xs.forEach((x, i) =>
    scores.push(weight(x) + Math.max(0, ...scores.map((s, j) => (rule(xs[j], x, j, i) ? s : 0)))),
  );
  return Math.max(...scores);
}
export const metrics = {
  'Bit Manipulation': [
    ['xor-fold', 'XOR checksum', 'the bitwise XOR of all values', 'Equal values cancel under XOR.', xor],
    [
      'bit-load',
      'Set bit load',
      'the total number of set bits across all values',
      'Clear one low bit at a time using x & (x - 1).',
      (a) => sum(a.map(bits)),
    ],
    [
      'hamming-pairs',
      'Pair distances',
      'the sum of Hamming distances over unordered pairs of different indices',
      'For each bit multiply the zero count by the one count.',
      (a) => sum(pairs(a, (x, y) => bits(x ^ y))),
    ],
    [
      'xor-pair',
      'Maximum pair XOR',
      'the largest XOR of two different positions, or zero for one value',
      'Search for opposite bits, starting with the highest.',
      (a) => Math.max(0, ...pairs(a, (x, y) => x ^ y)),
    ],
    [
      'shared-bits',
      'Common mask',
      'the bitwise AND of the values',
      'A zero bit can never become one during the fold.',
      (a) => a.reduce((x, y) => x & y),
    ],
    [
      'union-bits',
      'Active flags',
      'the number of bit positions set in at least one value',
      'Fold with OR before counting.',
      (a) => bits(a.reduce((x, y) => x | y)),
    ],
    [
      'disjoint-bits',
      'Compatible masks',
      'the number of unordered pairs of distinct positions whose bitwise AND is zero',
      'Overlapping set bits invalidate a pair.',
      (a) => sum(pairs(a, (x, y) => Number(!(x & y)))),
    ],
    [
      'xor-cuts',
      'Zero XOR intervals',
      'the number of nonempty contiguous subarrays with XOR zero',
      'Count matching prefix XORs including the empty prefix.',
      (a) => {
        let x = 0;
        const freq = [1];
        return sum(
          a.map((v) => {
            x ^= v;
            freq[x] = (freq[x] || 0) + 1;
            return freq[x] - 1;
          }),
        );
      },
    ],
    [
      'bit-flips',
      'Majority mask edits',
      'the fewest individual bit flips needed to make every number equal',
      'Choose the cheaper direction independently in each column.',
      (a) =>
        sum(
          [1, 2, 4, 8, 16].map((mask) => {
            const ones = a.filter((x) => x & mask).length;
            return Math.min(ones, a.length - ones);
          }),
        ),
    ],
  ],
  Heaps: [
    [
      'join-ropes',
      'Rope splicing',
      'the minimum total cost to merge all values by repeatedly replacing two by their sum, paying that sum',
      'Reinsert the sum of the two smallest values.',
      mergeCost,
    ],
    [
      'join-three',
      'Ternary splicing',
      'the cost to repeatedly merge the three smallest values into their sum until one remains, paying each sum. Add one zero first if the length is even',
      'Check the parity before building a min-heap.',
      (a) => mergeCost(a, 3),
    ],
    [
      'running-median',
      'Median stream',
      'the sum of the lower medians after each arrival in order, keeping previous values',
      'Balance a max-heap of smaller values against a min-heap.',
      (a) => simulate(a, (q) => q[(q.length - 1) >> 1]),
    ],
    [
      'second-stream',
      'Backup maxima',
      'the sum of the second largest values of all prefixes of length at least two, including duplicates',
      'Keep only the largest two observations.',
      (a) => simulate(a, (q) => q.at(-2) ?? 0),
    ],
    [
      'stone-arena',
      'Stone duel',
      'the final weight after repeatedly replacing the two largest weights by their absolute difference until one remains',
      'The next duel must include the previous remainder if it is large enough.',
      (a) => {
        let q = asc(a);
        while (q.length > 1) q = asc([...q.slice(0, -2), q.at(-1) - q.at(-2)]);
        return q[0];
      },
    ],
    [
      'dispatch',
      'Worker dispatch',
      'the maximum final load when each job in order goes to the least loaded of three initially idle workers',
      'Update only the minimum worker load.',
      (a) => {
        let q = [0, 0, 0];
        for (const v of a) q = asc([q[0] + v, ...q.slice(1)]);
        return q[2];
      },
    ],
    [
      'halve-max',
      'Diminishing stock',
      'the sum collected in three turns. Each turn collect the current maximum and replace it with its floor half',
      'Push the reduced quantity back after each extraction.',
      (a) => {
        let q = asc(a),
          s = 0;
        for (let i = 0; i < 3; i++) {
          const v = q.pop();
          s += v;
          q = asc([...q, v >> 1]);
        }
        return s;
      },
    ],
    [
      'priority-sales',
      'Priority sales',
      'the total sold when each value enters a pool in order and the largest remaining value is sold after every second arrival',
      'Only remove an item on even arrival counts.',
      (a) => simulate(a, (q, i) => (i % 2 ? q.pop() : 0)),
    ],
    [
      'top-three',
      'Podium total',
      'the sum of the three largest distinct values, using all distinct values if fewer',
      'Discard duplicates before maintaining a heap of size three.',
      (a) => sum(asc(new Set(a)).slice(-3)),
    ],
  ],
  Greedy: [
    [
      'boat-pairs',
      'Rescue boats',
      'the minimum number of boats of capacity 31 carrying at most two people each, with weights given by the values',
      'Try to pair the heaviest with the lightest.',
      (a) => {
        let q = asc(a),
          n = 0;
        while (q.length) {
          if (q.pop() + q[0] <= 31) q.shift();
          n++;
        }
        return n;
      },
    ],
    [
      'budget',
      'Shopping budget',
      'the maximum item count you can buy with 32 units when values are prices',
      'Buy in order of increasing price.',
      (a) => greedy(a, (x, s) => s + x <= 32),
    ],
    [
      'unique-slots',
      'Distinct bookings',
      'the minimum total increments by one to make all values distinct',
      'Sort and assign the earliest unused slot at or after each request.',
      (a) => {
        let prev = -1;
        return sum(asc(a).map((x) => (prev = Math.max(prev + 1, x)) - x));
      },
    ],
    [
      'coverage',
      'Sensor coverage',
      'the minimum number of closed intervals of length 4 covering all values on the number line',
      'Place each new left boundary at the first uncovered point.',
      (a) => {
        let end = -1,
          n = 0;
        for (const x of asc(a))
          if (x > end) {
            end = x + 4;
            n++;
          }
        return n;
      },
    ],
    [
      'coins-gap',
      'First missing payment',
      'the smallest positive sum impossible to form with each coin used at most once',
      'Track the contiguous interval of reachable sums beginning at zero.',
      (a) => asc(a).reduce((gap, x) => (x <= gap ? gap + x : gap), 1),
    ],
    [
      'wiggle-count',
      'Alternating peaks',
      'the longest subsequence length with strictly alternating nonzero difference signs, starting either way',
      'Keep the most extreme endpoint in each run.',
      (a) => {
        let sign = 0,
          n = 1;
        for (let i = 1; i < a.length; i++) {
          const d = Math.sign(a[i] - a[i - 1]);
          if (d && d !== sign) {
            sign = d;
            n++;
          }
        }
        return n;
      },
    ],
    [
      'wait-time',
      'Shortest queue',
      'the minimum sum of waiting times before jobs start on a single machine with all jobs ready at zero',
      'Short jobs delay fewer units of work when placed first.',
      (a) => sum(asc(a).map((x, i) => x * (a.length - i - 1))),
    ],
    [
      'candy-line',
      'Reward line',
      'the minimum total rewards if each person gets at least one and strictly higher ratings than an immediate neighbor require more rewards than that neighbor',
      'Combine rising run lengths from both directions.',
      (a) => {
        const q = a.map(() => 1);
        for (let i = 1; i < a.length; i++) if (a[i] > a[i - 1]) q[i] = q[i - 1] + 1;
        for (let i = a.length - 2; i >= 0; i--) if (a[i] > a[i + 1]) q[i] = Math.max(q[i], q[i + 1] + 1);
        return sum(q);
      },
    ],
    [
      'stock-trades',
      'Unlimited trades',
      'the maximum profit from buying and selling one share at a time in order, with no fee and no short sales',
      'Collect each positive daily change.',
      (a) => sum(a.slice(1).map((x, i) => Math.max(0, x - a[i]))),
    ],
  ],
  'Recursion & Backtracking': [
    [
      'subset-balance',
      'Team balance',
      'the minimum absolute difference of group sums when splitting all indices into two groups, allowing an empty group',
      'Assign each position to either team.',
      (a) => {
        let best = Infinity;
        subsets(a, (b) => {
          best = Math.min(best, Math.abs(sum(a) - 2 * sum(b)));
          return 0;
        });
        return best;
      },
    ],
    [
      'target-signs',
      'Signed totals',
      'the count of ways to put plus or minus before every value and total zero, distinguishing signs even for zero',
      'Choose the positive group and infer the negative group.',
      (a) => subsets(a, (b) => Number(2 * sum(b) === sum(a))),
    ],
    [
      'nonadjacent-picks',
      'Separated selections',
      'the number of nonempty index subsets with no adjacent positions and total at most 16',
      'After taking a value, skip its neighbor.',
      (a) => {
        const count = (i, left) =>
          left < 0 ? 0 : i >= a.length ? 1 : count(i + 1, left) + count(i + 2, left - a[i]);
        return count(0, 16) - 1;
      },
    ],
    [
      'xor-subsets',
      'Silent subsets',
      'the number of nonempty index subsets with XOR zero',
      'Branch on inclusion while carrying the current XOR.',
      (a) => subsets(a, (b) => Number(b.length > 0 && xor(b) === 0)),
    ],
    [
      'pal-subsequence',
      'Mirror selections',
      'the number of nonempty index subsets whose values in original order form a palindrome',
      'Compare inward at each leaf or memoize by endpoints.',
      (a) => subsets(a, (b) => Number(b.length > 0 && b.every((x, i) => x === b.at(-1 - i)))),
    ],
    [
      'subset-divisible',
      'Divisible teams',
      'the number of nonempty index subsets with sum divisible by three',
      'Memoize the current index and remainder.',
      (a) => subsets(a, (b) => Number(b.length > 0 && sum(b) % 3 === 0)),
    ],
    [
      'best-pack',
      'Backpack limit',
      'the largest subset sum at most 24, allowing the empty subset',
      'When a choice exceeds the remaining capacity prune that branch.',
      (a) => {
        let best = 0;
        subsets(a, (b) => {
          const s = sum(b);
          if (s <= 24) best = Math.max(best, s);
          return 0;
        });
        return best;
      },
    ],
    [
      'subset-totals',
      'Distinct totals',
      'the number of distinct subset sums including zero',
      'Store completed totals in a set.',
      (a) => {
        const seen = new Set();
        subsets(a, (b) => {
          seen.add(sum(b));
          return 0;
        });
        return seen.size;
      },
    ],
    [
      'rising-picks',
      'Increasing choices',
      'the number of nonempty strictly increasing subsequences counted by index choices',
      'Track the most recently selected value.',
      (a) => subsets(a, (b) => Number(b.length > 0 && b.every((x, i) => !i || b[i - 1] < x))),
    ],
  ],
  'Advanced Graphs': [
    [
      'orbit',
      'Reachable orbit',
      graphRule + 'Count the distinct vertices visited from index zero',
      'Stop when you return to a visited vertex.',
      (a) => jumps(a, 0).count,
    ],
    [
      'cycle-size',
      'Cycle size',
      graphRule + 'Find the length of the cycle reached from index zero',
      'Subtract the first visit time from the repeated visit time.',
      (a) => jumps(a, 0).cycle,
    ],
    [
      'tail-size',
      'Cycle entry distance',
      graphRule + 'Count the edges from index zero until first entering a cycle',
      'Identify the first vertex visited twice.',
      (a) => jumps(a, 0).tail,
    ],
    [
      'cycle-nodes',
      'Cyclic vertices',
      graphRule + 'Count the vertices that belong to any cycle',
      'Peel zero-indegree nodes from the graph.',
      (a) => a.filter((_, i) => !jumps(a, i).tail).length,
    ],
    [
      'jump-ways',
      'DAG paths',
      dagRule + 'Count all paths from zero to the last index, including a zero-edge path',
      'Sum counts from reachable predecessors.',
      (a) => path(a, 'ways'),
    ],
    [
      'jump-cost',
      'Weighted jumps',
      dagRule +
        'Find the cheapest path from zero to the last index if each jump costs the source value. Return zero if unreachable',
      'Relax the outgoing edges in increasing index order.',
      (a) => path(a, 'cost'),
    ],
    [
      'jump-distance',
      'Shortest jumps',
      dagRule + 'Find the minimum jumps from zero to the last index or zero if unreachable',
      'Process each breadth-first layer together.',
      (a) => path(a, 'distance'),
    ],
    [
      'factor-chain',
      'Divisibility DAG',
      'the longest path in vertices when edges go from earlier nonzero divisors to later multiples, including zero multiples',
      'Process incoming edges in index order.',
      (a) => sequenceDP(a, (x, y) => x !== 0 && y % x === 0),
    ],
    [
      'rising-path',
      'Weighted ascent',
      'the maximum sum along a nonempty path where edges go to later positions with strictly larger values',
      'Use the maximum incoming path sum plus the vertex weight.',
      (a) =>
        sequenceDP(
          a,
          (x, y) => x < y,
          (x) => x,
        ),
    ],
  ],
};
