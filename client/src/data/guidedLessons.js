export const arraysLesson = {
  id: 'arrays-hashing',
  path: '/learn/arrays-hashing',
  label: 'Hash map lesson',
  title: 'Hash maps and Two Sum',
  description: 'Trace the numbers and indices stored in a hash map, then use complement lookups to solve Two Sum.',
  problemSlug: 'two-sum',
  problemTitle: 'Two Sum',
};

export const stackLesson = {
  id: 'stack',
  path: '/learn/stack',
  label: 'Stack lesson',
  title: 'Stack and matching brackets',
  description: 'Follow the stack as brackets open and close, then apply the same rule in Valid Parentheses.',
  problemSlug: 'valid-parentheses',
  problemTitle: 'Valid Parentheses',
};

export const twoPointersLesson = {
  id: 'two-pointers',
  path: '/learn/two-pointers',
  label: 'Two Pointers lesson',
  title: 'Two pointers and Valid Palindrome',
  description: 'Watch two pointers compare a string from opposite ends, skip punctuation, and meet in the middle.',
  problemSlug: 'valid-palindrome',
  problemTitle: 'Valid Palindrome',
};

export const algorithmLessons = [
  { id: 'binary-search', problemSlug: 'binary-search', problemTitle: 'Binary Search', label: 'Binary search lesson', title: 'Binary Search and narrowing the range', description: 'Follow low, mid, and high as each comparison eliminates half of the remaining candidates.' },
  { id: 'sorting', problemSlug: 'sort-an-array', problemTitle: 'Sort an Array', label: 'Sorting lesson', title: 'Sorting an Array', description: 'Watch six sorting algorithms compare values, move items, and build a sorted array.' },
  { id: 'linked-list', problemSlug: 'merge-two-sorted-lists', problemTitle: 'Merge Two Sorted Lists', label: 'Linked list lesson', title: 'Merging two linked lists', description: 'Follow the two heads as the next smallest value joins the merged list.' },
  { id: 'queue', problemSlug: 'queue-commands', problemTitle: 'Queue Commands', label: 'Queue lesson', title: 'Queues and first-in, first-out', description: 'Trace enqueue, dequeue, and peek with the front and back visible.' },
  { id: 'graphs', problemSlug: 'number-of-islands', problemTitle: 'Number of Islands', label: 'Graph lesson', title: 'Grid graphs and Number of Islands', description: 'Watch breadth-first search mark connected land and count each island once.' },
  { id: 'trees', problemSlug: 'invert-binary-tree', problemTitle: 'Invert Binary Tree', label: 'Tree lesson', title: 'Inverting a binary tree', description: 'Visit nodes in breadth-first order and watch each pair of child links swap.' },
  { id: 'tries', problemSlug: 'trie-queries', problemTitle: 'Implement a Trie', label: 'Trie lesson', title: 'Tries and prefix lookup', description: 'Follow letter edges to insert words, test complete words, and check prefixes.' },
].map((lesson) => ({ ...lesson, path: `/learn/${lesson.id}` }));

export const supplementalLessons = [
  { id: 'linear-search', path: '/learn/binary-search/linear-search', problemSlug: 'linear-search', problemTitle: 'Linear Search', label: 'Linear search lesson', title: 'Linear Search and the first match', description: 'Scan one value at a time and return the first matching index.' },
  { id: 'stack-commands', path: '/learn/stack/stack-commands', problemSlug: 'stack-commands', problemTitle: 'Stack Commands', label: 'Stack commands lesson', title: 'Stack Commands', description: 'Follow push, peek, and pop at the top of the stack.' },
  { id: 'minimum-bracket-insertions', path: '/learn/stack/minimum-bracket-insertions', problemSlug: 'minimum-bracket-insertions', problemTitle: 'Minimum Bracket Insertions', label: 'Bracket insertions lesson', title: 'Minimum Bracket Insertions', description: 'Count the unmatched brackets that each need a partner.' },
];

export const guidedLessons = [arraysLesson, twoPointersLesson, stackLesson, ...algorithmLessons];

export function getProblemLesson(slug) {
  return guidedLessons.find(({ problemSlug }) => problemSlug === slug)
    || supplementalLessons.find(({ problemSlug }) => problemSlug === slug);
}
