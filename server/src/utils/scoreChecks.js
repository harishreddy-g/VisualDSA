// Independent grading for the five sequence tracks. The walkthrough computes
// small examples by enumeration. These checks use bounded frequencies, dynamic
// programming and graph traversals and never import that reference.
const sum = a => a.reduce((s, v) => s + v, 0);
const zeros = n => Array(n).fill(0);

function bitScore(key, a, freq) {
  const n = a.length;
  if (key === 'xor-cuts') {
    const seen = zeros(32);
    seen[0] = 1;
    let prefix = 0, total = 0;
    for (const v of a) total += seen[prefix ^= v]++;
    return total;
  }
  if (key === 'xor-pair' || key === 'disjoint-bits') {
    let answer = 0;
    for (let x = 0; x < 32; x++) for (let y = 0; y <= x; y++) {
      const pairs = x === y ? freq[x] * (freq[x] - 1) / 2 : freq[x] * freq[y];
      if (key === 'xor-pair' && pairs) answer = Math.max(answer, x ^ y);
      if (key === 'disjoint-bits' && !(x & y)) answer += pairs;
    }
    return answer;
  }
  return sum([1, 2, 4, 8, 16].map(mask => {
    const k = freq.reduce((s, count, x) => s + (x & mask ? count : 0), 0);
    switch (key) {
      case 'bit-load': return k;
      case 'xor-fold': return (k % 2) * mask;
      case 'shared-bits': return k === n ? mask : 0;
      case 'union-bits': return Number(k > 0);
      case 'hamming-pairs': return (n-k)*k;
      case 'bit-flips': return Math.min(k, n-k);
      default: throw Error(key);
    }
  }));
}

function heapScore(key, a, freq) {
  if (key === 'join-ropes' || key === 'join-three') {
    // The sums are produced in sorted order. Merge two sorted queues.
    const width = key === 'join-three' ? 3 : 2;
    const items = [...a].sort((x,y) => x-y), sums = [];
    if (width === 3 && items.length % 2 === 0) items.unshift(0);
    let i = 0, j = 0;
    while (items.length-i + sums.length-j > 1) {
      let value = 0;
      for (let k = 0; k < width; k++)
        value += j === sums.length || items[i] <= sums[j] ? items[i++] : sums[j++];
      sums.push(value);
    }
    return sum(sums);
  }
  if (key === 'dispatch') {
    const jobs = [0,0,0];
    for (const v of a) jobs[jobs.indexOf(Math.min(...jobs))] += v;
    return Math.max(...jobs);
  }
  const rank = k => {
    for (let x = 31; x >= 0; x--) if ((k -= freq[x]) <= 0) return x;
    throw Error('Missing rank');
  };
  const pop = () => {
    const v = rank(1);
    freq[v]--;
    return v;
  };
  if (key === 'top-three') return sum(freq.flatMap((n, x) => n ? [x] : []).slice(-3));
  if (key === 'stone-arena') {
    for (let i = 1; i < a.length; i++) {
      const d = pop() - pop();
      freq[d]++;
    }
    return pop();
  }
  if (key === 'halve-max') {
    let total = 0;
    for (let i = 0; i < 3; i++) {
      const v = pop();
      total += v;
      freq[Math.floor(v/2)]++;
    }
    return total;
  }
  freq.fill(0);
  return a.reduce((s, v, i) => {
    freq[v]++;
    switch (key) {
      case 'running-median': return s + rank(Math.floor((i+1)/2)+1);
      case 'second-stream': return s + (i ? rank(2) : 0);
      case 'priority-sales': return s + (i % 2 ? pop() : 0);
      default: throw Error(key);
    }
  }, 0);
}

function greedyScore(key, a, freq) {
  const ordered = freq.flatMap((n, x) => Array(n).fill(x));
  let total = 0, end = -1;
  switch (key) {
    case 'boat-pairs': {
      let left = 0;
      for (let right = a.length-1; right >= left; right--) {
        if (ordered[left] + ordered[right] <= 31) left++;
        total++;
      }
      return total;
    }
    case 'budget':
      for (const [i, x] of ordered.entries()) if ((total += x) > 32) return i;
      return a.length;
    case 'unique-slots':
      for (const x of ordered) {
        end = Math.max(end+1, x);
        total += end-x;
      }
      return total;
    case 'coverage':
      for (const x of ordered) if (x > end) { total++; end = x+4; }
      return total;
    case 'coins-gap':
      for (const x of ordered) {
        if (x > total+1) break;
        total += x;
      }
      return total+1;
    case 'wiggle-count': {
      let up = 1, down = 1;
      for (let i = 1; i < a.length; i++) {
        if (a[i] > a[i-1]) up = down+1;
        if (a[i] < a[i-1]) down = up+1;
      }
      return Math.max(up, down);
    }
    case 'wait-time': {
      let elapsed = 0;
      for (const x of ordered) { total += elapsed; elapsed += x; }
      return total;
    }
    case 'candy-line': {
      // Set lower ratings first. A strictly lower neighbor is already final.
      const rewards = zeros(a.length);
      for (const i of a.map((_, i) => i).sort((i,j) => a[i]-a[j])) {
        rewards[i] = 1 + Math.max(a[i-1] < a[i] ? rewards[i-1] : 0, a[i+1] < a[i] ? rewards[i+1] : 0);
      }
      return sum(rewards);
    }
    case 'stock-trades': {
      let holding = -Infinity;
      for (const x of a) {
        holding = Math.max(holding, total-x);
        total = Math.max(total, holding+x);
      }
      return total;
    }
    default: throw Error(key);
  }
}

function subsetScore(key, a) {
  if (key === 'pal-subsequence') {
    const dp = a.map(() => zeros(a.length));
    for (let i = a.length-1; i >= 0; i--) {
      dp[i][i] = 1;
      for (let j = i+1; j < a.length; j++)
        dp[i][j] = dp[i+1][j] + dp[i][j-1] + (a[i] === a[j] ? 1 : -dp[i+1][j-1]);
    }
    return dp[0].at(-1);
  }
  if (key === 'rising-picks') {
    const ending = zeros(32);
    for (const x of a) ending[x] += 1 + sum(ending.slice(0, x));
    return sum(ending);
  }
  const total = sum(a);
  let counts = zeros(key === 'xor-subsets' ? 32 : total + 1);
  counts[0] = 1;
  let previous = counts;
  for (const x of a) {
    const old = counts;
    counts = old.map((n,i) => n + (key === 'xor-subsets' ? old[i ^ x] :
      (key === 'nonadjacent-picks' ? previous : old)[i-x] || 0));
    previous = old;
  }
  const possible = counts.flatMap((n,i) => n ? [i] : []);
  switch (key) {
    case 'target-signs': return counts[total/2] || 0;
    case 'xor-subsets': return counts[0]-1;
    case 'nonadjacent-picks': return sum(counts.slice(0,17))-1;
    case 'subset-balance': return Math.min(...possible.map(s => Math.abs(total-2*s)));
    case 'subset-totals': return possible.length;
    case 'subset-divisible': return sum(counts.filter((_,i) => i%3 === 0))-1;
    case 'best-pack': return possible.filter(s => s <= 24).at(-1);
    default: throw Error(key);
  }
}

function graphScore(key, a) {
  const n = a.length;
  if (key.startsWith('jump-')) {
    const ways = key === 'jump-ways';
    const dp = Array(n).fill(ways ? 0 : Infinity);
    dp[0] = ways ? 1 : 0;
    for (let i = 0; i < n; i++) for (let j = i+1; j <= i+a[i] && j < n; j++)
      dp[j] = ways ? dp[j] + dp[i] : Math.min(dp[j], dp[i] + (key === 'jump-cost' ? a[i] : 1));
    return Number.isFinite(dp.at(-1)) ? dp.at(-1) : 0;
  }
  if (key === 'factor-chain' || key === 'rising-path') {
    const best = zeros(32);
    const factor = key === 'factor-chain';
    for (const x of a) {
      let before = 0;
      for (let j = 0; j < 32; j++)
        if (factor ? j && x % j === 0 : j < x) before = Math.max(before, best[j]);
      best[x] = Math.max(best[x], before + (factor ? 1 : x));
    }
    return Math.max(...best);
  }
  const next = i => (i+a[i]) % n;
  if (key === 'cycle-nodes') {
    const degree = zeros(n);
    a.forEach((_,i) => degree[next(i)]++);
    const queue = degree.flatMap((d,i) => d ? [] : [i]);
    for (const i of queue) if (!--degree[next(i)]) queue.push(next(i));
    return n - queue.length;
  }
  let slow = next(0), fast = next(next(0));
  while (slow !== fast) { slow = next(slow); fast = next(next(fast)); }
  let tail = 0, cycle = 1;
  slow = 0;
  while (slow !== fast) { slow = next(slow); fast = next(fast); tail++; }
  for (let i = next(slow); i !== slow; i = next(i)) cycle++;
  return key === 'orbit' ? tail + cycle : key === 'tail-size' ? tail : cycle;
}

function score({track, baseSlug:key}, a) {
  if (track === 'Advanced Graphs') return graphScore(key,a);
  if (track === 'Recursion & Backtracking') return subsetScore(key,a);
  const freq = zeros(32);
  for (const x of a) freq[x]++;
  if (track === 'Bit Manipulation') return bitScore(key,a,freq);
  if (track === 'Greedy') return greedyScore(key,a,freq);
  if (track === 'Heaps') return heapScore(key,a,freq);
  throw Error(track);
}

export function gradeSequence(problem, nums) {
  const {mode} = problem, n = nums.length;
  const part = (i,j) => score(problem, nums.slice(i,j));
  if (!mode) return score(problem,nums);
  if (mode === 'stream') return sum(nums.map((_,i) => part(0,i+1)));
  if (mode === 'loss') return n === 1 ? 0 : Math.min(...nums.map((_,i) => score(problem, nums.toSpliced(i,1))));
  if (mode === 'windows') {
    const width = Math.ceil(n/2);
    return sum(nums.slice(width-1).map((_,i) => part(i,i+width)));
  }
  if (mode === 'divide') return sum(nums.slice(1).map((_,i) => Math.abs(part(0,i+1)-part(i+1,n))));
  // Work from the end. For two segments, pair each left interval with the
  // best right interval starting anywhere after its last position.
  const suffix = zeros(n+1);
  let result = 0;
  for (let i = n-1; i >= 0; i--) {
    suffix[i] = mode === 'bundles' ? Infinity : suffix[i+1];
    for (let j = i+1; j <= n; j++) {
      const value = part(i,j);
      if (mode === 'intervals') result += Number(value % 3 === 0);
      if (mode === 'bundles') suffix[i] = Math.min(suffix[i], value + 3 + suffix[j]);
      if (mode === 'segments') {
        const weight = value*(j-i);
        suffix[i] = Math.max(suffix[i], weight);
        if (j < n) result = Math.max(result, weight+suffix[j]);
      }
    }
  }
  return mode === 'bundles' ? suffix[0] : result;
}

export function sequenceChecks(problem, inputs) {
  const n = problem.maxLength;
  const extra = [
    Array.from({length:n}, (_,i) => ((i*13) ^ (i>>2) ^ 23) & (i%8 ? 7 : 31)),
    Array.from({length:Math.min(n, 256)}, (_,i) => i % 3 ? 31 : 0),
    Array(Math.min(n, 128)).fill(problem.baseSlug === 'jump-ways' ? 31 : 0),
  ];
  return [...inputs, ...extra].map(nums => ({input:{nums}, expected:gradeSequence(problem,nums)}));
}
