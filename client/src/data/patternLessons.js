// A track entry point and a short explanation of the key decision in each diagram.
export const trackExamples = {
  'Sliding Window': 'cache-span',
  'Dynamic Programming': 'repair-shifts',
  'Bit Manipulation': 'xor-fold',
  Heaps: 'join-ropes',
  Greedy: 'village-signal',
  'Recursion & Backtracking': 'target-signs',
  'Advanced Graphs': 'cycle-size',
};

const reverse = ['Save the next link', 'The processed nodes form a reversed chain. Save the rest before redirecting a link, or you lose access to every later node.', 'O(n) time · O(1) extra space when relinking nodes'];
const orbit = ['Separate the tail from the cycle', 'Every vertex has one exit. Once you revisit a vertex, the route repeats forever. Subtract its first visit time from the current time to get the period.', 'O(n) time · O(n) visit history'];
const branch = ['Combine equivalent branches', 'Both signs are valid even for zero. Store how many choices give each total, then pass those counts to the next level. Discarding duplicates loses valid assignments.', 'O(n × S) time · O(S) space for S possible totals'];
const bfs = ['Visit in distance order', 'A queue processes closer vertices first. Mark each vertex as soon as you enqueue it. The first distance assigned is the shortest in a graph with equal edge costs.', 'O(vertices + edges) time · O(vertices) extra space'];

export const patternLessons = {
  'repair-shifts': ['Work backward from the final day', 'Every schedule either uses today or skips it. The remaining profit is already known because both choices lead to later days. A job that ends beyond the schedule still pays.', 'O(n) time · O(n) space'],
  'cache-span': ['Shrink only when necessary', 'After shrinking, the left edge is the earliest valid start for this end position. Moving either edge backward would repeat work. Count duplicate files separately before removing a key.', 'O(n) expected time · O(limit) space'],
  'station-express': bfs,
  'shortest-unweighted-path': bfs,
  'upload-credits': ['Keep the largest waivers', 'If a paid fee exceeds a waived one, swapping them reduces the bill. A min-heap exposes the smallest waiver immediately. Ties still need separate entries.', 'O(n log(k + 2)) time · O(k + 1) space for k credits'],
  'drone-loop': ['Remember the first visit', 'Equal coordinates mean the intervening displacement is zero. Keeping the earliest timestamp maximizes the length. Include the origin before the first move.', 'O(n) expected time · O(n) space'],
  'village-signal': ['Cover the leftmost gap', 'A tower covering the first uncovered village can move to the rightmost eligible village without losing any needed coverage on its left. Then skip covered sites.', 'O(n) time · O(1) extra space'],
  'join-ropes': ['Merge short lengths first', 'An early merge is charged again at each later merge containing it. The two shortest ropes can safely take the deepest sibling positions in an optimal merge tree.', 'O(n log n) time · O(n) space'],
  'target-signs': branch, 'subset-balance': branch,
  'reverse-linked-list': reverse, 'reverse-list-prefix': reverse,
  'maximum-fixed-window-sum': ['Reuse the overlapping range', 'Adjacent windows differ by just two positions. Remove the outgoing number and add the incoming one. Compare only complete windows, even if all numbers are negative.', 'O(n) time · O(1) extra space'],
  'climbing-stairs': ['Count by the last hop', 'The final hop came from one of two different stairs. Adding their counts covers each route once. There is one way to stand at stair zero before moving.', 'O(n) time · O(1) space with two rolling counts'],
  'maximum-subarray': ['Keep the best sum ending here', 'A negative prefix can only reduce the next sum. The best answer anywhere may be earlier than the final cell. Start with a real value so all-negative inputs work.', 'O(n) time · O(1) space with a running maximum'],
  'xor-fold': ['Track the parity of each bit', 'Every one flips a bit. An even number of flips restores it. This is why repeated values cancel regardless of their order.', 'O(n) time · O(1) space'],
  orbit, 'cycle-size': orbit, 'tail-size': orbit,
};
