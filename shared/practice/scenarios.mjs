import { pythonStarter } from './starters.mjs';

// Examples are authored separately from the walkthroughs and private checks.
const scenarios = [
  {
    slug: 'cache-span', title: 'Longest cache-friendly request burst', track: 'Sliding Window',
    difficulty: 'Medium', pattern: 'Frequency window',
    description: 'A cache holds limit distinct files. Given the file ID of each request in order, return the longest consecutive stretch that needs at most limit distinct files. Repeated IDs use one slot.',
    constraints: ['1 ≤ files.length ≤ 20,000', '0 ≤ files[i] ≤ 1,000,000', '1 ≤ limit ≤ 20,000'],
    hints: ['Count each file inside the current window.', 'Remove a file from the map only when its count reaches zero.'],
    samples: [
      [{ files: [7, 3, 7, 9, 9, 7], limit: 2 }, 4, 'Indices 2 through 5 request only files 7 and 9. Extending left adds file 3.'],
      [{ files: [4, 4, 4], limit: 1 }, 3, 'All three requests share a single slot.'],
      [{ files: [0, 2, 3, 0], limit: 1 }, 1, 'Every adjacent pair needs two slots.'],
    ],
  },
  {
    slug: 'repair-shifts', title: 'Repair shifts with cooldowns', track: 'Dynamic Programming',
    difficulty: 'Medium', pattern: 'Take or skip',
    description: 'Each day offers one repair job. Working on day i earns pay[i] and blocks the next rest[i] days, even if they extend beyond the schedule. Skipping a day earns nothing and lets you work tomorrow. Return the largest total pay.',
    constraints: ['1 ≤ pay.length = rest.length ≤ 10,000', '0 ≤ pay[i], rest[i] ≤ 10,000'],
    hints: ['Consider the best reward from each day until the end.', 'Compare skipping with working and jumping past the cooldown.'],
    samples: [
      [{ pay: [9, 5, 7, 4], rest: [2, 0, 0, 0] }, 16, 'Skip day 0 and work on days 1, 2 and 3. Starting with 9 would earn only 13.'],
      [{ pay: [4, 8, 3], rest: [0, 5, 0] }, 12, 'Work on days 0 and 1. The long cooldown begins after earning 8.'],
      [{ pay: [0], rest: [1] }, 0, 'Both choices earn zero.'],
    ],
  },
  {
    slug: 'station-express', title: 'Express station transfers', track: 'Graphs',
    difficulty: 'Medium', pattern: 'Breadth-first search',
    description: 'Stations are numbered from 0 to n − 1. One ride takes you to either adjacent station in bounds or to express[i] from station i. Express rides are one-way and may return to the same station. Find the fewest rides from 0 to n − 1.',
    constraints: ['1 ≤ n = express.length ≤ 20,000', '0 ≤ express[i] < n'],
    hints: ['Each ride costs exactly one step.', 'Mark stations when they enter the queue so cycles cannot add duplicate visits.'],
    samples: [
      [{ express: [4, 1, 0, 7, 4, 1, 2, 0] }, 3, 'Ride from 0 to 4, travel back to 3, then take the express to 7.'],
      [{ express: [0, 0, 0, 0] }, 3, 'Walk forward three times. All express rides go to the start.'],
      [{ express: [0] }, 0, 'You already occupy the destination.'],
    ],
  },
  {
    slug: 'upload-credits', title: 'Upload fee credits', track: 'Heaps',
    difficulty: 'Medium', pattern: 'Bounded min-heap',
    description: 'Read a stream of upload fees once. You may waive up to credits individual fees, including equal fees on different uploads. Return the minimum amount still due. Aim to store only the waived fees.',
    constraints: ['1 ≤ fees.length ≤ 20,000', '0 ≤ fees[i] ≤ 10,000', '0 ≤ credits ≤ fees.length'],
    hints: ['A larger waiver can replace a smaller one.', 'Keep the smallest selected fee at the root so replacement stays cheap.'],
    samples: [
      [{ fees: [5, 1, 8, 8, 3], credits: 2 }, 9, 'Waive both 8s. The remaining uploads cost 5 + 1 + 3.'],
      [{ fees: [3, 0, 2], credits: 0 }, 5, 'No fee can be waived.'],
      [{ fees: [7], credits: 1 }, 0, 'The credit covers the entire bill.'],
    ],
  },
  {
    slug: 'village-signal', title: 'Village signal coverage', track: 'Greedy',
    difficulty: 'Medium', pattern: 'Farthest feasible placement',
    description: 'Villages lie along a straight road in sorted order. Install towers only at village positions. A tower covers every village within radius units on either side, including both endpoints. Return the fewest towers needed.',
    constraints: ['1 ≤ sites.length ≤ 20,000', '0 ≤ sites[i], radius ≤ 1,000,000,000', 'sites is nondecreasing'],
    hints: ['Start with the leftmost uncovered village.', 'Choose the rightmost village that can cover it, then skip every village in range.'],
    samples: [
      [{ sites: [1, 3, 4, 5, 9], radius: 2 }, 2, 'A tower at 3 covers 1 through 5. Place the second at 9.'],
      [{ sites: [1, 5], radius: 2 }, 2, 'There is no village at 3, so placing a tower there is forbidden.'],
      [{ sites: [0, 0, 7], radius: 0 }, 2, 'Equal coordinates share one tower.'],
    ],
  },
  {
    slug: 'drone-loop', title: 'Longest closed drone route', track: 'Arrays & Hashing',
    difficulty: 'Medium', pattern: 'Prefix coordinates',
    description: 'Each character of moves sends a drone one unit north (N), south (S), east (E) or west (W). Return the length of the longest contiguous part that ends exactly where it began. Return 0 if there is no such part.',
    constraints: ['1 ≤ moves.length ≤ 20,000', 'moves contains only N, E, S and W'],
    hints: ['Two visits to the same point enclose a closed route.', 'Remember the earliest visit to each point, including the starting point at time zero.'],
    samples: [
      [{ moves: 'NNESWW' }, 4, 'The middle NESW returns to its starting point after four moves.'],
      [{ moves: 'NSSN' }, 4, 'The whole route returns to the origin.'],
      [{ moves: 'EEE' }, 0, 'No coordinate is repeated.'],
    ],
  },
];

export const scenarioProblems = scenarios.map(({ samples, ...problem }, i) => {
  const functionName = problem.slug.replace(/-(.)/g, (_, c) => c.toUpperCase());
  const parameters = Object.keys(samples[0][0]);
  return {
    ...problem, functionName, parameters, scenario: true, order: 160 + i,
    tags: [problem.track, 'Real-world practice'],
    publicCases: samples.map(([input, expected]) => ({ input, expected })),
    examples: samples.map(([input, expected, explanation]) => ({
      input: parameters.map(name => name + ' = ' + JSON.stringify(input[name])).join(', '),
      output: String(expected), explanation,
    })),
    starterCode: {
      JavaScript: 'function ' + functionName + '(' + parameters.join(', ') + ') {\n  // Write your solution here.\n}\n',
      Python: pythonStarter(functionName, parameters),
    },
  };
});
