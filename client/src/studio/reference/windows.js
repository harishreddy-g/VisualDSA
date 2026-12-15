export function windows(slug, { nums, s, k, pattern, bits, limit, target }, step) {
  const xs = nums ?? bits ?? s;
  const out = [],
    freq = new Map();
  let left = 0,
    total = 0,
    product = 1,
    zeros = 0,
    best = slug === 'maximum-fixed-window-sum' ? -Infinity : 0,
    text = '';
  const need = new Map();
  for (const c of pattern || (typeof target === 'string' ? target : '')) need.set(c, (need.get(c) || 0) + 1);
  const covers = () => [...need].every(([c, n]) => freq.get(c) >= n);
  function update(x, d) {
    freq.set(x, (freq.get(x) || 0) + d);
    if (!freq.get(x)) freq.delete(x);
    if (typeof x === 'number') total += x * d;
    else if ('aeiou'.includes(x)) total += d;
    if (x === 0) zeros += d;
    if (slug === 'count-windows-with-small-product') product = d === 1 ? product * x : product / x;
  }
  for (let r = 0; r < xs.length; r++) {
    update(xs[r], 1);
    const size = () => r - left + 1;
    const drop = () => update(xs[left++], -1);
    const report = () =>
      step('Inspect the current window', {
        left,
        right: r,
        window: xs.slice(left, r + 1),
        ...(out.length ? { out } : { best: text || best }),
      });
    if (slug === 'shortest-covering-substring' || slug === 'shortest-positive-target-window') {
      while (left <= r && (nums ? total >= target : covers())) {
        if (!best || size() < best) {
          best = size();
          if (!nums) text = s.slice(left, r + 1);
        }
        report();
        drop();
      }
    } else if (slug === 'count-windows-with-small-product') {
      while (left <= r && product >= limit) drop();
      best += size();
    } else if (slug.startsWith('longest-')) {
      while (
        bits ? zeros > k : nums ? Math.max(...freq.keys()) - Math.min(...freq.keys()) > limit : freq.size < size()
      )
        drop();
      best = Math.max(best, size());
    } else {
      const width = k ?? pattern.length;
      if (size() > width) drop();
      if (size() === width) {
        if (pattern) {
          if (covers()) out.push(left);
        } else if (slug === 'distinct-values-in-windows') out.push(freq.size);
        else best = Math.max(best, total);
      }
    }
    if (Number.isFinite(best)) report();
  }
  return slug === 'shortest-covering-substring'
    ? text
    : pattern || slug === 'distinct-values-in-windows'
      ? out
      : best;
}

export function dynamic(slug, { coins, amount, nums, a, b, s, heights, prices, grid, target }, step) {
  let dp = [0];
  const report = (i) =>
    step('Reuse previously solved subproblems', {
      index: i,
      table: dp.map((x) => (Number.isFinite(x) ? x : '∞')),
    });
  if (grid) {
    dp = [1];
    grid.forEach((row, i) => {
      row.forEach((v, j) => {
        dp[j] = v ? 0 : (dp[j] || 0) + (dp[j - 1] || 0);
      });
      report(i);
    });
    if (dp.at(-1) > 2147483647) throw Error();
    return dp.at(-1);
  }
  if (a !== undefined) {
    const edit = slug === 'minimum-edit-distance';
    dp = Array.from({ length: b.length + 1 }, (_, j) => (edit ? j : 0));
    for (let i = 1; i <= a.length; i++) {
      const prev = dp;
      dp = [edit ? i : 0];
      for (let j = 1; j <= b.length; j++) {
        dp[j] =
          a[i - 1] === b[j - 1]
            ? prev[j - 1] + Number(!edit)
            : edit
              ? 1 + Math.min(prev[j], prev[j - 1], dp[j - 1])
              : Math.max(prev[j], dp[j - 1]);
      }
      report(i);
    }
    return dp.at(-1);
  }
  if (slug === 'has-subset-with-sum') {
    const sums = new Set([0]);
    for (const x of nums) {
      for (const v of [...sums]) if (x + v <= target) sums.add(x + v);
      step('Use this value at most once', { value: x, reachable: [...sums] });
    }
    return sums.has(target);
  }
  if (s) dp = [1];
  const length = amount ?? (prices ?? nums ?? s ?? heights).length;
  for (let i = 1; i <= length; i++) {
    if (coins) dp[i] = 1 + Math.min(...coins.filter((c) => c <= i).map((c) => dp[i - c]));
    else if (prices) dp[i] = Math.max(...prices.slice(0, i).map((p, j) => p + dp[i - j - 1]));
    else if (s) {
      const pair = Number(s.slice(i - 2, i));
      dp[i] = (s[i - 1] === '0' ? 0 : dp[i - 1]) + (i > 1 && pair >= 10 && pair <= 26 ? dp[i - 2] : 0);
      if (dp[i] > 2147483647) throw Error();
    } else if (heights) {
      if (i >= length) break;
      const cost = (j) => dp[j] + Math.abs(heights[i] - heights[j]);
      dp[i] = Math.min(cost(i - 1), i > 1 ? cost(i - 2) : Infinity);
    } else if (slug === 'longest-increasing-subsequence') {
      dp[i] = 1 + Math.max(0, ...nums.slice(0, i - 1).map((v, j) => (v < nums[i - 1] ? dp[j + 1] : 0)));
    } else dp[i] = Math.max(dp[i - 1], (dp[i - 2] || 0) + nums[i - 1]);
    report(i);
  }
  return slug === 'longest-increasing-subsequence' ? Math.max(...dp) : Number.isFinite(dp.at(-1)) ? dp.at(-1) : -1;
}
