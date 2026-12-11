import UserStats from '../models/UserStats.js';
import { getAcceptedSubmissions } from '../utils/acceptedSubmissions.js';

const dayMs = 86400000;

export const getMyStats = async (req, res, next) => {
  try {
    const submissions = await getAcceptedSubmissions(req.user.id);
    const solved = new Map();
    const days = new Set();
    for (const { problemId, createdAt } of submissions) {
      if (problemId?.slug) solved.set(problemId.slug, problemId.difficulty);
      days.add(Math.floor(createdAt.getTime() / dayMs));
    }
    const difficulties = [...solved.values()];
    const xp = difficulties.reduce((total, difficulty) => total + UserStats.xpForDifficulty(difficulty), 0);
    const level = UserStats.computeLevel(xp);
    const today = Math.floor(Date.now() / dayMs);
    let day = days.has(today) ? today : today - 1;
    let streak = 0;
    while (days.has(day)) {
      streak += 1;
      day -= 1;
    }

    let longestStreak = 0;
    let run = 0;
    let previous;
    for (const activeDay of [...days].sort((a, b) => a - b)) {
      run = activeDay === previous + 1 ? run + 1 : 1;
      longestStreak = Math.max(longestStreak, run);
      previous = activeDay;
    }
    const easyCount = difficulties.filter((item) => item === 'Easy').length;
    const mediumCount = difficulties.filter((item) => item === 'Medium').length;
    const hardCount = difficulties.filter((item) => item === 'Hard').length;
    const solvedCount = solved.size;
    const badges = Object.entries({
      first_solve: solvedCount >= 1, streak_3: longestStreak >= 3, streak_7: longestStreak >= 7,
      easy_5: easyCount >= 5, medium_5: mediumCount >= 5, hard_1: hardCount >= 1,
      problems_10: solvedCount >= 10, problems_25: solvedCount >= 25,
    }).filter(([, earned]) => earned).map(([badge]) => badge);

    res.json({
      userId: req.user.id, xp, level, streak, longestStreak, solvedCount, easyCount, mediumCount, hardCount, badges,
      lastSolvedDate: submissions[0]?.createdAt.toISOString().slice(0, 10) || '',
      allBadges: UserStats.BADGES,
      levels: UserStats.LEVELS,
      nextLevel: UserStats.LEVELS.find((item) => item.minXP > xp) || null,
    });
  } catch (error) {
    next(error);
  }
};
