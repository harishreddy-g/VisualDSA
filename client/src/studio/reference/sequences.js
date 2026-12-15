// Small, traceable reference implementations for interactive inputs only.
const asc = (a, b) => a - b;
const unique = (xs) => [...new Set(xs)];
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const sorted = (xs) => [...xs].sort(asc);
const canonical = (s) => [...s].sort().join('');
const pal = (s) => [...s].reverse().join('') === s;
function counts(xs, step) {
  const map = new Map();
  for (const x of xs) {
    map.set(x, (map.get(x) || 0) + 1);
    step('Count each occurrence', { value: x, counts: [...map] });
  }
  return map;
}

export function sequence(slug, input, step) {
  const { nums, n, target, a, b, s, t, heights, prices, words, k, limit } = input;
  let best = 0,
    total = 0;
  const out = [];
  switch (slug) {
    case 'fibonacci-number':
    case 'climbing-stairs': {
      let current = slug === 'climbing-stairs' ? 1 : 0,
        next = 1;
      for (let i = 0; i < n; i++) {
        [current, next] = [next, current + next];
        step('Advance one position', { index: i + 1, current, next });
      }
      return current;
    }
    case 'single-number':
      for (const x of nums) {
        total ^= x;
        step('Cancel matching bits with XOR', { value: x, remaining: total });
      }
      return total;
    case 'reverse-string': {
      const text = s.slice();
      for (let i = 0, j = s.length - 1; i < j; i++, j--) {
        [text[i], text[j]] = [text[j], text[i]];
        step('Swap both ends', { left: i, right: j, text });
      }
      return text;
    }
    case 'longest-common-prefix': {
      let prefix = input.strs[0];
      for (const word of input.strs) {
        while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);
        step('Keep only the shared prefix', { word, prefix });
      }
      return prefix;
    }
    case 'maximum-subarray':
      best = -Infinity;
      for (const x of nums) {
        total = Math.max(x, total + x);
        best = Math.max(total, best);
        step('Extend the slice or start again', { value: x, endingHere: total, best });
      }
      return best;
    case 'best-time-to-buy-and-sell-stock': {
      let min = Infinity;
      for (const price of prices) {
        min = Math.min(min, price);
        best = Math.max(best, price - min);
        step('Compare today with the cheapest price so far', { price, min, best });
      }
      return best;
    }
    case 'valid-anagram':
      step('Put the letters in order', { first: canonical(s), second: canonical(t) });
      return canonical(s) === canonical(t);
    case 'contains-duplicate':
    case 'first-repeated-value': {
      const seen = new Set();
      for (const x of nums) {
        step('Look for an earlier occurrence', { value: x, seen: [...seen], repeated: seen.has(x) });
        if (seen.has(x)) return slug === 'contains-duplicate' ? true : x;
        seen.add(x);
      }
      return slug === 'contains-duplicate' ? false : null;
    }
    case 'first-unique-index': {
      const freq = counts(s, step);
      return [...s].findIndex((c) => freq.get(c) === 1);
    }
    case 'multiset-intersection':
    case 'assemble-note': {
      const freq = counts(a ?? input.letters, step);
      for (const x of b ?? input.note) {
        if (freq.get(x)) {
          freq.set(x, freq.get(x) - 1);
          out.push(x);
        }
        step('Consume a match if available', { value: x, matched: out, remaining: [...freq] });
      }
      return a ? sorted(out) : out.length === input.note.length;
    }
    case 'unique-occurrence-counts': {
      const freq = [...counts(nums, step).values()];
      return unique(freq).length === freq.length;
    }
    case 'smallest-mode': {
      const freq = counts(nums, step);
      return sorted([...freq.keys()]).find((x) => freq.get(x) === Math.max(...freq.values()));
    }
    case 'longest-consecutive-run': {
      const values = new Set(nums);
      for (const start of values)
        if (!values.has(start - 1)) {
          let end = start;
          while (values.has(end + 1)) end++;
          best = Math.max(best, end - start + 1);
          step('Walk from the start of a run', { start, end, best });
        }
      return best;
    }
    case 'equal-sum-pair-count':
    case 'target-sum-subarrays': {
      const prefix = slug === 'target-sum-subarrays';
      const freq = new Map(prefix ? [[0, 1]] : []);
      let running = 0;
      for (const x of nums) {
        running = prefix ? running + x : x;
        const need = prefix ? running - target : target - x;
        total += freq.get(need) || 0;
        freq.set(running, (freq.get(running) || 0) + 1);
        step('Count previous matches before storing', { running, need, total, frequencies: [...freq] });
      }
      return total;
    }
    case 'shifted-word-groups': {
      const groups = new Set();
      for (const word of words) {
        const gaps = [...word.slice(1)].map((c, i) => (c.charCodeAt(0) - word.charCodeAt(i) + 26) % 26);
        groups.add(gaps.join(','));
        step('Group by cyclic letter gaps', { word, gaps, groups: groups.size });
      }
      return groups.size;
    }
    case 'sorted-pair-exists':
    case 'count-pairs-below-limit':
      for (let i = 0, j = nums.length - 1; i < j; ) {
        const pair = nums[i] + nums[j];
        if (pair < limit) total += j - i;
        step('Compare the two ends', { left: i, right: j, pair, total });
        if (pair === target) return true;
        if (pair < (target ?? limit)) i++;
        else j--;
      }
      return target === undefined ? total : false;
    case 'palindrome-after-one-removal':
      for (let i = 0, j = s.length - 1; i < j; i++, j--) {
        step('Compare opposite characters', { left: s[i], right: s[j], match: s[i] === s[j] });
        if (s[i] !== s[j]) return pal(s.slice(i + 1, j + 1)) || pal(s.slice(i, j));
      }
      return true;
    case 'move-zeroes-to-end':
    case 'remove-target-stably':
      for (const x of nums) {
        if (x !== (target ?? 0)) out.push(x);
        step('Keep the surviving values in order', { value: x, out });
      }
      return target === undefined ? out.concat(Array(nums.length - out.length).fill(0)) : out;
    case 'sorted-squares':
      for (let i = 0, j = nums.length - 1; i <= j; ) {
        const v = Math.abs(nums[i]) > Math.abs(nums[j]) ? nums[i++] : nums[j--];
        out.unshift(v * v);
        step('Place the larger square', { value: v, out });
      }
      return out;
    case 'sorted-array-union':
      for (const x of sorted([...a, ...b])) {
        if (out.at(-1) !== x) out.push(x);
        step('Keep each distinct value once', { value: x, out });
      }
      return out;
    case 'widest-water-container':
      for (let i = 0, j = heights.length - 1; i < j; ) {
        best = Math.max(best, (j - i) * Math.min(heights[i], heights[j]));
        step('Measure and move the shorter side', { left: i, right: j, best });
        if (heights[i] < heights[j]) i++;
        else j--;
      }
      return best;
    case 'reverse-vowel-positions': {
      const vowels = s.match(/[aeiou]/gi) || [];
      return s.replace(/[aeiou]/gi, (c) => {
        const replace = vowels.pop();
        step('Use the last remaining vowel', { vowel: c, replace, vowels });
        return replace;
      });
    }
    case 'equal-after-backspaces': {
      const type = (text) => {
        const stack = [];
        for (const c of text) {
          if (c === '#') stack.pop();
          else stack.push(c);
          step('Apply one keystroke', { key: c, stack });
        }
        return stack.join('');
      };
      return type(s) === type(t);
    }
  }
  return searchOrSort(slug, input, step);
}

function searchOrSort(slug, input, step) {
  const { nums, target, n, signals, matrix, weights, days, k } = input;
  function first(high, matches, low = 0) {
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const qualifies = matches(mid);
      step('Narrow the half-open search range', { low, mid, high, qualifies });
      if (qualifies) high = mid;
      else low = mid + 1;
    }
    return low;
  }
  switch (slug) {
    case 'lower-bound-index':
      return first(nums.length, (i) => nums[i] >= target);
    case 'upper-bound-index':
      return first(nums.length, (i) => nums[i] > target);
    case 'count-target-occurrences':
      return first(nums.length, (i) => nums[i] > target) - first(nums.length, (i) => nums[i] >= target);
    case 'integer-square-root':
      return first(Math.min(n + 1, 1000001), (i) => i * i > n) - 1;
    case 'first-active-signal': {
      const index = first(signals.length, (i) => signals[i]);
      return index === signals.length ? -1 : index;
    }
    case 'find-in-rotated-array': {
      const index = first(nums.length, (i) =>
        nums[i] < nums[0] === target < nums[0] ? nums[i] >= target : nums[i] < nums[0],
      );
      return nums[index] === target ? index : -1;
    }
    case 'mountain-peak-index':
      return first(nums.length - 1, (i) => nums[i] > nums[i + 1]);
    case 'kth-missing-positive':
      return k + first(nums.length, (i) => nums[i] - i - 1 >= k);
    case 'minimum-parcel-capacity':
      return first(
        sum(weights),
        (cap) => {
          let count = 1,
            load = 0;
          for (const w of weights) {
            if (load + w > cap) {
              count++;
              load = 0;
            }
            load += w;
          }
          return count <= days;
        },
        Math.max(...weights),
      );
    case 'find-in-ordered-grid': {
      const cells = matrix.flat();
      return cells[first(cells.length, (i) => cells[i] >= target)] === target;
    }
    case 'merge-overlapping-intervals': {
      const merged = [];
      for (const [start, end] of [...input.intervals].sort((a, b) => a[0] - b[0])) {
        const prev = merged.at(-1);
        if (prev && prev[1] >= start) prev[1] = Math.max(prev[1], end);
        else merged.push([start, end]);
        step('Merge touching intervals', { start, end, merged });
      }
      return merged;
    }
    case 'minimum-meeting-rooms': {
      let rooms = 0,
        peak = 0;
      const events = input.meetings
        .flatMap(([a, b]) => [
          [a, 1],
          [b, -1],
        ])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (const [time, change] of events) {
        rooms += change;
        peak = Math.max(rooms, peak);
        step(change > 0 ? 'Start a meeting' : 'Free a room', { time, rooms, peak });
      }
      return peak;
    }
    case 'count-sort-inversions': {
      let pairs = 0;
      nums.forEach((x, i) => {
        pairs += nums.slice(i + 1).filter((y) => y < x).length;
        step('Count smaller values to the right', { index: i, value: x, pairs });
      });
      return pairs;
    }
    default: {
      const compare =
        slug === 'rank-scoreboard'
          ? (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
          : slug === 'sort-by-magnitude'
            ? (a, b) => Math.abs(a) - Math.abs(b) || a - b
            : asc;
      const order = [];
      for (const x of nums || input.colors || input.rows) {
        let i = order.length;
        while (i && compare(x, order[i - 1]) < 0) i--;
        order.splice(i, 0, x);
        step('Insert into the ordered prefix', { index: i, order });
      }
      if (slug === 'kth-largest-value') return order.at(-k);
      if (slug === 'smallest-sorted-gap') return Math.min(...order.slice(1).map((x, i) => x - order[i]));
      if (slug === 'alternate-low-high')
        return order.map((_, i) => order[i % 2 ? order.length - (i + 1) / 2 : i / 2]);
      return order;
    }
  }
}
