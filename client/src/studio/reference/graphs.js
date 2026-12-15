export function trees(slug, { root, k, target }, step) {
  const nodes = root.map((value) => (value === null ? null : { value }));
  let next = 1;
  const levels = [],
    order = [];
  let leaves = 0,
    diameter = 0,
    hit = false;
  for (const node of nodes)
    if (node) {
      node.left = nodes[next++];
      node.right = nodes[next++];
    }
  function visit(node, depth, total) {
    if (!node) return 0;
    const { value, left, right } = node;
    (levels[depth] ??= []).push(value);
    total += value;
    if (!left && !right) {
      leaves++;
      if (total === target) hit = true;
    }
    const l = visit(left, depth + 1, total);
    order.push(value);
    const r = visit(right, depth + 1, total);
    diameter = Math.max(diameter, l + r);
    const height = 1 + Math.max(l, r);
    step('Finish the subtree at ' + value, { depth, pathSum: total, height, diameter, leaves, inOrder: order });
    return height;
  }
  function mirror(a, b) {
    step('Compare mirror positions', { left: a?.value ?? null, right: b?.value ?? null });
    return !a || !b ? !a && !b : a.value === b.value && mirror(a.left, b.right) && mirror(a.right, b.left);
  }
  if (slug === 'mirror-symmetric-tree') return mirror(nodes[0]?.left, nodes[0]?.right);
  const height = visit(nodes[0], 0, 0);
  if (next < root.length) throw Error();
  const bst = order.every((v, i) => !i || v > order[i - 1]);
  switch (slug) {
    case 'binary-tree-max-depth':
      return height;
    case 'binary-tree-level-sums':
      return levels.map((xs) => xs.reduce((x, y) => x + y, 0));
    case 'validate-binary-search-tree':
      return bst;
    case 'binary-tree-diameter':
      return diameter;
    case 'path-with-target-sum':
      return hit;
    case 'most-nodes-on-one-level':
      return Math.max(0, ...levels.map((xs) => xs.length));
    case 'binary-tree-right-view':
      return levels.map((xs) => xs.at(-1));
    case 'count-tree-leaves':
      return leaves;
    case 'bst-kth-smallest':
      if (!bst || k < 1 || k > order.length) throw Error();
      return order[k - 1];
    default:
      throw Error();
  }
}

function flood({ grid, maze, entrance }, step) {
  const cells = maze || grid,
    queue = [],
    seen = new Set();
  let remaining = 0,
    minutes = 0;
  const add = (i, j, time) => {
    if (seen.has(i + ',' + j) || cells[i]?.[j] !== (maze ? '.' : 1)) return;
    seen.add(i + ',' + j);
    queue.push([i, j, time]);
    remaining--;
  };
  if (maze) add(...entrance, 0);
  else
    grid.forEach((row, i) =>
      row.forEach((v, j) => {
        if (v === 2) queue.push([i, j, 0]);
        if (v === 1) remaining++;
      }),
    );
  for (const [i, j, t] of queue) {
    minutes = t;
    step('Visit the next reachable cell', { row: i, column: j, distance: t });
    if (maze && t && (i === 0 || j === 0 || i === maze.length - 1 || j === maze[0].length - 1)) return t;
    add(i - 1, j, t + 1);
    add(i + 1, j, t + 1);
    add(i, j - 1, t + 1);
    add(i, j + 1, t + 1);
  }
  return maze || remaining ? -1 : minutes;
}

export function graphs(slug, input, step) {
  const { edges, start, end, trust } = input;
  if (input.grid || input.maze) return flood(input, step);
  const n = input.n ?? input.graph.length;
  const graph = input.graph || Array.from({ length: n }, () => []);
  const ids = graph.map((_, i) => i);
  if (trust) {
    const score = Array(n + 1).fill(0);
    for (const [a, b] of trust) {
      score[a]--;
      score[b]++;
      step('Subtract outgoing trust and add incoming trust', { from: a, to: b, scores: score.slice(1) });
    }
    return score.indexOf(n - 1, 1);
  }
  if (slug === 'weighted-distance-table') {
    const dist = ids.map((i) => (i === start ? 0 : Infinity));
    for (let i = 1; i < n; i++) {
      let changed = false;
      for (const [u, v, w] of edges)
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          changed = true;
          step('Improve a distance through ' + u, {
            vertex: v,
            distances: dist.map((x) => (isFinite(x) ? x : '∞')),
          });
        }
      if (!changed) break;
    }
    return dist.map((x) => (isFinite(x) ? x : -1));
  }
  for (const [u, v] of edges || []) {
    graph[u].push(v);
    if (slug !== 'detect-directed-cycle') graph[v].push(u);
  }
  if (input.graph || slug === 'detect-directed-cycle') {
    const active = new Set(),
      memo = new Map();
    function paths(i) {
      if (active.has(i)) return null;
      if (memo.has(i)) return memo.get(i);
      active.add(i);
      let count = i === end ? 1 : 0;
      for (const j of graph[i]) {
        const downstream = paths(j);
        if (downstream === null) {
          count = null;
          break;
        }
        if (i !== end) count += downstream;
      }
      active.delete(i);
      memo.set(i, count);
      step(count === null ? 'A cycle is reachable' : 'All outgoing edges explored', {
        vertex: i,
        safe: count !== null,
        ...(end !== undefined && { paths: count }),
      });
      return count;
    }
    const safe = ids.filter((i) => paths(i) !== null);
    if (slug === 'eventually-safe-vertices') return safe;
    if (slug === 'detect-directed-cycle') return safe.length < n;
    if (safe.length !== n || paths(start) > 2147483647) throw Error();
    return paths(start);
  }
  const dist = ids.map(() => -1);
  let components = 0;
  for (const source of start === undefined ? ids : [start]) {
    if (dist[source] !== -1) continue;
    components++;
    const q = [source];
    dist[source] = 0;
    for (const i of q) {
      step('Explore neighbors in breadth-first order', { vertex: i, distances: dist, components });
      for (const j of graph[i]) {
        if (dist[j] === -1) {
          dist[j] = dist[i] + 1;
          q.push(j);
        } else if (slug === 'check-bipartite-graph' && dist[j] % 2 === dist[i] % 2) return false;
      }
    }
  }
  return slug === 'shortest-unweighted-path' ? dist[end] : slug === 'check-bipartite-graph' ? true : components;
}

export function dictionary(slug, { words = [], prefix, patterns, roots, suffixes, commands }, step) {
  const unique = [...new Set(words)].sort();
  const prefixes = (word) => [...word].map((_, i) => word.slice(0, i + 1));
  const freq = new Map();
  const report = (items, fn) =>
    items.map((item) => {
      const result = fn(item);
      step('Check the dictionary', { item, result });
      return result;
    });
  if (commands) {
    const bag = [],
      out = [];
    for (const [op, w] of commands) {
      if (op === 'insert') bag.push(w);
      if (op === 'delete' && bag.includes(w)) bag.splice(bag.indexOf(w), 1);
      if (op === 'count') out.push(bag.filter((x) => x.startsWith(w)).length);
      step('Apply ' + op, { word: w, bag, reports: out });
    }
    return out;
  }
  if (patterns)
    return report(patterns, (p) =>
      words.some((w) => w.length === p.length && [...p].every((c, i) => c === '.' || w[i] === c)),
    );
  if (suffixes) return report(suffixes, (p) => words.filter((w) => w.endsWith(p)).length);
  if (roots) return report(words, (w) => prefixes(w).find((p) => roots.includes(p)) ?? w);
  for (const w of words) {
    for (const p of prefixes(w)) freq.set(p, (freq.get(p) || 0) + 1);
    step('Count every prefix of ' + w, { word: w, prefixes: prefixes(w), distinct: freq.size });
  }
  const matched = unique.filter((w) => w.startsWith(prefix));
  switch (slug) {
    case 'count-words-with-prefix':
      return matched.length;
    case 'autocomplete-first-three':
      return matched.slice(0, 3);
    case 'shortest-unique-prefixes':
      return report(words, (w) => prefixes(w).find((p) => freq.get(p) === 1) ?? w);
    case 'count-distinct-prefixes':
      return freq.size;
    case 'longest-buildable-dictionary-word':
      return (
        unique.filter((w) => prefixes(w).every((p) => words.includes(p))).sort((a, b) => b.length - a.length)[0] ||
        ''
      );
    case 'longest-prefix-shared-by-two':
      return Math.max(0, ...[...freq].map(([p, count]) => (count > 1 ? p.length : 0)));
    default:
      throw Error();
  }
}
