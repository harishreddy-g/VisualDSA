export function structures(slug, data, step) {
  const { s, actions, nums, temperatures, heights, commands, pushed, popped, values, nextIndices, k, tickets, n } =
    data;
  const stack = [],
    out = [];
  let best = 0;
  switch (slug) {
    case 'undo-edit-history':
    case 'cancel-adjacent-pairs':
    case 'simplify-directory-path':
      for (const x of actions ?? s ?? data.path.split('/')) {
        if (data.path && (!x || x === '.')) continue;
        const remove = actions ? x === 'UNDO' : data.path ? x === '..' : x === stack.at(-1);
        if (remove) stack.pop();
        else stack.push(x);
        step(remove ? 'Remove the top item' : 'Push an item', { item: x, stack });
      }
      return actions ? stack : data.path ? '/' + stack.join('/') : stack.join('');
    case 'wait-for-warmer-day':
    case 'circular-next-greater': {
      const xs = nums || temperatures;
      const answers = xs.map(() => (nums ? null : 0));
      for (let i = 0; i < xs.length * (nums ? 2 : 1); i++) {
        const value = xs[i % xs.length];
        while (stack.length && xs[stack.at(-1)] < value) {
          const j = stack.pop();
          answers[j] = nums ? value : i - j;
        }
        if (i < xs.length) stack.push(i);
        step('Resolve smaller pending entries', { value, pending: stack, answers });
      }
      return answers;
    }
    case 'evaluate-postfix-expression':
      for (const x of data.tokens) {
        if (Number.isInteger(x)) stack.push(x);
        else {
          const b = stack.pop(),
            a = stack.pop();
          if (a === undefined || !['+', '-', '*'].includes(x)) throw Error();
          stack.push(x === '+' ? a + b : x === '-' ? a - b : a * b);
          if (stack.at(-1) < -2147483648 || stack.at(-1) > 2147483647) throw Error();
        }
        step('Read a token and update the stack', { token: x, stack });
      }
      if (stack.length !== 1) throw Error();
      return stack[0];
    case 'expand-repeated-text': {
      let text = '',
        count = '';
      for (const c of s) {
        if (/\d/.test(c)) count += c;
        else if (c === '[' && +count > 0 && +count <= 512) {
          stack.push([text, +count]);
          text = '';
          count = '';
        } else if (count) throw Error();
        else if (c === ']' && stack.length && text) {
          const [prev, n] = stack.pop();
          if (prev.length + text.length * n > 512) throw Error();
          text = prev + text.repeat(n);
        } else if (/[a-z]/.test(c)) text += c;
        else throw Error();
        step('Decode the current group', { symbol: c, stack, text });
      }
      if (stack.length || count) throw Error();
      return text;
    }
    case 'largest-histogram-rectangle':
      for (let i = 0; i <= heights.length; i++) {
        const height = heights[i] ?? 0;
        while (stack.length && height < heights[stack.at(-1)]) {
          const h = heights[stack.pop()];
          const width = i - (stack.at(-1) ?? -1) - 1;
          best = Math.max(best, h * width);
          step('Close a rectangle', { height: h, width, best });
        }
        stack.push(i);
      }
      return best;
    case 'validate-stack-pop-order':
      for (const x of pushed) {
        stack.push(x);
        while (stack.length && stack.at(-1) === popped[best]) {
          stack.pop();
          best++;
        }
        step('Pop matching entries', { pushed: x, matched: best, stack });
      }
      return best === popped.length;
    case 'minimum-stack-queries':
    case 'bounded-queue-commands':
      for (const [op, x] of commands) {
        if (op === 'push') {
          if (data.capacity) out.push(stack.length < data.capacity);
          if (!data.capacity || out.at(-1)) stack.push(x);
        } else if (op === 'min') out.push(stack.length ? Math.min(...stack) : null);
        else if (op === 'front') out.push(stack[0] ?? null);
        else out.push((data.capacity ? stack.shift() : stack.pop()) ?? null);
        step('Apply ' + op, { contents: stack, reports: out });
      }
      return out;
    case 'reverse-linked-list':
    case 'reverse-list-prefix':
      for (const [i, x] of values.entries()) {
        if (i < (k ?? values.length)) out.unshift(x);
        else out.push(x);
        step('Relink the next node', { index: i, order: out });
      }
      return out;
    case 'middle-list-suffix':
    case 'remove-node-from-end': {
      const index = data.n ? values.length - data.n : Math.floor(values.length / 2);
      step('Locate the node', { length: values.length, index, value: values[index] ?? null });
      return data.n ? values.filter((_, i) => i !== index) : values.slice(index);
    }
    case 'palindromic-linked-list':
      return values.every((v, i) => {
        const opposite = values.at(-i - 1);
        step('Compare mirrored nodes', { index: i, value: v, opposite });
        return v === opposite;
      });
    case 'rotate-list-right':
    case 'rotate-queue-left': {
      const offset = values.length ? (slug === 'rotate-list-right' ? -k : k) % values.length : 0;
      step('Split at the wrapped offset', { offset, front: values.slice(offset), back: values.slice(0, offset) });
      return values.slice(offset).concat(values.slice(0, offset));
    }
    case 'swap-adjacent-list-nodes':
      for (let i = 0; i < values.length; i += 2) {
        out.push(...values.slice(i, i + 2).reverse());
        step('Reverse the next pair', { index: i, order: out });
      }
      return out;
    case 'find-list-cycle-entry':
    case 'intersect-linked-chains': {
      function walk(index) {
        const seen = new Set();
        while (index !== -1 && !seen.has(index)) {
          seen.add(index);
          step('Follow the next link', { index, visited: [...seen], next: nextIndices[index] });
          index = nextIndices[index];
        }
        if (slug === 'intersect-linked-chains' && index !== -1) throw Error();
        return { index, seen };
      }
      if ('head' in data) return walk(data.head).index;
      const a = walk(data.headA),
        b = walk(data.headB);
      return [...a.seen].find((i) => b.seen.has(i)) ?? -1;
    }
    case 'interleave-linked-lists':
    case 'interleave-queue-halves': {
      const a = data.a || values.slice(0, values.length / 2),
        b = data.b || values.slice(values.length / 2);
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if (i < a.length) out.push(a[i]);
        if (i < b.length) out.push(b[i]);
        step('Alternate the two sequences', { index: i, out });
      }
      return out;
    }
    case 'ticket-line-finish-time':
      for (const [i, wanted] of tickets.entries()) {
        const served = Math.min(wanted, tickets[k] - Number(i > k));
        best += served;
        step('Count purchases before the target leaves', { person: i, served, seconds: best });
      }
      return best;
    case 'first-unique-in-stream': {
      const counts = new Map();
      for (const c of s) {
        counts.set(c, (counts.get(c) || 0) + 1);
        stack.push(c);
        while (counts.get(stack[0]) > 1) stack.shift();
        out.push(stack[0] ?? '#');
        step('Discard repeated letters at the front', { letter: c, queue: stack, reports: out });
      }
      return out.join('');
    }
    case 'recent-ping-counts':
      for (const time of data.times) {
        stack.push(time);
        while (stack[0] < time - data.window) stack.shift();
        out.push(stack.length);
        step('Keep timestamps in the inclusive window', { time, queue: stack, count: stack.length });
      }
      return out;
    case 'arrange-deck-for-reveal':
      for (const x of [...data.deck].sort((a, b) => b - a)) {
        if (out.length) out.unshift(out.pop());
        out.unshift(x);
        step('Undo one reveal', { card: x, deck: out });
      }
      return out;
    case 'students-without-lunch': {
      const queue = [...data.students];
      for (const meal of data.sandwiches) {
        if (!queue.includes(meal)) break;
        while (queue[0] !== meal) queue.push(queue.shift());
        queue.shift();
        step('Serve the first matching student', { meal, queue });
      }
      return queue.length;
    }
    case 'circle-elimination-survivor':
      for (let size = 2; size <= n; size++) {
        best = (best + k) % size;
        step('Restore one person and shift the survivor', { size, survivor: best });
      }
      return best;
    case 'rolling-window-maximum':
      for (const [i, v] of nums.entries()) {
        if (stack[0] <= i - k) stack.shift();
        while (stack.length && nums[stack.at(-1)] <= v) stack.pop();
        stack.push(i);
        if (i >= k - 1) out.push(nums[stack[0]]);
        step('Keep candidates in decreasing order', { index: i, candidates: stack, maxima: out });
      }
      return out;
    default:
      throw Error();
  }
}
