import { breadthFirst, minHeap } from './scenes.js';

function fixedWindow({nums,k}, emit) {
  let sum = 0;
  for (let right = 0; right < nums.length; right++) {
    const left = Math.max(0,right-k+1);
    const old = sum;
    sum += nums[right];
    if (right >= k) sum -= nums[right-k];
    emit('Slide to index ' + right, right < k
      ? 'Add ' + nums[right] + ' to build the first window of size ' + k + '.'
      : 'Remove ' + nums[right-k] + ' and add ' + nums[right] + '. Reuse the previous sum of ' + old + ' instead of adding all ' + k + ' values.',
      {kind:'window',values:nums,left,right}, 'Running sum',sum);
  }
}

function reverse({values, k = values.length},emit) {
  for (let i = 0; i < k; i++) {
    const prefix = values.slice(0,i+1).reverse();
    emit('Redirect node ' + i, i ? 'Save the next node before reversing the link. The previous head becomes the second node of the reversed section.'
      : 'Save the next node first. The first reversed link points to the empty chain.',
      {kind:'links',prefix,rest:values.slice(i+1)}, 'New head value',prefix[0]);
  }
  if (k && k < values.length) emit('Reconnect the suffix','The original first node is now the tail of the reversed prefix. Connect it to the untouched suffix.',
    {kind:'links',prefix:values.slice(0,k).reverse().concat(values.slice(k)),rest:[]},'Reconnected nodes',values.length);
}

function stairs({n}, emit) {
  const dp = Array(n+1).fill(null);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    const sources = i === 1 ? [0] : [i-2,i-1];
    dp[i] = dp[i-1] + (dp[i-2] || 0);
    emit('Reach stair ' + i, i === 1 ? 'There is one empty route to stair zero and one way to take the first step.'
      : 'A final hop has length one or two. Add the two independent route counts ' + dp[i-1] + ' and ' + dp[i-2] + '.',
      {kind:'dp',values:dp,sources,focus:i,caption:'Routes to each stair'}, 'Ways to reach this stair',dp[i]);
  }
}

function kadane({nums},emit) {
  const dp = Array(nums.length).fill(null);
  for (const [i,x] of nums.entries()) {
    const extend = dp[i-1] > 0;
    dp[i] = x + (extend ? dp[i-1] : 0);
    emit('Process ' + x + ' at index ' + i, extend
      ? 'The previous sum is positive. Extending it beats starting over with this value.'
      : 'Start a fresh nonempty subarray here. Keeping a nonpositive prefix cannot increase the sum.',
      {kind:'dp',values:dp,sources:extend ? [i-1] : [],focus:i,caption:'Best sum ending at each index'},'Best ending here',dp[i]);
  }
}

function ropes({nums},emit) {
  const heap = minHeap((values,i,j) => emit('Restore heap order','Swap parent and child to bring smaller lengths toward the root.',
    {kind:'heap',values,active:[i,j]}, 'Current root',values[0]));
  for (const x of nums) heap.push(x);
  emit('Start with the shortest ropes','The root holds a shortest rope. Extract twice before adding the merged rope back.',
    {kind:'heap',values:heap.data,active:[0]}, 'Shortest length',heap.data[0]);
  let cost = 0;
  while (heap.data.length > 1) {
    const first = heap.pop(), second = heap.pop();
    cost += first+second;
    heap.push(first+second);
    emit('Join ' + first + ' and ' + second, 'Pay ' + (first+second) + ' and reinsert the new length. A long rope joined too early would be paid for repeatedly.',
      {kind:'heap',values:heap.data,active:[0]}, 'Cost so far',cost);
  }
}

function signs({nums},emit,slug) {
  // Collapse deeper identical states into counts instead of drawing 2^n leaves.
  let totals = new Map([[0,1]]);
  for (const [i,x] of nums.entries()) {
    const next = new Map();
    for (const [total,count] of totals) for (const choice of [total+x,total-x])
      next.set(choice,(next.get(choice) || 0)+count);
    const branches = [...totals.keys()].slice(0,3).map(t => [t,t+x,t-x]);
    const closest = Math.min(...[...next.keys()].map(Math.abs));
    emit('Branch on ' + x, 'Each partial total has two choices. Equal results share a state but retain both paths, even when the value is zero.',
      {kind:'branches',branches,more:totals.size-branches.length, value:x},
      slug === 'target-signs' ? 'Ways to reach zero' : 'Smallest difference',
      slug === 'target-signs' ? next.get(0) || 0 : closest);
    totals = next;
  }
}

function xor({nums},emit) {
  let mask = 0;
  for (const x of nums) {
    const before = mask;
    mask ^= x;
    emit('Toggle bits with ' + x,'A one in the incoming value flips the corresponding bit. Two identical inputs undo each other.',
      {kind:'bits',before,x,mask},'Checksum',mask);
  }
}

function orbit({nums},emit) {
  const graph = nums.map((x,i) => [(i+x) % nums.length]);
  const dist = nums.map(() => -1);
  let i = 0, time = 0;
  while (dist[i] === -1) {
    dist[i] = time++;
    const target = graph[i][0];
    emit('Leave vertex ' + i, 'Add ' + nums[i] + ' and wrap around modulo ' + nums.length + '. Record the first visit before following the edge.',
      {kind:'graph',graph,current:i,added:[target],dist}, 'Next vertex',target);
    i = target;
  }
  emit('Revisit vertex ' + i,'The first ' + dist[i] + ' edges form the tail. The cycle contains the remaining ' + (time-dist[i]) + ' vertices.',
    {kind:'graph',graph,current:i,added:[],dist}, 'Cycle length',time-dist[i]);
}

function shortest({n,edges,start,end},emit) {
  const graph = Array.from({length:n},() => []);
  for (const [u,v] of edges) { graph[u].push(v); graph[v].push(u); }
  breadthFirst(graph,start,end,emit);
}

export const drawSteps = {
  'maximum-fixed-window-sum': fixedWindow,
  'reverse-linked-list': reverse, 'reverse-list-prefix': reverse,
  'climbing-stairs': stairs, 'maximum-subarray': kadane,
  'join-ropes': ropes,
  'target-signs': signs, 'subset-balance': signs,
  'xor-fold': xor, orbit, 'cycle-size': orbit, 'tail-size': orbit,
  'shortest-unweighted-path': shortest,
};
