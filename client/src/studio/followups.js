// Each follow-up keeps the original input signature and asks for an integer.
// Reuse the checked reference result when the new task extends the original.
const distinct = (xs) => new Set(xs).size;
const sum = (xs) => xs.reduce((x, y) => x + y, 0);
const count = (xs, fn) => xs.filter(fn).length;
const differences = (a, b) => count(a, (v, i) => v !== b[i]);
const changed = ({ nums, colors, values, s }, out) => differences(nums ?? colors ?? values ?? [...s], out);
const atEnd = (_, out) => out.at(-1) ?? -1;
const freq = (xs, x) => count([...xs], (v) => v === x);
const sorted = (xs) => [...xs].sort((a, b) => a - b);
const gap = (xs, fn) => sum(xs.flatMap((v, i) => xs.slice(i + 1).map((w) => Number(fn(v, w)))));
function windows(xs, k, fn) {
  return Array.from({ length: xs.length - k + 1 }, (_, i) => fn(xs.slice(i, i + k)));
}
function chains(next, index) {
  const seen = new Set();
  while (index !== -1 && !seen.has(index)) {
    seen.add(index);
    index = next[index];
  }
  return [...seen];
}
function levels({ root }) {
  const layers = [];
  let left = 0,
    width = 1;
  while (left < root.length && width) {
    const row = root.slice(left, left + width).filter((x) => x !== null);
    if (row.length) layers.push(row);
    left += width;
    width = row.length * 2;
  }
  return layers;
}
const suffixes = (words) => words.flatMap((w) => [...w].map((_, i) => w.slice(i)));
function increasing(nums) {
  const lengths = [];
  nums.forEach((x, i) => lengths.push(1 + Math.max(0, ...lengths.filter((_, j) => nums[j] <= x))));
  return Math.max(0, ...lengths);
}
const changes = 'Count the positions whose final value differs from the original value.';
const last = 'Return just the last value in the resulting order. Return −1 for an empty result.';
const reports = 'Count how many reports are null.';
const mismatches = 'Count the mirrored pairs with different values. Count each pair only once.';
const mirror = (xs) => count(xs, (x, i) => i < Math.floor(xs.length / 2) && x !== xs.at(-1 - i));
export const followups = {
  'cache-span': ['Return the fewest requests to discard from the two ends so the remaining span fits.', ({files}, best) => files.length-best],
  'repair-shifts': ['Return the pay lost to cooldowns compared with working every day.', ({pay}, best) => sum(pay)-best],
  'station-express': ['Return the number of rides saved compared with using only adjacent stations.', ({express}, best) => express.length-1-best],
  'upload-credits': ['Return the total value of waived fees.', ({fees}, due) => sum(fees)-due],
  'village-signal': ['Count villages without a tower when using the fewest towers. One tower occupies one village.', ({sites}, towers) => sites.length-towers],
  'drone-loop': ['Return the fewest moves to remove from the two ends to leave a closed route. An empty route is allowed.', ({moves}, best) => moves.length-best],
  'valid-anagram': [
    'How many letters must be deleted across both strings to make anagrams?',
    ({ s, t }) => sum([...new Set(s + t)].map((c) => Math.abs(freq(s, c) - freq(t, c)))),
  ],
  'contains-duplicate': [
    'How many entries must be removed to make all values distinct?',
    ({ nums }) => nums.length - distinct(nums),
  ],
  'best-time-to-buy-and-sell-stock': [
    'Allow any number of non-overlapping trades. Return the maximum profit.',
    ({ prices }) => sum(prices.slice(1).map((x, i) => Math.max(0, x - prices[i]))),
  ],
  'maximum-subarray': [
    'Return the smallest sum of a nonempty contiguous slice.',
    ({ nums }) => Math.min(...nums.flatMap((_, i) => nums.slice(i).map((_, j) => sum(nums.slice(i, i + j + 1))))),
  ],
  'climbing-stairs': [
    'You may take 1 or 3 steps. Count ways to reach n.',
    ({ n }) => {
      const dp = [1];
      for (let i = 1; i <= n; i++) dp.push(dp[i - 1] + (dp[i - 3] || 0));
      return dp[n];
    },
  ],
  'fibonacci-number': [
    'Return the sum of Fibonacci numbers from index 0 through n.',
    ({ n }) => {
      let a = 0,
        b = 1,
        t = 0;
      for (let i = 0; i <= n; i++) {
        t += a;
        [a, b] = [b, a + b];
      }
      return t;
    },
  ],
  'single-number': ['Return the zero-based position of the unpaired value.', ({ nums }, v) => nums.indexOf(v)],
  'reverse-string': [mismatches, ({ s }) => mirror(s)],
  'longest-common-prefix': [
    'Return the length of the longest shared suffix.',
    ({ strs }) => {
      let s = strs[0];
      while (!strs.every((w) => w.endsWith(s))) s = s.slice(1);
      return s.length;
    },
  ],
  'first-unique-index': [
    'Return the last unique index, or −1.',
    ({ s }) => [...s].findLastIndex((c) => freq(s, c) === 1),
  ],
  'multiset-intersection': [
    'Count distinct shared integers, ignoring repeated copies.',
    (_, out) => distinct(out),
  ],
  'unique-occurrence-counts': [
    'How many different frequencies occur?',
    ({ nums }) => distinct(nums.map((x) => freq(nums, x))),
  ],
  'smallest-mode': [
    'Break mode ties in favor of the largest value.',
    ({ nums }, v) => Math.max(...nums.filter((x) => freq(nums, x) === freq(nums, v))),
  ],
  'longest-consecutive-run': [
    'Count the distinct runs of consecutive values, including singleton runs.',
    ({ nums }) => count([...new Set(nums)], (x) => !nums.includes(x - 1)),
  ],
  'equal-sum-pair-count': [
    'Count pairs whose sum is strictly greater than target.',
    ({ nums, target }) => gap(nums, (a, b) => a + b > target),
  ],
  'shifted-word-groups': [
    'Group by anagrams instead. How many groups are there?',
    ({ words }) => distinct(words.map((w) => [...w].sort().join(''))),
  ],
  'assemble-note': [
    'How many more letters must you obtain to assemble the note?',
    ({ note, letters }) => sum([...new Set(note)].map((c) => Math.max(0, freq(note, c) - freq(letters, c)))),
  ],
  'target-sum-subarrays': [
    'Return the longest matching slice length, or 0.',
    ({ nums, target }) =>
      Math.max(
        0,
        ...nums.flatMap((_, i) =>
          nums.slice(i).map((_, j) => (sum(nums.slice(i, i + j + 1)) === target ? j + 1 : 0)),
        ),
      ),
  ],
  'first-repeated-value': [
    'Return the index where the first repetition is detected, or −1.',
    ({ nums }) => nums.findIndex((v, i) => nums.indexOf(v) < i),
  ],
  'sorted-pair-exists': [
    'Count all matching pairs of indices.',
    ({ nums, target }) => gap(nums, (a, b) => a + b === target),
  ],
  'palindrome-after-one-removal': [mismatches, ({ s }) => mirror([...s])],
  'move-zeroes-to-end': [changes, changed],
  'sorted-squares': ['Count distinct squares.', (_, out) => distinct(out)],
  'sorted-array-union': [
    'Count distinct values present in exactly one array.',
    ({ a, b }, out) => count(out, (v) => a.includes(v) !== b.includes(v)),
  ],
  'widest-water-container': [
    'Only adjacent positions are allowed. Return the maximum area, or 0.',
    ({ heights }) => Math.max(0, ...heights.slice(1).map((h, i) => Math.min(h, heights[i]))),
  ],
  'count-pairs-below-limit': [
    'Include pairs equal to the limit.',
    ({ nums, limit }) => gap(nums, (a, b) => a + b <= limit),
  ],
  'reverse-vowel-positions': [changes, changed],
  'remove-target-stably': [
    'Return the original index of the first surviving item, or −1.',
    ({ nums, target }) => nums.findIndex((v) => v !== target),
  ],
  'equal-after-backspaces': [
    'Return the absolute difference in final text lengths.',
    ({ s, t }) => {
      const len = (x) => [...x].reduce((n, c) => (c === '#' ? Math.max(0, n - 1) : n + 1), 0);
      return Math.abs(len(s) - len(t));
    },
  ],
  'lower-bound-index': ['Return the last index strictly smaller than target, or −1.', (_, i) => i - 1],
  'upper-bound-index': ['Return the last index at most target, or −1.', (_, i) => i - 1],
  'count-target-occurrences': [
    'Count entries strictly greater than target.',
    ({ nums, target }) => count(nums, (v) => v > target),
  ],
  'integer-square-root': [
    'Return the smallest nonnegative integer whose square is at least n.',
    ({ n }) => Math.ceil(Math.sqrt(n)),
  ],
  'first-active-signal': ['Count active signals.', ({ signals }) => count(signals, Boolean)],
  'find-in-rotated-array': [
    'Return the rotation pivot (index of the minimum), or −1.',
    ({ nums }) => nums.indexOf(Math.min(...nums)),
  ],
  'mountain-peak-index': [
    'Return the number of strictly descending steps after the peak.',
    ({ nums }, i) => nums.length - i - 1,
  ],
  'kth-missing-positive': [
    'Count positive integers missing up to the largest entry, or 0 if empty.',
    ({ nums }) => (nums.at(-1) || 0) - nums.length,
  ],
  'minimum-parcel-capacity': [
    'Allow splitting parcels. Return the minimum integer daily capacity.',
    ({ weights, days }) => Math.ceil(sum(weights) / days),
  ],
  'find-in-ordered-grid': [
    'Return the row containing target, or −1.',
    ({ matrix, target }) => matrix.findIndex((row) => row.includes(target)),
  ],
  'sort-binary-values': [changes, changed],
  'sort-three-colors': [changes, changed],
  'sort-by-magnitude': [changes, changed],
  'smallest-sorted-gap': [
    'Return the largest gap between neighbors after sorting.',
    ({ nums }) => {
      const a = sorted(nums);
      return Math.max(...a.slice(1).map((x, i) => x - a[i]));
    },
  ],
  'merge-overlapping-intervals': ['How many intervals remain after all merges?', (_, out) => out.length],
  'count-sort-inversions': ['Also count equal pairs as inversions.', ({ nums }) => gap(nums, (a, b) => a >= b)],
  'rank-scoreboard': [
    'How many people tie for the highest score?',
    (_, out) => count(out, (r) => r[1] === out[0][1]),
  ],
  'kth-largest-value': [
    'Return the kth smallest value, including duplicate occurrences.',
    ({ nums, k }) => sorted(nums)[k - 1],
  ],
  'minimum-meeting-rooms': [
    'How many pairs of meetings overlap?',
    ({ meetings }) => gap(meetings, ([a, b], [c, d]) => a < d && c < b),
  ],
  'alternate-low-high': [changes, changed],
  'undo-edit-history': [
    'Count the number of successful UNDO operations.',
    ({ actions }, out) => count(actions, (x) => x !== 'UNDO') - out.length,
  ],
  'wait-for-warmer-day': ['Return the longest wait, or 0.', (_, out) => Math.max(0, ...out)],
  'circular-next-greater': [reports, (_, out) => freq(out, null)],
  'simplify-directory-path': [
    'Return the final directory depth. Root is depth 0.',
    (_, out) => out.split('/').filter(Boolean).length,
  ],
  'evaluate-postfix-expression': [
    'Return the highest number of operands on the stack during evaluation.',
    ({ tokens }) => {
      let n = 0;
      return Math.max(...tokens.map((t) => (n += Number.isInteger(t) ? 1 : -1)));
    },
  ],
  'cancel-adjacent-pairs': ['Count removed pairs.', ({ s }, out) => (s.length - out.length) / 2],
  'expand-repeated-text': ['Return the length of the expanded text.', (_, out) => out.length],
  'largest-histogram-rectangle': [
    'Consider only rectangles spanning exactly two bars. Return 0 if unavailable.',
    ({ heights }) => 2 * Math.max(0, ...heights.slice(1).map((h, i) => Math.min(h, heights[i]))),
  ],
  'validate-stack-pop-order': [
    'Pop greedily when possible. Count the values still on the stack at the end.',
    ({ pushed, popped }) => {
      const stack = [];
      let i = 0;
      for (const v of pushed) {
        stack.push(v);
        while (stack.length && stack.at(-1) === popped[i]) {
          stack.pop();
          i++;
        }
      }
      return stack.length;
    },
  ],
  'minimum-stack-queries': [reports, (_, out) => freq(out, null)],
  'maximum-fixed-window-sum': [
    'Return the minimum sum instead.',
    ({ nums, k }) => Math.min(...windows(nums, k, sum)),
  ],
  'shortest-positive-target-window': [
    'How many starting positions admit a window reaching target?',
    ({ nums, target }) => count(nums, (_, i) => sum(nums.slice(i)) >= target),
  ],
  'longest-distinct-substring': [
    'Return the longest prefix with no repeated letters.',
    ({ s }) =>
      [...s].findIndex((v, i) => s.indexOf(v) !== i) === -1
        ? s.length
        : [...s].findIndex((v, i) => s.indexOf(v) !== i),
  ],
  'longest-ones-with-flips': [
    'Count zeroes that remain after using up to k flips anywhere.',
    ({ bits, k }) => Math.max(0, freq(bits, 0) - k),
  ],
  'find-anagram-windows': ['Count matching windows, including overlaps.', (_, out) => out.length],
  'distinct-values-in-windows': [
    'Return the smallest distinct count over all windows.',
    (_, out) => Math.min(...out),
  ],
  'maximum-vowels-in-window': ['Return the fewest consonants in a window of length k.', ({ k }, v) => k - v],
  'longest-window-with-limited-spread': [
    'Return the minimum total number of items to trim from the ends to satisfy the limit.',
    ({ nums }, v) => nums.length - v,
  ],
  'shortest-covering-substring': [
    'Return the starting index of the best window, or −1.',
    ({ s }, out) => (out ? s.indexOf(out) : -1),
  ],
  'count-windows-with-small-product': [
    'Count the nonempty windows with product at least the limit.',
    ({ nums }, v) => (nums.length * (nums.length + 1)) / 2 - v,
  ],
  'reverse-linked-list': [changes, changed],
  'middle-list-suffix': [
    'Return the first middle value for even lengths, or −1 for empty.',
    ({ values }) => values[Math.floor((values.length - 1) / 2)] ?? -1,
  ],
  'remove-node-from-end': ['Return the removed value.', ({ values, n }) => values.at(-n)],
  'palindromic-linked-list': [mismatches, ({ values }) => mirror(values)],
  'rotate-list-right': [last, atEnd],
  'swap-adjacent-list-nodes': [changes, changed],
  'reverse-list-prefix': [changes, changed],
  'find-list-cycle-entry': [
    'Count nodes in the cycle, or 0 for no cycle.',
    ({ nextIndices }, entry) => chains(nextIndices, entry).length,
  ],
  'intersect-linked-chains': [
    'Count the shared nodes.',
    ({ nextIndices }, entry) => chains(nextIndices, entry).length,
  ],
  'interleave-linked-lists': [last, atEnd],
  'rotate-queue-left': [changes, changed],
  'ticket-line-finish-time': [
    'How many tickets are still wanted when person k finishes?',
    ({ tickets }, elapsed) => sum(tickets) - elapsed,
  ],
  'first-unique-in-stream': ['Count arrivals after which no letter is unique.', (_, out) => freq(out, '#')],
  'recent-ping-counts': [
    'Return the largest number of pings in any window, or 0.',
    (_, out) => Math.max(0, ...out),
  ],
  'bounded-queue-commands': ['Count rejected pushes.', (_, out) => freq(out, false)],
  'arrange-deck-for-reveal': [
    'Return the last card in the required initial order, or −1.',
    (_, out) => out.at(-1) ?? -1,
  ],
  'students-without-lunch': ['Count the students who eat.', ({ students }, v) => students.length - v],
  'circle-elimination-survivor': ['Use labels 1 through n. Return the surviving label.', (_, v) => v + 1],
  'rolling-window-maximum': ['Count distinct window maxima.', (_, out) => distinct(out)],
  'interleave-queue-halves': [changes, changed],
  'binary-tree-max-depth': ['Count nodes on the deepest level.', (x) => levels(x).at(-1)?.length ?? 0],
  'binary-tree-level-sums': [
    'Return the first zero-based level with maximum sum, or −1.',
    (_, out) => out.indexOf(Math.max(...out)),
  ],
  'validate-binary-search-tree': [
    'How many distinct non-null values occur?',
    ({ root }) => distinct(root.filter((x) => x !== null)),
  ],
  'binary-tree-diameter': [
    'Count nodes along the longest path, or 0 for an empty tree.',
    ({ root }, v) => (root.length ? v + 1 : 0),
  ],
  'path-with-target-sum': [
    'Count levels whose sum equals target.',
    (x) => count(levels(x), (row) => sum(row) === x.target),
  ],
  'most-nodes-on-one-level': [
    'Return the earliest zero-based level with the maximum number of nodes, or −1.',
    (x, v) => levels(x).findIndex((row) => row.length === v),
  ],
  'mirror-symmetric-tree': [
    'Count levels whose non-null values read the same both ways.',
    (x) => count(levels(x), (row) => !mirror(row)),
  ],
  'binary-tree-right-view': ['Count distinct visible values.', (_, out) => distinct(out)],
  'count-tree-leaves': ['Count non-leaf nodes.', ({ root }, v) => count(root, (x) => x !== null) - v],
  'bst-kth-smallest': [
    'Return the kth largest value.',
    ({ root, k }) => sorted(root.filter((x) => x !== null)).at(-k),
  ],
  'count-connected-components': [
    'How many edges must be added to connect all components?',
    (_, v) => Math.max(0, v - 1),
  ],
  'shortest-unweighted-path': [
    'How many vertices does a shortest path visit? Return 0 if disconnected.',
    (_, v) => v + 1,
  ],
  'check-bipartite-graph': [
    'Count vertices without incident edges.',
    ({ n, edges }) => n - distinct(edges.flat()),
  ],
  'detect-directed-cycle': [
    'Count vertices with no outgoing edges.',
    ({ n, edges }) => n - distinct(edges.map(([u]) => u)),
  ],
  'nearest-maze-exit': [
    'Count moves on the way out and back. Return −1 if trapped.',
    (_, v) => (v < 0 ? -1 : v * 2),
  ],
  'grid-spread-time': [
    'Return the number of fresh cells at the start that must be converted, or −1 if impossible.',
    ({ grid }, v) => (v < 0 ? -1 : freq(grid.flat(), 1)),
  ],
  'eventually-safe-vertices': [
    'Count vertices that can reach a cycle.',
    ({ graph }, out) => graph.length - out.length,
  ],
  'weighted-distance-table': ['Return the greatest finite shortest distance.', (_, out) => Math.max(...out)],
  'count-paths-in-dag': [
    'Count vertices other than end with no outgoing edges.',
    ({ graph, end }) => count(graph, (row, i) => i !== end && !row.length),
  ],
  'find-town-judge': ['Count people who trust nobody.', ({ n, trust }) => n - distinct(trust.map(([v]) => v))],
  'count-words-with-prefix': [
    'Count matching entries including duplicates.',
    ({ words, prefix }) => count(words, (w) => w.startsWith(prefix)),
  ],
  'shortest-unique-prefixes': [
    'Return the total length of the chosen prefixes.',
    (_, out) => sum(out.map((w) => w.length)),
  ],
  'wildcard-word-lookup': ['Count matching patterns.', (_, out) => count(out, Boolean)],
  'replace-words-with-roots': ['Count words actually shortened.', ({ words }, out) => differences(words, out)],
  'count-distinct-prefixes': ['Count distinct nonempty suffixes.', ({ words }) => distinct(suffixes(words))],
  'longest-buildable-dictionary-word': ['Return the length of the best buildable word.', (_, out) => out.length],
  'autocomplete-first-three': ['Return the number of suggestions displayed.', (_, out) => out.length],
  'mutable-prefix-count': ['Return the largest reported count, or 0.', (_, out) => Math.max(0, ...out)],
  'longest-prefix-shared-by-two': [
    'Return the length of the longest suffix shared by two entries.',
    ({ words }) => {
      const all = suffixes(words);
      return Math.max(0, ...all.filter((s, i) => all.indexOf(s) !== i).map((s) => s.length));
    },
  ],
  'count-suffix-matches': ['Return the number of suffix queries with no matches.', (_, out) => freq(out, 0)],
  'fewest-coins-for-amount': [
    'Use each coin at most once. Return the fewest needed, or −1.',
    ({ coins, amount }) => {
      const dp = Array(amount + 1).fill(Infinity);
      dp[0] = 0;
      for (const c of coins) for (let i = amount; i >= c; i--) dp[i] = Math.min(dp[i], 1 + dp[i - c]);
      return isFinite(dp[amount]) ? dp[amount] : -1;
    },
  ],
  'largest-nonadjacent-sum': [
    'Return the larger sum from taking all even or all odd positions. You may take nothing.',
    ({ nums }) => Math.max(0, ...[0, 1].map((k) => sum(nums.filter((_, i) => i % 2 === k)))),
  ],
  'count-paths-around-blocks': [
    'Remove the first blocked cell in row order, if present. Count paths modulo 1000000007.',
    ({ grid }) => {
      const dp = [1];
      let removed = false;
      for (const row of grid)
        row.forEach((v, i) => {
          dp[i] = v && removed ? 0 : ((dp[i] || 0) + (dp[i - 1] || 0)) % 1000000007;
          removed ||= v === 1;
        });
      return dp.at(-1);
    },
  ],
  'longest-increasing-subsequence': [
    'Allow equal adjacent values. Return the longest nondecreasing subsequence length.',
    ({ nums }) => increasing(nums),
  ],
  'minimum-edit-distance': [
    'Return the edit distance if replacements cost 2 and insertions and deletions cost 1.',
    ({ a, b }) => {
      const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
      for (let i = 1; i <= a.length; i++) {
        const old = dp.slice();
        dp[0] = i;
        for (let j = 1; j <= b.length; j++)
          dp[j] = a[i - 1] === b[j - 1] ? old[j - 1] : 1 + Math.min(old[j], dp[j - 1]);
      }
      return dp.at(-1);
    },
  ],
  'longest-common-subsequence': [
    'Return the fewest deletions across both strings needed to make them equal.',
    ({ a, b }, v) => a.length + b.length - 2 * v,
  ],
  'has-subset-with-sum': ['Count individual entries equal to target.', ({ nums, target }) => freq(nums, target)],
  'count-digit-decodings': [
    'Count valid adjacent two-digit codes, allowing overlaps.',
    ({ s }) => count([...s], (_, i) => i > 0 && +s.slice(i - 1, i + 1) >= 10 && +s.slice(i - 1, i + 1) <= 26),
  ],
  'minimum-frog-jump-energy': [
    'Only one-stone jumps are allowed. Return the total cost.',
    ({ heights }) => sum(heights.slice(1).map((h, i) => Math.abs(h - heights[i]))),
  ],
  'maximum-rod-value': [
    'Allow at most one cut. Return the maximum sale price.',
    ({ prices }) =>
      prices.length
        ? Math.max(prices.at(-1), ...prices.slice(0, -1).map((p, i) => p + prices[prices.length - i - 2]))
        : 0,
  ],
};
