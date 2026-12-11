// Additional cases are used for submissions and stay off the client.
export const expandedGradingCases = {
  "first-unique-index": [
    [["aabccd"],2],
  ],
  "multiset-intersection": [
    [[[0,0,-3,4],[-3,-3,0,5]],[-3,0]],
  ],
  "unique-occurrence-counts": [
    [[[]],true],
  ],
  "smallest-mode": [
    [[[-2,0,0,-2]],-2],
  ],
  "longest-consecutive-run": [
    [[[-2,0,-1,1,9]],4],
  ],
  "equal-sum-pair-count": [
    [[[-2,0,2,2],0],2],
  ],
  "shifted-word-groups": [
    [[["za","ab","ac","ca","bb","bb"]],4],
  ],
  "assemble-note": [
    [["",""],true],
  ],
  "target-sum-subarrays": [
    [[[3,-2,1,-2,2],2],3],
  ],
  "first-repeated-value": [
    [[[0,-1,0]],0],
  ],
  "sorted-pair-exists": [
    [[[1,1,2],2],true],
  ],
  "palindrome-after-one-removal": [
    [["deeee"],true],
  ],
  "move-zeroes-to-end": [
    [[[2,0,1,0,2]],[2,1,2,0,0]],
  ],
  "sorted-squares": [
    [[[-5,-3,-3]],[9,9,25]],
  ],
  "sorted-array-union": [
    [[[-3,0,3],[0,3,3]],[-3,0,3]],
  ],
  "widest-water-container": [
    [[[0,9,0]],0],
  ],
  "count-pairs-below-limit": [
    [[[-3,-1,0,5],2],3],
  ],
  "reverse-vowel-positions": [
    [["rhythm"],"rhythm"],
  ],
  "remove-target-stably": [
    [[[0,2,0,-1],0],[2,-1]],
  ],
  "equal-after-backspaces": [
    [["##a#","#"],true],
  ],
  "lower-bound-index": [
    [[[],4],0],
  ],
  "upper-bound-index": [
    [[[-2,0,2],-4],0],
  ],
  "count-target-occurrences": [
    [[[0,0,0],0],3],
  ],
  "integer-square-root": [
    [[0],0],
    [[999999999999],999999],
  ],
  "first-active-signal": [
    [[[true,true]],0],
  ],
  "find-in-rotated-array": [
    [[[9,1,2,3,4,5],9],0],
  ],
  "mountain-peak-index": [
    [[[-4,1,0,-7]],1],
  ],
  "kth-missing-positive": [
    [[[1,2,3],2],5],
  ],
  "minimum-parcel-capacity": [
    [[[2,3,4],1],9],
  ],
  "find-in-ordered-grid": [
    [[[],3],false],
  ],
  "sort-binary-values": [
    [[[]],[]],
  ],
  "sort-three-colors": [
    [[[1,1,0,2]],[0,1,1,2]],
  ],
  "sort-by-magnitude": [
    [[[1,-1,1,-1]],[-1,-1,1,1]],
  ],
  "smallest-sorted-gap": [
    [[[-4,9,-9]],5],
  ],
  "merge-overlapping-intervals": [
    [[[[1,8],[2,3],[8,8]]],[[1,8]]],
  ],
  "count-sort-inversions": [
    [[[4,3,2,1]],6],
  ],
  "rank-scoreboard": [
    [[[["zed",-1],["amy",-3],["bob",-1]]],[["bob",-1],["zed",-1],["amy",-3]]],
  ],
  "kth-largest-value": [
    [[[-1,-8,0,0],3],-1],
  ],
  "minimum-meeting-rooms": [
    [[[]],0],
  ],
  "alternate-low-high": [
    [[[0,-2,0,4]],[-2,4,0,0]],
  ],
  "reverse-linked-list": [
    [[[0,1,1]],[1,1,0]],
  ],
  "middle-list-suffix": [
    [[[]],[]],
  ],
  "remove-node-from-end": [
    [[[1,2,3],3],[2,3]],
  ],
  "palindromic-linked-list": [
    [[[9,4,9]],true],
  ],
  "rotate-list-right": [
    [[[0,1,2],4],[2,0,1]],
  ],
  "swap-adjacent-list-nodes": [
    [[[0,0,1,2]],[0,0,2,1]],
  ],
  "reverse-list-prefix": [
    [[[7,9],2],[9,7]],
  ],
  "find-list-cycle-entry": [
    [[[0],0],0],
  ],
  "intersect-linked-chains": [
    [[[-1],0,0],0],
  ],
  "interleave-linked-lists": [
    [[[3],[5,6,7]],[3,5,6,7]],
  ],
  "undo-edit-history": [
    [[["a","b","UNDO","UNDO","UNDO","c"]],["c"]],
  ],
  "wait-for-warmer-day": [
    [[[5,4,3,8,8,9]],[3,2,1,2,1,0]],
  ],
  "circular-next-greater": [
    [[[-1,-3,-2]],[null,-2,-1]],
  ],
  "simplify-directory-path": [
    [["/logs/../.../today/"],"/.../today"],
  ],
  "evaluate-postfix-expression": [
    [[[-2,5,"-",2,"*"]],-14],
  ],
  "cancel-adjacent-pairs": [
    [["azxxzy"],"ay"],
  ],
  "expand-repeated-text": [
    [["10[z]"],"zzzzzzzzzz"],
  ],
  "largest-histogram-rectangle": [
    [[[4,4,4]],12],
  ],
  "validate-stack-pop-order": [
    [[[],[]],true],
  ],
  "minimum-stack-queries": [
    [[[["push",0],["push",0],["pop"],["min"],["pop"],["min"]]],[0,0,0,null]],
  ],
  "rotate-queue-left": [
    [[[1,2,3],7],[2,3,1]],
  ],
  "ticket-line-finish-time": [
    [[[1,2,3],1],4],
  ],
  "first-unique-in-stream": [
    [["zzzz"],"z###"],
  ],
  "recent-ping-counts": [
    [[[0,4,5,9],5],[1,2,3,3]],
  ],
  "bounded-queue-commands": [
    [[1,[["push",0],["pop"],["push",2],["front"]]],[true,0,true,2]],
  ],
  "arrange-deck-for-reveal": [
    [[[9,4,6,2]],[2,6,4,9]],
  ],
  "students-without-lunch": [
    [[[],[]],0],
  ],
  "circle-elimination-survivor": [
    [[1,100],0],
  ],
  "rolling-window-maximum": [
    [[[9,1],1],[9,1]],
  ],
  "interleave-queue-halves": [
    [[[5,-1,6,0]],[5,6,-1,0]],
  ],
  "count-connected-components": [
    [[0,[]],0],
  ],
  "shortest-unweighted-path": [
    [[1,[],0,0],0],
  ],
  "check-bipartite-graph": [
    [[2,[[1,1]]],false],
  ],
  "detect-directed-cycle": [
    [[1,[[0,0]]],true],
  ],
  "nearest-maze-exit": [
    [[["#.##","#...","####"],[0,1]],3],
  ],
  "grid-spread-time": [
    [[[[0,2,0]]],0],
  ],
  "eventually-safe-vertices": [
    [[[[1],[],[]]],[0,1,2]],
  ],
  "weighted-distance-table": [
    [[3,[[0,1,0],[1,2,5],[0,2,9]],0],[0,0,5]],
  ],
  "count-paths-in-dag": [
    [[[[]],0,0],1],
  ],
  "find-town-judge": [
    [[1,[]],1],
  ],
  "binary-tree-max-depth": [
    [[[1,null,2,null,3,null,4]],4],
  ],
  "binary-tree-level-sums": [
    [[[-2,3,-3]],[-2,0]],
  ],
  "validate-binary-search-tree": [
    [[[2,2]],false],
  ],
  "binary-tree-diameter": [
    [[[0,1,null,2,3,4,null,null,5]],4],
  ],
  "path-with-target-sum": [
    [[[],0],false],
  ],
  "most-nodes-on-one-level": [
    [[[1,null,2,3,4]],2],
  ],
  "mirror-symmetric-tree": [
    [[[]],true],
  ],
  "binary-tree-right-view": [
    [[[7,3,9,1]],[7,9,1]],
  ],
  "count-tree-leaves": [
    [[[9,null,3]],1],
  ],
  "bst-kth-smallest": [
    [[[5,3,8,null,4,7],4],7],
  ],
  "count-words-with-prefix": [
    [[["it","item","in"],""],3],
  ],
  "shortest-unique-prefixes": [
    [[["z","cat","cab"]],["z","cat","cab"]],
  ],
  "wildcard-word-lookup": [
    [[[],["a","."]],[false,false]],
  ],
  "replace-words-with-roots": [
    [[[],["plain"]],["plain"]],
  ],
  "count-distinct-prefixes": [
    [[["car","cat","c"]],4],
  ],
  "longest-buildable-dictionary-word": [
    [[["ab","abc"]],""],
  ],
  "autocomplete-first-three": [
    [[["d","c","b","a"],""],["a","b","c"]],
  ],
  "mutable-prefix-count": [
    [[[["insert","dog"],["insert","dog"],["delete","dog"],["count","d"],["count","dogs"]]],[1,0]],
  ],
  "longest-prefix-shared-by-two": [
    [[["bee","bee"]],3],
  ],
  "count-suffix-matches": [
    [[[],["z"]],[0]],
  ],
  "maximum-fixed-window-sum": [
    [[[4],1],4],
  ],
  "shortest-positive-target-window": [
    [[[2,5,1],5],1],
  ],
  "longest-distinct-substring": [
    [["abba"],2],
  ],
  "longest-ones-with-flips": [
    [[[0,1,0,1],2],4],
  ],
  "find-anagram-windows": [
    [["a","ab"],[]],
  ],
  "distinct-values-in-windows": [
    [[[5,5,6],3],[2]],
  ],
  "maximum-vowels-in-window": [
    [["leetcode",4],2],
  ],
  "longest-window-with-limited-spread": [
    [[[4,4,4,1],0],3],
  ],
  "shortest-covering-substring": [
    [["abxxba","ab"],"ab"],
  ],
  "count-windows-with-small-product": [
    [[[1,1,1],2],6],
  ],
  "fewest-coins-for-amount": [
    [[[2,7],0],0],
  ],
  "largest-nonadjacent-sum": [
    [[[4,10,4]],10],
  ],
  "count-paths-around-blocks": [
    [[[[0],[0],[0]]],1],
  ],
  "longest-increasing-subsequence": [
    [[[]],0],
  ],
  "minimum-edit-distance": [
    [["kitten","sitting"],3],
  ],
  "longest-common-subsequence": [
    [["aab","aba"],2],
  ],
  "has-subset-with-sum": [
    [[[],0],true],
  ],
  "count-digit-decodings": [
    [["2101"],1],
  ],
  "minimum-frog-jump-energy": [
    [[[3,1,2,4]],3],
  ],
  "maximum-rod-value": [
    [[[]],0],
  ],
};
