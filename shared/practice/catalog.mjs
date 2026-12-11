import { arraysHashing, twoPointers } from './arraysAndPointers.mjs';
import { searching, sorting } from './searchAndSort.mjs';
import { linkedLists, stacks } from './listsAndStacks.mjs';
import { queues, graphs } from './queuesAndGraphs.mjs';
import { trees, tries } from './treesAndTries.mjs';
import { dynamicProgramming, slidingWindow } from './windowsAndDp.mjs';
import { pythonStarter } from './starters.mjs';

const practiceTracks = [
  { track: 'Arrays & Hashing', tags: ['Array', 'Hash Table'], exercises: arraysHashing },
  { track: 'Two Pointers', tags: ['Two Pointers'], exercises: twoPointers },
  { track: 'Searching', tags: ['Search', 'Binary Search'], exercises: searching },
  { track: 'Sorting', tags: ['Sorting'], exercises: sorting },
  { track: 'Stack', tags: ['Stack'], exercises: stacks },
  { track: 'Sliding Window', tags: ['Sliding Window'], exercises: slidingWindow },
  { track: 'Linked List', tags: ['Linked List'], exercises: linkedLists },
  { track: 'Queue', tags: ['Queue'], exercises: queues },
  { track: 'Trees', tags: ['Tree', 'Binary Tree'], exercises: trees },
  { track: 'Graphs', tags: ['Graph'], exercises: graphs },
  { track: 'Tries', tags: ['Trie', 'String'], exercises: tries },
  { track: 'Dynamic Programming', tags: ['Dynamic Programming'], exercises: dynamicProgramming },
];

export function practiceCasesFromArguments(parameters, testCases) {
  return testCases.map(([args, expected]) => ({
    input: Object.fromEntries(parameters.map((name, index) => [name, args[index]])),
    expected,
  }));
}

export const expandedPractice = practiceTracks.flatMap(({ track, tags, exercises }, trackIndex) =>
  exercises.map(({ examples, hint, constraints, ...exercise }, index) => {
    const { slug, parameters } = exercise;
    const functionName = slug.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    const publicCases = practiceCasesFromArguments(parameters, examples);
    return {
      ...exercise,
      track,
      tags,
      order: 100 + trackIndex * 10 + index,
      functionName,
      constraints: [constraints],
      languages: ['JavaScript', 'Python'],
      starterCode: {
        JavaScript: `function ${functionName}(${parameters.join(', ')}) {\n  // Write your solution here.\n}\n`,
        Python: pythonStarter(functionName, parameters),
      },
      examples: publicCases.map(({ input, expected }) => ({
        input: Object.entries(input).map(([name, value]) => `${name} = ${JSON.stringify(value)}`).join(', '),
        output: JSON.stringify(expected),
      })),
      publicCases,
      hints: [hint],
    };
  })
);
