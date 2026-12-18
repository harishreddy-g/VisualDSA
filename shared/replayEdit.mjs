// Only a single bounded integer can cross the replay boundary, never an expression.
export function validReplayEdit(edit) {
  return !!edit && Number.isInteger(edit.step) && edit.step >= 0 && edit.step < 160 &&
    typeof edit.name === 'string' && /^[a-zA-Z_$][\w$]{0,79}$/.test(edit.name) &&
    Number.isInteger(edit.value) && Math.abs(edit.value) <= 1_000_000;
}

export function confirmReplayEdit(original, branch, edit) {
  if (!validReplayEdit(edit)) return false;
  const before = original?.[edit.step];
  const after = branch?.[edit.step];
  return Boolean(before && after && before.line === after.line && before.editable?.includes(edit.name) &&
    before.values[edit.name] !== String(edit.value) && after.values[edit.name] === String(edit.value) &&
    original.slice(0, edit.step).every((frame, i) => frame.line === branch[i].line &&
      JSON.stringify(frame.values) === JSON.stringify(branch[i].values)));
}
