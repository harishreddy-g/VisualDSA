// A frame captures one decision. The board and the prediction both read that
// snapshot, so they describe the same state even on a custom input.
export function recorder() {
  const frames = [];
  function emit(title, detail, scene, label, value) {
    if (frames.length >= 78) return;
    frames.push({ title, detail, scene: structuredClone(scene),
      stats: [[label, value]], lists: [], question: { label, value } });
  }
  return { frames, emit };
}

export function breadthFirst(graph, start, end, emit, noun = 'vertex') {
  const queue = [start], dist = graph.map(() => -1);
  dist[start] = 0;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    const added = [];
    if (current !== end) for (const to of graph[current]) {
      if (dist[to] >= 0) continue;
      dist[to] = dist[current] + 1;
      queue.push(to);
      added.push(to);
    }
    emit?.('Visit ' + noun + ' ' + current, current === end
      ? 'The queue processes each distance before moving to the next. This is the shortest route.'
      : added.length ? 'New neighbors ' + added.join(', ') + ' are one step farther away. Mark them now so a cycle cannot enqueue them again.'
      : 'There are no unseen neighbors. Continue with the next item in the queue if one remains.',
      { kind:'graph', graph, current, added, dist, queue:queue.slice(head+1), end }, 'Distance from start', dist[current]);
    if (current === end) break;
  }
  return dist[end];
}

// Index i has children 2i+1 and 2i+2. Report swaps to expose heap repair.
export function minHeap(onSwap) {
  const data = [];
  function swap(i,j) {
    [data[i],data[j]] = [data[j],data[i]];
    onSwap?.(data,i,j);
  }
  function push(value) {
    data.push(value);
    let i = data.length-1;
    while (i && data[i] < data[(i-1)>>1]) {
      const parent = (i-1)>>1;
      swap(i,parent);
      i = parent;
    }
  }
  function pop() {
    const value = data[0], last = data.pop();
    if (data.length) {
      data[0] = last;
      let i = 0;
      while (2*i+1 < data.length) {
        let child = 2*i+1;
        if (data[child+1] < data[child]) child++;
        if (data[i] <= data[child]) break;
        swap(i,child);
        i = child;
      }
    }
    return value;
  }
  return {data, push, pop};
}

const within = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const vector = (a, max) => Array.isArray(a) && within(a.length,1,24) && a.every(x => within(x,0,max));
const valid = {
  'cache-span': ({files,limit}) => vector(files,1e6) && within(limit,1,20000),
  'repair-shifts': ({pay,rest}) => vector(pay,10000) && vector(rest,10000) && rest.length === pay.length,
  'station-express': ({express}) => Array.isArray(express) && vector(express,express.length-1),
  'upload-credits': ({fees,credits}) => vector(fees,10000) && within(credits,0,fees.length),
  'village-signal': ({sites,radius}) => vector(sites,1e9) && within(radius,0,1e9) && sites.every((v,i) => !i || sites[i-1] <= v),
  'drone-loop': ({moves}) => typeof moves === 'string' && /^[NESW]{1,24}$/.test(moves),
};

export function scenarioAnswer(slug, input, emit) {
  if (!valid[slug](input)) throw Error('Check the constraints and use at most 24 elements for a walkthrough.');
  const { files, limit, pay, rest, express, fees, credits, sites, radius, moves } = input;
  switch (slug) {
    case 'cache-span': {
      let left = 0, best = 0;
      const counts = new Map();
      for (const [right, id] of files.entries()) {
        counts.set(id, (counts.get(id) || 0)+1);
        while (counts.size > limit) {
          const old = files[left++];
          counts.set(old, counts.get(old)-1);
          if (!counts.get(old)) counts.delete(old);
          emit?.('Release file ' + old, 'The cache overflowed. Move the left edge until at most ' + limit + ' different files remain.',
            {kind:'window', values:files, left, right, focus:left-1}, 'Distinct files', counts.size);
        }
        best = Math.max(best,right-left+1);
        emit?.('Include request ' + right, 'The window fits. Its length is ' + (right-left+1) + ' and repeated requests share a slot.',
          {kind:'window', values:files, left, right}, 'Longest valid span', best);
      }
      return best;
    }
    case 'repair-shifts': {
      const dp = Array(pay.length+1).fill(null);
      dp[pay.length] = 0;
      for (let i = pay.length-1; i >= 0; i--) {
        const next = Math.min(pay.length, i+rest[i]+1);
        const work = pay[i]+dp[next], skip = dp[i+1];
        dp[i] = Math.max(work,skip);
        emit?.('Decide day ' + i, 'Working earns ' + pay[i] + ' + ' + dp[next] + ' after resting. Skipping keeps ' + skip + '. Take the larger total.',
          {kind:'dp', values:dp, focus:i, sources:[i+1,next], caption:'Best pay from each day'}, 'Best remaining pay', dp[i]);
      }
      return dp[0];
    }
    case 'station-express': {
      const graph = express.map((to,i) => [...new Set([i-1,i+1,to].filter(x => x >= 0 && x < express.length))]);
      return breadthFirst(graph,0,express.length-1,emit,'station');
    }
    case 'upload-credits': {
      const heap = minHeap();
      let bill = 0;
      for (const fee of fees) {
        heap.push(fee);
        const due = heap.data.length > credits ? heap.pop() : 0;
        bill += due;
        emit?.('Process fee ' + fee, 'Keep up to ' + credits + ' largest fees waived. The cheapest excess fee adds ' + due + ' to the bill.',
          {kind:'heap', values:heap.data, active:[0]}, 'Amount due', bill);
      }
      return bill;
    }
    case 'village-signal': {
      let i = 0, count = 0;
      while (i < sites.length) {
        const left = i;
        while (i+1 < sites.length && sites[i+1] <= sites[left]+radius) i++;
        const tower = i;
        while (i < sites.length && sites[i] <= sites[tower]+radius) i++;
        count++;
        emit?.('Place a tower at ' + sites[tower], 'The first uncovered village is at ' + sites[left] + '. Moving this tower farther right would miss it. Coverage reaches ' + (sites[tower]+radius) + '.',
          {kind:'window', values:sites, left, right:i-1, focus:tower, marker:'Tower'}, 'Towers placed', count);
      }
      return count;
    }
    case 'drone-loop': {
      const first = new Map([['0,0',0]]), points = [[0,0]];
      let x = 0, y = 0, best = 0;
      for (const dir of moves) {
        x += (dir === 'E') - (dir === 'W');
        y += (dir === 'N') - (dir === 'S');
        const point = [x,y], key = point.join(','), index = points.length;
        const seen = first.has(key);
        if (!seen) first.set(key,index);
        const length = index-first.get(key);
        points.push(point);
        best = Math.max(best,length);
        emit?.('Fly ' + dir + ' to (' + key + ')', seen
          ? 'We first reached this point after ' + first.get(key) + ' moves. Returning now closes a loop of length ' + length + '.'
          : 'Save this first visit. Returning later will close a loop.', {kind:'route', points, start:first.get(key)}, 'Longest closed route', best);
      }
      return best;
    }
  }
}
