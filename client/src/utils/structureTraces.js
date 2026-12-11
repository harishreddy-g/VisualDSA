export function mergeLists(list1, list2, onStep) {
  let first = 0;
  let second = 0;
  const merged = [];
  onStep?.({ line: 0, first, second, values: [], detail: 'Start with both heads at the first unmerged node.' });
  while (first < list1.length || second < list2.length) {
    const takeFirst = second === list2.length || (first < list1.length && list1[first] <= list2[second]);
    const value = takeFirst ? list1[first++] : list2[second++];
    merged.push(value);
    onStep?.({ line: takeFirst ? 2 : 3, first, second, values: [...merged], detail: `Append ${value} from list ${takeFirst ? '1' : '2'} and advance that head.` });
  }
  onStep?.({ line: 4, first, second, values: [...merged], detail: 'Both lists are exhausted. The merged list is complete.' });
  return merged;
}

export function reportCommands(commands, isStack, onStep) {
  const items = [];
  const reports = [];
  let front = 0;
  onStep?.({ index: -1, line: 0, values: [], reports: [], detail: `Start with an empty ${isStack ? 'stack' : 'queue'}.` });
  for (const [index, [operation, value]] of commands.entries()) {
    let detail;
    let line;
    if (operation === 'push' || operation === 'enqueue') {
      items.push(value);
      detail = `Add ${value} at the ${isStack ? 'top' : 'back'}.`;
      line = 1;
    } else {
      const empty = front === items.length;
      const item = empty ? null : items[isStack ? items.length - 1 : front];
      reports.push(item);
      if (!empty && operation === 'pop') items.pop();
      if (!empty && operation === 'dequeue') front += 1;
      detail = empty ? 'The structure is empty. Report null.' : `Report ${item}${operation === 'peek' ? ' and leave it in place' : ' and remove it'}.`;
      line = operation === 'peek' ? 2 : 3;
    }
    onStep?.({ index, line, values: items.slice(front), reports: [...reports], detail });
  }
  onStep?.({ index: commands.length, line: 4, values: items.slice(front), reports: [...reports], detail: 'Return the observations in command order.' });
  return reports;
}

export function countInsertions(value, onStep) {
  let open = 0;
  let added = 0;
  onStep?.({ index: -1, line: 0, open, added, detail: 'There are no unmatched brackets yet.' });
  for (let index = 0; index < value.length; index += 1) {
    let line;
    let detail;
    if (value[index] === '(') {
      open += 1;
      line = 1;
      detail = 'This opening bracket needs a closing partner.';
    } else if (open > 0) {
      open -= 1;
      line = 2;
      detail = 'Match the closing bracket to a pending opening.';
    } else {
      added += 1;
      line = 3;
      detail = 'Insert an opening bracket for this unmatched closing bracket.';
    }
    onStep?.({ index, line, open, added, detail });
  }
  onStep?.({ index: value.length, line: 4, open, added, detail: `Add ${open} closing brackets for the pending openings. The answer is ${added + open}.` });
  return added + open;
}

const directions = [[-1, 0], [0, -1], [1, 0], [0, 1]];

export function countIslands(grid, onStep) {
  const visited = grid.map((row) => row.map(() => false));
  let count = 0;
  onStep?.({ line: 0, count, visited: visited.map((row) => [...row]), detail: 'Scan each cell for land that has not been visited.' });
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      if (grid[row][col] !== '1' || visited[row][col]) continue;
      count += 1;
      const queue = [[row, col]];
      visited[row][col] = true;
      onStep?.({ line: 1, count, active: [row, col], queue: [...queue], visited: visited.map((cells) => [...cells]), detail: `Unvisited land at (${row}, ${col}) starts island ${count}.` });
      for (let front = 0; front < queue.length; front += 1) {
        const [r, c] = queue[front];
        for (const [rowDelta, colDelta] of directions) {
          const nextRow = r + rowDelta;
          const nextCol = c + colDelta;
          if (grid[nextRow]?.[nextCol] !== '1' || visited[nextRow][nextCol]) continue;
          visited[nextRow][nextCol] = true;
          queue.push([nextRow, nextCol]);
        }
        onStep?.({ line: 3, count, active: [r, c], queue: queue.slice(front + 1), visited: visited.map((cells) => [...cells]), detail: `Visit (${r}, ${c}) and enqueue its unvisited land neighbors.` });
      }
    }
  }
  onStep?.({ line: 4, count, queue: [], visited, detail: `All land was visited. Return ${count}.` });
  return count;
}

export function readLevelOrder(values) {
  if (!values.length) return { root: null, consumed: 0 };
  const root = { id: 0, value: values[0], left: null, right: null };
  const queue = [root];
  let next = 1;
  for (let index = 0; index < queue.length && next < values.length; index += 1) {
    for (const side of ['left', 'right']) {
      if (next >= values.length) break;
      const id = next++;
      if (values[id] === null) continue;
      const node = { id, value: values[id], left: null, right: null };
      queue[index][side] = node;
      queue.push(node);
    }
  }
  return { root, consumed: next };
}

function serializeLevelOrder(root) {
  const queue = [root];
  const values = [];
  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index];
    values.push(node?.value ?? null);
    if (node) queue.push(node.left, node.right);
  }
  while (values.at(-1) === null) values.pop();
  return values;
}

function childLinks(root) {
  if (!root) return [];
  const queue = [root];
  const rows = [];
  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index];
    rows.push({ id: node.id, value: node.value, left: node.left?.value ?? '—', right: node.right?.value ?? '—' });
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return rows;
}

export function invertLevelOrder(values, onStep) {
  const { root } = readLevelOrder(values);
  onStep?.({ line: 0, links: childLinks(root), values: [...values], detail: 'Read the tree in level order. Null entries mark missing children.' });
  const queue = root ? [root] : [];
  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index];
    [node.left, node.right] = [node.right, node.left];
    onStep?.({ line: 2, active: node.id, links: childLinks(root), values: serializeLevelOrder(root), detail: `Swap the left and right children of ${node.value}.` });
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  const result = serializeLevelOrder(root);
  onStep?.({ line: 4, links: childLinks(root), values: result, detail: 'Return the inverted tree in level order, omitting trailing nulls.' });
  return result;
}

function trieRows(root) {
  const rows = [];
  function visit(node, prefix) {
    rows.push({ prefix, word: node.word });
    for (const [letter, child] of node.children) visit(child, prefix + letter);
  }
  visit(root, '');
  return rows;
}

export function trieQueries(commands, onStep) {
  const makeNode = () => ({ children: new Map(), word: false });
  const root = makeNode();
  const answers = [];
  onStep?.({ index: -1, line: 0, rows: trieRows(root), active: '', answers: [], detail: 'Start at an empty root. Each edge will represent one letter.' });
  for (const [index, [operation, word]] of commands.entries()) {
    let node = root;
    let prefix = '';
    for (const letter of word) {
      const missing = !node.children.has(letter);
      if (operation === 'insert' && missing) node.children.set(letter, makeNode());
      node = node.children.get(letter);
      if (!node) {
        onStep?.({ index, line: 2, rows: trieRows(root), active: prefix, answers: [...answers], detail: `No edge labeled ${letter} leaves this prefix.` });
        break;
      }
      prefix += letter;
      onStep?.({ index, line: operation === 'insert' ? 1 : 2, rows: trieRows(root), active: prefix, answers: [...answers], detail: `${missing ? 'Create' : 'Follow'} the edge labeled ${letter} to “${prefix}”.` });
    }
    if (operation === 'insert') {
      node.word = true;
      onStep?.({ index, line: 3, rows: trieRows(root), active: prefix, answers: [...answers], detail: `Mark “${word}” as a complete word.` });
    } else {
      const result = Boolean(node && (operation === 'startsWith' || node.word));
      answers.push(result);
      onStep?.({ index, line: 4, rows: trieRows(root), active: prefix, answers: [...answers], detail: `${operation}(${word}) reports ${result}.` });
    }
  }
  onStep?.({ index: commands.length, line: 4, rows: trieRows(root), answers: [...answers], detail: 'Return the query reports in order.' });
  return answers;
}
