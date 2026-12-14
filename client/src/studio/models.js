export const roads = [
  [0, 1, 12], [1, 4, 13], [0, 2, 4], [2, 3, 4], [3, 4, 4], [1, 3, 6], [2, 1, 9],
];

export function route(edges, destination, weighted) {
  const queue = [{ path: [0], minutes: 0 }];
  const visited = new Set();
  while (queue.length) {
    if (weighted) queue.sort((a, b) => a.minutes - b.minutes);
    const current = queue.shift();
    const node = current.path.at(-1);
    if (visited.has(node)) continue;
    visited.add(node);
    if (node === destination) return { ...current, visited: [...visited] };
    for (const [a, b, minutes, closed] of edges) {
      if (closed || (a !== node && b !== node)) continue;
      const neighbor = a === node ? b : a;
      if (!visited.has(neighbor)) queue.push({ path: [...current.path, neighbor], minutes: current.minutes + minutes });
    }
  }
  return null;
}

export const algorithms = {
  'Binary search': ['O(log n)', n => Math.ceil(Math.log2(n + 1)), () => 1],
  'Linear scan': ['O(n)', n => n, () => 1],
  'Hash table build': ['O(n)', n => n, n => 3 * n],
  'Merge sort': ['O(n log n)', n => Math.ceil(n * Math.log2(n)), n => n],
  'Nested loops': ['O(n²)', n => n * n, () => 1],
};

export function estimate(name, { n, users, rate, speed, memory, price }) {
  const [order, operations, space] = algorithms[name];
  const ops = operations(n);
  const seconds = ops / (speed * 1e6);
  const cores = seconds * users * rate;
  const mb = (n + space(n)) * 8 / 1048576;
  return { name, order, ops, seconds, cores, mb, fits: mb <= memory, cost: cores * 24 * price };
}

// Real max heap, retaining just the k smallest prices seen so far.
export function keepCheapest(prices, k) {
  const heap = [];
  function swap(i, j) { [heap[i], heap[j]] = [heap[j], heap[i]]; }
  for (const n of prices) {
    if (heap.length < k) {
      let i = heap.push(n) - 1;
      while (i && heap[i] > heap[(i - 1) >> 1]) {
        const parent = (i - 1) >> 1;
        swap(i, parent);
        i = parent;
      }
    } else if (n < heap[0]) {
      heap[0] = n;
      let i = 0;
      while (i * 2 + 1 < k) {
        let child = i * 2 + 1;
        if (heap[child + 1] > heap[child]) child++;
        if (heap[child] <= heap[i]) break;
        swap(i, child);
        i = child;
      }
    }
  }
  return heap;
}

export function autocomplete(words, prefix) {
  let node = new Map();
  for (const word of words) {
    let current = node;
    for (const c of word) {
      if (!current.has(c)) current.set(c, new Map());
      current = current.get(c);
    }
    current.set('', word);
  }
  for (const c of prefix) node = node?.get(c);
  const found = [];
  function collect(current) {
    current?.forEach((value, key) => key ? collect(value) : found.push(value));
  }
  collect(node);
  return found;
}

export const people = ['Asha', 'Ben', 'Cara', 'Dev', 'Eli', 'Faye'];
export const friends = [[0,1], [0,2], [1,3], [2,3], [2,4], [4,5]];
export function circles(start) {
  const levels = [[start]];
  const seen = new Set([start]);
  for (const current of levels) {
    const next = [];
    for (const user of current) {
      for (const pair of friends) {
        if (!pair.includes(user)) continue;
        const other = pair.find(i => i !== user);
        if (!seen.has(other)) { next.push(other); seen.add(other); }
      }
    }
    if (next.length) levels.push(next);
  }
  return levels;
}

export function access(cache, id, capacity) {
  return [id, ...cache.filter(x => x !== id)].slice(0, capacity);
}

export const overlaps = ([a, b], [c, d]) => a < d && c < b;
export const inWindow = (events, minute) => events.filter(t => minute - 10 < t && t <= minute);
