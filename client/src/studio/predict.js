// Derive questions from the same frames the learner is about to see, including custom inputs.
function choice(prompt, answer, alternatives, reason, index) {
  const choices = [...new Set([answer, ...alternatives].map(String))];
  const offset = (index * 5 + String(answer).length) % choices.length;
  return { prompt, answer: String(answer), choices: choices.slice(offset).concat(choices.slice(0, offset)), reason };
}

export function prediction(slug, frames, index) {
  const frame = frames[index];
  const next = frames[index + 1];
  if (!next) return null;
  const ask = (prompt, answer, alternatives, reason) => choice(prompt, answer, alternatives, reason || next.detail || next.title, index);
  const count = (prompt, n) => ask(prompt, n, [Math.max(0, n - 1), n + 1, n === 0 ? 2 : 0]);
  if (next.question) {
    const { label, value } = next.question;
    return ask('After “'+next.title+'”, what is the new value of “'+label+'”?', value, [value+1, value-1, 0]);
  }
  switch (slug) {
    case 'two-sum':
      if (next.phase === 'lookup') return ask('Which complement will we look up for ' + next.value + '?', next.complement,
        [next.complement + 1, next.complement - 1], 'Subtract the current value from the target. Only earlier indices are in the map.');
      return ask('What happens next?', { found: 'Return the pair', store: 'Store this index', missing: 'No pair remains' }[next.phase],
        ['Store this index', 'Return the pair', 'No pair remains'], 'Return only on a match with an earlier index. Otherwise store the current index and keep looking.');
    case 'valid-parentheses':
      return ask('What happens to the stack next?', next.action.split(' ')[0], ['Push', 'Pop', 'Valid', 'Invalid']);
    case 'valid-palindrome': {
      const labels = { 'skip-left': 'Skip left', 'skip-right': 'Skip right', match: 'Characters match', mismatch: 'Mismatch', 'move-inward': 'Move both pointers', finished: 'Finish' };
      return ask('Predict the next action', labels[next.phase], Object.values(labels), 'Skip punctuation, compare letters without case, then move both pointers after a match.');
    }
    case 'binary-search':
      if (next.line === 2) {
        const mid = next.stats[2][1];
        return ask('Which index will be probed next?', mid, [mid + 1, mid - 1], next.detail);
      }
      return ask('Which decision comes next?', ({ 3: 'Return mid', 4: 'Raise low', 5: 'Lower high', 6: 'Return −1' })[next.line],
        ['Raise low', 'Lower high', 'Return mid', 'Return −1']);
    case 'linear-search':
      return ask('Will the next step find the target?', next.line === 1 ? 'Yes' : 'No', ['Yes', 'No']);
    case 'sort-an-array': {
      const before = frame.lists[0].values;
      const after = next.lists[0].values;
      const changed = before.findIndex((value, i) => value !== after[i]);
      if (changed < 0) return ask('Will the next frame change any array values?', 'No', ['Yes', 'No']);
      const old = after[changed];
      return ask('What will be at index ' + changed + ' after the next operation?', old, [before[changed], old + 1, old - 1]);
    }
    case 'merge-two-sorted-lists':
      return ask('Which head will advance? Take the first list on ties.', next.line === 2 ? 'List 1' : next.line === 3 ? 'List 2' : 'Neither', ['List 1', 'List 2', 'Neither']);
    case 'queue-commands':
    case 'stack-commands':
      return count('How many items will remain after the next step?', next.lists[1].values.length);
    case 'minimum-bracket-insertions':
      return count('How many openings will still need partners?', next.stats[0][1]);
    case 'number-of-islands':
      return count('How many islands will have been discovered after the next step?', next.stats[0][1]);
    case 'trie-queries':
      return count('How many reports will there be after the next step?', next.lists[1].values.length);
    case 'invert-binary-tree': {
      const values = next.lists[0].values;
      const changed = values.findIndex((v, i) => v !== frame.lists[0].values[i]);
      if (changed < 0) return ask('Does the next step change the level order?', 'No', ['Yes', 'No']);
      return ask('What will occupy level-order slot ' + changed + '?', String(values[changed]), [String(frame.lists[0].values[changed]), 'null', 'Empty tree']);
    }
    default: {
      const list = next.lists.at(-1);
      const answer = JSON.stringify(list.values);
      const options = frames.flatMap(f => f.lists.filter(l => l.label===list.label).map(l => JSON.stringify(l.values)));
      const display = raw => {
        const parts=JSON.parse(raw);
        return list.indexed ? '['+parts.join(', ')+']' : parts[0];
      };
      const other = [...new Set(options)].filter(v=>v!==answer).map(display).filter(v=>v!==display(answer)).slice(0,2);
      if (!other.length) {
        const value=display(answer);
        if (list.indexed) other.push(value==='[]'?'[0]':'[]');
        else if (['false','true'].includes(value)) other.push(String(value==='false'));
        else if (Number.isFinite(+value)) other.push(String(+value+1),String(+value-1));
        else other.push(value==='""'?'"a"':'""');
      }
      return ask('After “'+next.title+'”, what is '+list.label+'?',display(answer),other);
    }
  }
}
