export const levels = [
  { name: 'Novice', minXP: 0 },
  { name: 'Apprentice', minXP: 200 },
  { name: 'Intermediate', minXP: 500 },
  { name: 'Advanced', minXP: 1000 },
  { name: 'Expert', minXP: 2000 },
  { name: 'Master', minXP: 5000 },
];

export function xpForDifficulty(difficulty) {
  return { Easy: 50, Medium: 100, Hard: 200 }[difficulty] || 50;
}

export function computeLevel(xp) {
  let level = levels[0].name;
  for (const item of levels) {
    if (xp >= item.minXP) level = item.name;
  }
  return level;
}
