import { evaluateApplied } from '../../../shared/practice/applied.mjs';
// Small independent examples for feedback. Each has an input tuple, a public
// expected result and the reason it matters. Never import private grading data here.
const examples = {
  'maximum-subarray': [[[-6,-3,-9]], -3, 'The best nonempty slice is still negative.'],
  'climbing-stairs': [[4], 5, 'Count paths that finish with one step and with two steps.'],
  'fibonacci-number': [[7], 13, 'Start with 0 and 1 at indices 0 and 1.'],
  'single-number': [[[0,-2,0]], -2, 'Zero is a valid paired value.'],
  'reverse-string': [[['z','x','q']], ['q','x','z'], 'Swap the ends and leave the center unchanged.'],
  'longest-common-prefix': [[['fog','fo','forge']], 'fo', 'The shortest word can be the entire prefix.'],
  'valid-anagram': [['pep','pee'], false, 'The letters match but their frequencies differ.'],
  'contains-duplicate': [[[-8,0,-8]], true, 'Repeated values need not be adjacent.'],
  'best-time-to-buy-and-sell-stock': [[[9,2,4,1]], 2, 'A sale must happen after a purchase.'],

  'first-unique-index': [['zxyxz'], 2, 'Recheck each letter against the full frequency table.'],
  'multiset-intersection': [[[4,4,4,-2],[4,-2,4]], [-2,4,4], 'Keep the smaller count of each common value.'],
  'unique-occurrence-counts': [[[8,1,8,1,4]], false, 'Two different entries both occur twice.'],
  'smallest-mode': [[[6,-4,-4,6]], -4, 'Break the frequency tie using the smaller value.'],
  'longest-consecutive-run': [[[6,4,4,5]], 3, 'The second 4 does not extend the run.'],
  'equal-sum-pair-count': [[[7,7,7],14], 3, 'Three equal values make three distinct index pairs.'],
  'shifted-word-groups': [[['za','bc','eg']], 2, 'The difference from z to a wraps around to one.'],
  'assemble-note': [['zz','xyz'], false, 'A source letter can be used only once.'],
  'target-sum-subarrays': [[[5,-5,0],0], 3, 'Count all three nonempty ranges with zero sum.'],
  'first-repeated-value': [[[3,0,0,3]], 0, 'The second zero appears before the second three.'],

  'sorted-pair-exists': [[[7],14], false, 'You cannot reuse a single index.'],
  'palindrome-after-one-removal': [['deeedx'], true, 'Try removing the right character at the mismatch.'],
  'move-zeroes-to-end': [[[0,-2,0,7]], [-2,7,0,0], 'Preserve the relative order of nonzero entries.'],
  'sorted-squares': [[[-6,-1,1,2]], [1,1,4,36], 'Compare absolute values from both ends.'],
  'sorted-array-union': [[[-4,-4],[2,2]], [-4,2], 'Remove duplicates even when one side runs out.'],
  'widest-water-container': [[[4,9,4]], 8, 'The widest pair beats either adjacent pair.'],
  'count-pairs-below-limit': [[[-3,0,3],3], 2, 'A sum equal to the limit is excluded.'],
  'reverse-vowel-positions': [['Oxai'], 'ixaO', 'An uppercase vowel moves too.'],
  'remove-target-stably': [[[5,5,6,5],5], [6], 'Check consecutive matches and the last element.'],
  'equal-after-backspaces': [['##z','xy##z'], true, 'Backspace on empty text does nothing.'],

  'lower-bound-index': [[[1,6,6,9],6], 1, 'Keep searching to the left of an equal value.'],
  'upper-bound-index': [[[1,6,6,9],6], 3, 'Skip every value equal to the target.'],
  'count-target-occurrences': [[[-4,-4,-4,2],-4], 3, 'Check a duplicate run starting at zero.'],
  'integer-square-root': [[999999999937], 999999, 'Use a wide integer for the input and avoid overflow when squaring.'],
  'first-active-signal': [[[false,false,false,true]], 3, 'The first true can be the last entry.'],
  'find-in-rotated-array': [[[7,9,1,4],1], 2, 'The target sits at the rotation boundary.'],
  'mountain-peak-index': [[[1,9,7,4,0]], 1, 'The peak can follow the first item.'],
  'kth-missing-positive': [[[4,5],3], 3, 'All three missing values precede the first entry.'],
  'minimum-parcel-capacity': [[[4,1,4],2], 5, 'Keep parcels in order and check a capacity exactly at the limit.'],
  'find-in-ordered-grid': [[[[2,6],[8,11]],8], true, 'Check the first item of the second row.'],

  'sort-binary-values': [[[1,0,0,1,0]], [0,0,0,1,1], 'Keep the original counts of both values.'],
  'sort-three-colors': [[[2,2,0,1,0]], [0,0,1,2,2], 'Recheck the value swapped in from the end.'],
  'sort-by-magnitude': [[[5,-5,0,-3]], [0,-3,-5,5], 'Negative values precede positive values of equal magnitude.'],
  'smallest-sorted-gap': [[[9,-4,9]], 0, 'Two distinct indices can have the same value.'],
  'merge-overlapping-intervals': [[[[6,8],[1,6],[2,3]]], [[1,8]], 'Touching intervals merge. A contained interval must not shrink the end.'],
  'count-sort-inversions': [[[4,4,2]], 2, 'Equal values are not inversions.'],
  'rank-scoreboard': [[[['zoe',7],['amy',7]]], [['amy',7],['zoe',7]], 'Use alphabetical order on a tie.'],
  'kth-largest-value': [[[8,8,1],2], 8, 'Duplicate values occupy separate ranks.'],
  'minimum-meeting-rooms': [[[[2,7],[7,8],[6,7]]], 2, 'Release all rooms ending when another meeting begins.'],
  'alternate-low-high': [[[5,-1,8,3,6]], [-1,8,3,6,5], 'Use the middle item once.'],

  'undo-edit-history': [[['UNDO','red','blue','UNDO']], ['red'], 'Ignore undo when the history is empty.'],
  'wait-for-warmer-day': [[[17,17,19,16]], [2,1,0,0], 'An equal temperature is not warmer.'],
  'circular-next-greater': [[[8,1,1]], [null,8,8], 'Both ones must look across the end.'],
  'simplify-directory-path': [['/../x//./y/..'], '/x', 'Stay at root when moving above it.'],
  'evaluate-postfix-expression': [[[9,2,'-',3,'*']], 21, 'The first value popped is the right operand.'],
  'cancel-adjacent-pairs': [['kabbac'], 'kc', 'Removing bb makes the two a characters adjacent.'],
  'expand-repeated-text': [['2[x2[y]]'], 'xyyxyy', 'Expand the inner expression first.'],
  'largest-histogram-rectangle': [[[3,3,3,1]], 9, 'Equal-height bars may form one wide rectangle.'],
  'validate-stack-pop-order': [[[4,8,6],[6,4,8]], false, 'After popping 6 the top is 8.'],
  'minimum-stack-queries': [[[['push',5],['push',5],['pop'],['min']]], [5,5], 'Removing one minimum leaves its duplicate.'],

  'maximum-fixed-window-sum': [[[-8,-2,-4],2], -6, 'Every valid window has a negative sum.'],
  'shortest-positive-target-window': [[[2,3,9],9], 1, 'Shrink repeatedly after adding 9.'],
  'longest-distinct-substring': [['xyyxz'], 3, 'A previous occurrence outside the window must not move the left edge backward.'],
  'longest-ones-with-flips': [[[1,0,1,1],0], 2, 'A zero budget still allows the final two ones.'],
  'find-anagram-windows': [['xyxy','yx'], [0,1,2], 'Adjacent matches may overlap.'],
  'distinct-values-in-windows': [[[5,5,2,2],2], [1,2,1], 'Remove a key only when its count becomes zero.'],
  'maximum-vowels-in-window': [['zzau',2], 2, 'Include the final window.'],
  'longest-window-with-limited-spread': [[[3,3,4,4,4],0], 3, 'Zero spread allows equal values.'],
  'shortest-covering-substring': [['xyxxz','xx'], 'xx', 'Match the required count of each letter.'],
  'count-windows-with-small-product': [[[2,3,1],6], 4, 'Products equal to six are excluded.'],

  'reverse-linked-list': [[[5,2,8]], [8,2,5], 'Reconnect the old head as the last node.'],
  'middle-list-suffix': [[[8,6,4,2]], [4,2], 'Use the second middle node for even lengths.'],
  'remove-node-from-end': [[[8,7,6],3], [7,6], 'Removing the first node changes the head.'],
  'palindromic-linked-list': [[[4,5,6,4]], false, 'Check the inner pair as well as the ends.'],
  'rotate-list-right': [[[3,7,5],7], [5,3,7], 'Seven moves on three nodes are equivalent to one.'],
  'swap-adjacent-list-nodes': [[[4,8,9]], [8,4,9], 'Keep the last unpaired node.'],
  'reverse-list-prefix': [[[7,2,8],0], [7,2,8], 'A zero-length prefix leaves the list unchanged.'],
  'find-list-cycle-entry': [[[2,-1,2],0], 2, 'A self-loop is a cycle.'],
  'intersect-linked-chains': [[[2,2,3,-1],0,1], 2, 'Stop at the first common node.'],
  'interleave-linked-lists': [[[5],[8,9,7]], [5,8,9,7], 'Append the entire unpaired tail.'],

  'rotate-queue-left': [[[8,6,7],5], [7,8,6], 'Reduce the number of rotations modulo the queue size.'],
  'ticket-line-finish-time': [[[3,2,5],1], 5, 'Stop immediately when the middle person finishes.'],
  'first-unique-in-stream': [['zzqqx'], 'z#q#x', 'Check the queue again when the first unique letter disappears.'],
  'recent-ping-counts': [[[2,7,8],5], [1,2,2], 'The lower endpoint is included.'],
  'bounded-queue-commands': [[1,[['push',8],['push',2],['pop'],['front']]], [true,false,8,null], 'A rejected push must not change the stored value.'],
  'arrange-deck-for-reveal': [[[8,2,5]], [2,8,5], 'Undo the rotation before putting the next smallest card at the front.'],
  'students-without-lunch': [[[0,1,1],[0,0,1]], 2, 'Stop when nobody can take the sandwich at the front.'],
  'circle-elimination-survivor': [[6,1], 5, 'With step one, remove people from left to right.'],
  'rolling-window-maximum': [[[9,9,3,2],2], [9,9,3], 'Track indices to expire equal maxima at the right time.'],
  'interleave-queue-halves': [[[9,8,7,6]], [9,7,8,6], 'Preserve the order within each half.'],

  'binary-tree-max-depth': [[[4,null,8,2]], 3, 'Count nodes on a path, including both ends.'],
  'binary-tree-level-sums': [[[4,-3,3,null,7]], [4,0,7], 'Keep levels whose sum is zero.'],
  'validate-binary-search-tree': [[[6,2,9,null,7]], false, 'The 7 is larger than its ancestor 6, yet lies in the left subtree.'],
  'binary-tree-diameter': [[[3,5,null,7,9,2,null,null,4]], 4, 'The longest path can stay entirely below the root.'],
  'path-with-target-sum': [[[5,3,null,2],8], false, 'A path ending at a non-leaf does not count.'],
  'most-nodes-on-one-level': [[[1,2,3,4,null,null,5]], 2, 'Count existing nodes and skip empty positions.'],
  'mirror-symmetric-tree': [[[6,4,4,2,null,2]], false, 'Equal values at the same depth can still occupy asymmetric positions.'],
  'binary-tree-right-view': [[[9,5,7,2]], [9,7,2], 'A deeper left branch can become visible on the right.'],
  'count-tree-leaves': [[[6,8,null,null,4]], 1, 'Only a node with no children is a leaf.'],
  'bst-kth-smallest': [[[6,3,9,1,4],3], 4, 'Visit the left subtree before counting the root.'],

  'count-connected-components': [[5,[[1,3],[0,1]]], 3, 'Both isolated vertices count as components.'],
  'shortest-unweighted-path': [[4,[[2,1],[1,0]],0,2], 2, 'Each edge can be traversed in either direction.'],
  'check-bipartite-graph': [[4,[[0,1],[3,3]]], false, 'Check every component, including a disconnected self-loop.'],
  'detect-directed-cycle': [[4,[[0,1],[2,1],[1,3]]], false, 'Two paths reaching the same vertex need not form a cycle.'],
  'nearest-maze-exit': [[['###','..#','#.#'],[1,0]], 2, 'Exclude the entrance itself from the possible exits.'],
  'grid-spread-time': [[[[2,1,1,1,2]]], 2, 'Spread from all initial sources in the same minute.'],
  'eventually-safe-vertices': [[[[1],[0,2],[],[2]]], [2,3], 'Any route to a cycle makes a vertex unsafe.'],
  'weighted-distance-table': [[4,[[0,1,8],[0,2,1],[2,1,0]],0], [0,1,1,-1], 'A zero-weight edge can improve the first route found.'],
  'count-paths-in-dag': [[[[1,2],[3],[3],[]],1,1], 1, 'There is one empty path from a vertex to itself.'],
  'find-town-judge': [[3,[[1,3],[2,3],[3,1]]], -1, 'The judge must also have no outgoing trust.'],

  'count-words-with-prefix': [[['be','bee','be'],'be'], 2, 'Count distinct words including the exact prefix.'],
  'shortest-unique-prefixes': [[['hi','hill','hut']], ['hi','hil','hu'], 'When a word is itself a prefix, return the whole word.'],
  'wildcard-word-lookup': [[['sky'],['s.y','s.','...']], [true,false,true], 'Each dot consumes exactly one character.'],
  'replace-words-with-roots': [[['bee','be'],['bees','bell']], ['be','be'], 'Stop at the shortest complete root.'],
  'count-distinct-prefixes': [[['sun','sum','sun']], 4, 'Shared prefixes and duplicate words contribute only once.'],
  'longest-buildable-dictionary-word': [[['i','in','it','ice']], 'in', 'Every prefix must exist, then alphabetical order breaks ties.'],
  'autocomplete-first-three': [[['zip','zoo','zen','zap','zoo'],'z'], ['zap','zen','zip'], 'Sort unique completions before taking three.'],
  'mutable-prefix-count': [[[['insert','cup'],['insert','cup'],['delete','cup'],['count','cu']]], [1], 'One copy remains after a single deletion.'],
  'longest-prefix-shared-by-two': [[['cup','cap','cup']], 3, 'Equal words at different positions count.'],
  'count-suffix-matches': [[['bee','tree','bee'],['ee','bee']], [3,2], 'Count repeated entries separately.'],

  'fewest-coins-for-amount': [[[3,4],6], 2, 'Choosing the largest coin first can leave an impossible remainder.'],
  'largest-nonadjacent-sum': [[[-4,-9,-1]], 0, 'Choosing no items is allowed.'],
  'count-paths-around-blocks': [[[[0,1,0],[0,0,0]]], 1, 'Do not carry a path past a block in the first row.'],
  'longest-increasing-subsequence': [[[1,5,2,2,4]], 3, 'Skip 5 and use only one copy of 2.'],
  'minimum-edit-distance': [['tape','tap'], 1, 'Deleting the last character takes one operation.'],
  'longest-common-subsequence': [['bake','bike'], 3, 'The matching letters need not be adjacent.'],
  'has-subset-with-sum': [[[3,8],6], false, 'The value 3 can be selected only once.'],
  'count-digit-decodings': [['1010'], 1, 'Each zero must be paired with the preceding one.'],
  'minimum-frog-jump-energy': [[[4,99,5]], 1, 'The two-stone jump skips the expensive middle stone.'],
  'maximum-rod-value': [[[3,4,7]], 9, 'Selling three pieces of length one beats selling the rod whole.'],
};

export function edgeCase(problem) {
  if (problem.applied) {
    const nums = [31];
    return { input: { nums }, expected: evaluateApplied(problem.slug, nums), reason: 'Check the smallest legal length and the largest legal value together.' };
  }
  const row = examples[problem.slug];
  if (!row) return null;
  const [args, expected, reason] = row;
  const names = problem.parameters || Object.keys(problem.testCases?.[0]?.input || problem.publicCases?.[0]?.input || {});
  const order = names.length ? names : ({
    'fibonacci-number': ['n'], 'single-number': ['nums'], 'reverse-string': ['s'], 'longest-common-prefix': ['strs'],
  })[problem.slug];
  if (order?.length !== args.length) return null;
  return { input: Object.fromEntries(order.map((key,i) => [key,args[i]])), expected, reason };
}
