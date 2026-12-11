function exercise({ parameters, ...problem }) {
  const args = parameters.join(', ');
  return {
    ...problem,
    languages: ['JavaScript', 'Python'],
    starterCode: {
      JavaScript: `function ${problem.functionName}(${args}) {\n  // Write your solution here.\n}\n`,
      Python: `def ${problem.functionName}(${args}):\n    # Write your solution here.\n    pass\n`,
    },
    examples: problem.publicCases.map(({ input, expected }) => ({
      input: Object.entries(input).map(([name, value]) => `${name} = ${JSON.stringify(value)}`).join(', '),
      output: JSON.stringify(expected),
    })),
  };
}

export const algorithmExercises = [
  exercise({
    order: 5, slug: 'binary-search', title: 'Binary Search', difficulty: 'Easy',
    track: 'Searching', pattern: 'Binary Search', tags: ['Array', 'Binary Search'],
    description: 'Given a strictly increasing integer array `nums` and an integer `target`, return the index of `target`, or `-1` if it is absent. Use binary search to keep the running time `O(log n)`.',
    constraints: ['1 ≤ nums.length ≤ 10,000', '−10⁹ ≤ nums[i], target ≤ 10⁹'],
    functionName: 'search', parameters: ['nums', 'target'],
    publicCases: [
      { input: { nums: [-1, 0, 3, 5, 9, 12], target: 9 }, expected: 4 },
      { input: { nums: [-1, 0, 3, 5, 9, 12], target: 2 }, expected: -1 },
    ],
    hints: ['Keep an inclusive range with low and high.', 'Round mid down. After an unequal comparison, exclude mid itself.'],
    approach: { title: 'Halve the search range', timeComplexity: 'O(log n)', spaceComplexity: 'O(1)', explanation: 'Start with both ends of the array. Compare the middle value to the target and discard the half that cannot contain it.' },
  }),
  exercise({
    order: 10, slug: 'merge-two-sorted-lists', title: 'Merge Two Sorted Lists', difficulty: 'Easy',
    track: 'Linked List', pattern: 'Merge with two heads', tags: ['Linked List', 'Two Pointers'],
    description: 'Given two sorted arrays `list1` and `list2`, return one sorted array containing all their elements. The arrays represent the values of linked lists in traversal order. Keep duplicate values.',
    constraints: ['Each list contains 0–50 integers between −100 and 100.', 'Both lists are sorted in nondecreasing order.'],
    functionName: 'mergeTwoLists', parameters: ['list1', 'list2'],
    publicCases: [
      { input: { list1: [1, 2, 4], list2: [1, 3, 4] }, expected: [1, 1, 2, 3, 4, 4] },
      { input: { list1: [], list2: [0] }, expected: [0] },
    ],
    hints: ['Compare the two current heads.', 'Advance only the list you took a value from, then attach the remainder of either list.'],
    approach: { title: 'Merge in order', timeComplexity: 'O(n + m)', spaceComplexity: 'O(n + m) output', explanation: 'Read each list once. Append the smaller current value and advance that head.' },
  }),
  exercise({
    order: 11, slug: 'number-of-islands', title: 'Number of Islands', difficulty: 'Medium',
    track: 'Graphs', pattern: 'Grid traversal', tags: ['Array', 'Graph', 'BFS', 'DFS'],
    description: 'Return the number of islands in `grid`. Each cell is the string `"1"` for land or `"0"` for water. Land belongs to the same island when it connects through horizontal or vertical neighbors.',
    constraints: ['1 ≤ rows, columns ≤ 300', 'All rows have the same length.'],
    functionName: 'numIslands', parameters: ['grid'],
    publicCases: [
      { input: { grid: [['1', '1', '0'], ['0', '1', '0'], ['0', '0', '1']] }, expected: 2 },
      { input: { grid: [['0', '0'], ['0', '0']] }, expected: 0 },
    ],
    hints: ['Count one island each time a scan encounters unvisited land.', 'Mark a neighbor as visited before adding it to your queue.'],
    approach: { title: 'Flood-fill connected land', timeComplexity: 'O(rows × columns)', spaceComplexity: 'O(rows × columns)', explanation: 'Scan the grid. Start a traversal from each unvisited land cell and mark every connected land cell.' },
  }),
  exercise({
    order: 12, slug: 'invert-binary-tree', title: 'Invert Binary Tree', difficulty: 'Easy',
    track: 'Trees', pattern: 'Tree traversal', tags: ['Tree', 'DFS', 'Binary Tree'],
    description: 'Swap the left and right children of every node. The input `root` and the result are level-order arrays. For each existing node in breadth-first order, the next two entries are its children. A `null` entry represents a missing child and has no children of its own. Omit trailing `null` entries in your answer. Use `[]` for an empty tree.',
    constraints: ['0–100 nodes, with integer values between −100 and 100.', 'The input is a valid level-order serialization.'],
    functionName: 'invertTree', parameters: ['root'],
    publicCases: [
      { input: { root: [4, 2, 7, 1, 3, 6, 9] }, expected: [4, 7, 2, 9, 6, 3, 1] },
      { input: { root: [1, 2, null, 3] }, expected: [1, null, 2, null, 3] },
    ],
    hints: ['When reading the array, give children only to real nodes.', 'Visit every node and swap its child links before serializing again.'],
    approach: { title: 'Swap child links', timeComplexity: 'O(n)', spaceComplexity: 'O(n)', explanation: 'Deserialize the tree, swap each node’s children during a traversal, and serialize the result in breadth-first order.' },
  }),
  exercise({
    order: 15, slug: 'sort-an-array', title: 'Sort an Array', difficulty: 'Medium',
    track: 'Sorting', pattern: 'Comparison sorting', tags: ['Array', 'Sorting', 'Divide and Conquer'],
    description: 'Return the integers in `nums` in nondecreasing order. Keep every occurrence of a duplicate. Try implementing a sort yourself to practice the comparisons and moves from the lesson.',
    constraints: ['0 ≤ nums.length ≤ 10,000', '−10⁹ ≤ nums[i] ≤ 10⁹'],
    functionName: 'sortArray', parameters: ['nums'],
    publicCases: [
      { input: { nums: [5, 1, 4, 2] }, expected: [1, 2, 4, 5] },
      { input: { nums: [3, -1, 3, 0] }, expected: [-1, 0, 3, 3] },
    ],
    hints: ['Try insertion sort first to see how a sorted prefix grows.', 'For larger inputs, split into halves and merge the sorted results.'],
    approach: { title: 'Merge sort', timeComplexity: 'O(n log n)', spaceComplexity: 'O(n)', explanation: 'Split the array into smaller pieces, sort each half, then merge from their sorted heads.' },
  }),
  exercise({
    order: 16, slug: 'linear-search', title: 'Linear Search', difficulty: 'Easy',
    track: 'Searching', pattern: 'Sequential scan', tags: ['Array', 'Search'],
    description: 'Find the first index in `nums` containing `target`. Return `-1` if the target is absent. The array may be unsorted and may contain duplicates.',
    constraints: ['0 ≤ nums.length ≤ 10,000', '−10⁹ ≤ nums[i], target ≤ 10⁹'],
    functionName: 'linearSearch', parameters: ['nums', 'target'],
    publicCases: [
      { input: { nums: [8, 2, 8, 5], target: 8 }, expected: 0 },
      { input: { nums: [5, 3, 1], target: 4 }, expected: -1 },
    ],
    hints: ['Read indices in increasing order.', 'Return immediately when you find the target.'],
    approach: { title: 'Scan left to right', timeComplexity: 'O(n)', spaceComplexity: 'O(1)', explanation: 'Compare each value with the target and stop on the first match.' },
  }),
  exercise({
    order: 17, slug: 'queue-commands', title: 'Queue Commands', difficulty: 'Easy',
    track: 'Queue', pattern: 'First in, first out', tags: ['Queue', 'Simulation'],
    description: 'Start with an empty queue. `["enqueue", value]` adds a value to the back. `["dequeue"]` removes and reports the front value. `["peek"]` reports the front without removing it. Return the reports in order, using `null` whenever a report finds the queue empty.',
    constraints: ['0–10,000 commands. Values are integers between −10⁹ and 10⁹.'],
    functionName: 'reportQueue', parameters: ['commands'],
    publicCases: [
      { input: { commands: [['enqueue', 7], ['enqueue', 0], ['peek'], ['dequeue'], ['dequeue']] }, expected: [7, 7, 0] },
      { input: { commands: [['dequeue'], ['peek']] }, expected: [null, null] },
    ],
    hints: ['The earliest still-enqueued value is at the front.', 'Use an array and a head index to avoid shifting everything on every dequeue.'],
    approach: { title: 'Track the front index', timeComplexity: 'O(n)', spaceComplexity: 'O(n)', explanation: 'Append enqueued values at the back and advance the head only when a dequeue succeeds.' },
  }),
  exercise({
    order: 18, slug: 'trie-queries', title: 'Implement a Trie', difficulty: 'Medium',
    track: 'Tries', pattern: 'Prefix tree', tags: ['Trie', 'String'],
    description: 'Process commands on an empty trie. `["insert", word]` inserts a word. `["search", word]` reports whether the whole word was inserted. `["startsWith", prefix]` reports whether any inserted word starts with that prefix. Return the booleans reported by queries in order.',
    constraints: ['0–1,000 commands. Every word or prefix has 1–40 lowercase letters a–z.'],
    functionName: 'trieQueries', parameters: ['commands'],
    publicCases: [
      { input: { commands: [['insert', 'apple'], ['search', 'app'], ['startsWith', 'app'], ['insert', 'app'], ['search', 'app']] }, expected: [false, true, true] },
      { input: { commands: [['search', 'cat'], ['insert', 'car'], ['startsWith', 'ca'], ['startsWith', 'cat']] }, expected: [false, true, false] },
    ],
    hints: ['Follow one child per letter. Create a child only when inserting.', 'Mark the last node of an inserted word. A prefix can exist without that marker.'],
    approach: { title: 'Follow letter edges', timeComplexity: 'O(total characters)', spaceComplexity: 'O(inserted characters)', explanation: 'Use a map of child nodes at each prefix and a flag to distinguish completed words from intermediate prefixes.' },
  }),
];
