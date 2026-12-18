import express from 'express';
import mongoose from 'mongoose';
import { randomBytes, createHash } from 'node:crypto';
import { protect, requireAdmin } from '../middleware/auth.js';
import { perMinute } from '../middleware/practiceLimits.js';
import Problem from '../models/Problem.js';
import Submission from '../models/Submission.js';
import { problems } from '../utils/seed.js';

const router = express.Router();
const day = 86400000;
const catalog = new Map(problems.map((p) => [p.slug, p]));
const expiresAt = { type: Date, expires: 0 };
const Room = mongoose.model(
  'PairRoom',
  new mongoose.Schema({
    key: { type: String, unique: true },
    owner: String,
    slug: String,
    language: String,
    code: String,
    version: { type: Number, default: 0 },
    expiresAt,
  }),
);
const enrollment = new mongoose.Schema({
  week: String,
  learner: mongoose.Schema.Types.ObjectId,
  alias: String,
  joined: Date,
  expiresAt,
});
enrollment.index({ week: 1, learner: 1 }, { unique: true });
const Entry = mongoose.model('ContestEntry', enrollment);
const Study = mongoose.model(
  'UsabilityResponse',
  new mongoose.Schema({
    learner: { type: String, unique: true },
    tasks: [String],
    seconds: Number,
    rating: Number,
    friction: String,
    expiresAt,
  }),
);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const missing = (res) => res.status(404).json({ message: 'This room was closed or expired. Check the invite.' });
const invalid = (res) => res.status(400).json({ message: 'Please check the selected options.' });
const digest = (s) => createHash('sha256').update(s).digest('hex');
router.use(
  protect,
  perMinute(120, 6000, (req) => req.user.id),
);

router.get(
  '/readiness',
  wrap(async (req, res) => {
    const results = await Submission.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.user.id),
          createdAt: { $gte: new Date(Date.now() - 30 * day) },
        },
      },
      {
        $group: {
          _id: '$problemId',
          attempts: { $sum: 1 },
          accepted: { $sum: { $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0] } },
          languages: { $addToSet: '$language' },
        },
      },
      { $lookup: { from: Problem.collection.name, localField: '_id', foreignField: '_id', as: 'problem' } },
      { $project: { _id: 0, slug: { $first: '$problem.slug' }, attempts: 1, accepted: 1, languages: 1 } },
    ]);
    res.json(results.filter((x) => x.slug));
  }),
);

router.post(
  '/rooms',
  perMinute(8, 200),
  wrap(async (req, res) => {
    const { slug, language } = req.body || {};
    const problem = catalog.get(slug);
    if (!problem?.languages.includes(language)) return invalid(res);
    const invite = randomBytes(18).toString('hex');
    await Room.create({
      key: digest(invite),
      owner: req.user.id,
      slug,
      language,
      code: problem.starterCode[language],
      expiresAt: new Date(Date.now() + 2 * 3600000),
    });
    res.status(201).json({ invite });
  }),
);
// Send capabilities in request bodies so invite codes stay out of access logs.
router.post(
  '/room',
  wrap(async (req, res) => {
    const { invite, action, version, code } = req.body || {};
    if (typeof invite !== 'string' || !/^[0-9a-f]{36}$/.test(invite)) return invalid(res);
    const filter = { key: digest(invite), expiresAt: { $gt: new Date() } };
    if (action === 'close') {
      const deleted = await Room.deleteOne({ ...filter, owner: req.user.id });
      return deleted.deletedCount ? res.json({ closed: true }) : missing(res);
    }
    let room;
    if (action === 'save') {
      if (!Number.isSafeInteger(version) || typeof code !== 'string' || code.length > 25000) return invalid(res);
      room = await Room.findOneAndUpdate(
        { ...filter, version },
        { $set: { code }, $inc: { version: 1 } },
        { new: true },
      );
      if (!room)
        return res
          .status(409)
          .json({ message: 'The room changed. Compare the shared version before saving again.' });
    } else room = await Room.findOne(filter);
    if (!room) return missing(res);
    if (action === 'read' && version === room.version) return res.json({ unchanged: true });
    res.json({
      slug: room.slug,
      language: room.language,
      code: room.code,
      version: room.version,
      owner: room.owner === req.user.id,
      expiresAt: room.expiresAt,
    });
  }),
);

export function contestWindow(now = Date.now()) {
  const week = Math.floor((now - 4 * day) / (7 * day));
  const start = (week * 7 + 4) * day;
  const slugs = ['Easy', 'Medium', 'Hard'].map((level, i) => {
    const options = problems.filter((p) => p.difficulty === level);
    return options[(week + i * 17) % options.length].slug;
  });
  return { week: String(week), start, end: start + 7 * day, slugs };
}
router.post(
  '/contest',
  wrap(async (req, res) => {
    const { week, start, end, slugs } = contestWindow();
    const learner = new mongoose.Types.ObjectId(req.user.id);
    if (req.body?.action === 'join') {
      await Entry.updateOne(
        { week, learner },
        {
          $setOnInsert: {
            alias: 'Coder ' + randomBytes(4).toString('hex'),
            joined: new Date(),
            expiresAt: new Date(end + day),
          },
        },
        { upsert: true },
      );
    }
    if (req.body?.action === 'leave') await Entry.deleteOne({ week, learner });
    const ids = await Problem.find({ slug: { $in: slugs } })
      .select('slug')
      .lean();
    const scores = await Submission.aggregate([
      {
        $match: {
          problemId: { $in: ids.map((p) => p._id) },
          status: 'Accepted',
          createdAt: { $gte: new Date(start), $lt: new Date(end) },
        },
      },
      { $group: { _id: { user: '$userId', problem: '$problemId' }, latest: { $max: '$createdAt' } } },
    ]);
    const entries = await Entry.find({ week }).lean();
    const users = new Map(entries.map((e) => [String(e.learner), e]));
    const solved = new Map();
    for (const { _id, latest } of scores) {
      const id = String(_id.user);
      if (users.has(id) && latest >= users.get(id).joined)
        solved.set(id, [...(solved.get(id) || []), ids.find((p) => p._id.equals(_id.problem)).slug]);
    }
    const board = entries
      .map((e) => ({
        alias: e.alias,
        score: solved.get(String(e.learner))?.length || 0,
        me: e.learner.equals(learner),
      }))
      .sort((a, b) => b.score - a.score || a.alias.localeCompare(b.alias));
    let rank = 0;
    board.forEach((entry, i) => {
      if (!i || entry.score !== board[i - 1].score) rank = i + 1;
      entry.rank = rank;
    });
    res.json({
      end,
      slugs,
      joined: users.has(req.user.id),
      solved: solved.get(req.user.id) || [],
      board: board.filter((e, i) => i < 30 || e.me),
    });
  }),
);

const tasks = ['run', 'replay', 'review'];
const issues = ['none', 'navigation', 'editor', 'results', 'replay', 'review', 'other'];
router.post(
  '/study',
  wrap(async (req, res) => {
    const { consent, completed, seconds, rating, friction } = req.body || {};
    if (
      consent !== true ||
      !Array.isArray(completed) ||
      completed.length > 3 ||
      completed.some((x) => !tasks.includes(x)) ||
      !Number.isInteger(seconds) ||
      seconds < 0 ||
      seconds > 3600 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      !issues.includes(friction)
    )
      return invalid(res);
    await Study.updateOne(
      { learner: req.user.id },
      {
        $set: {
          tasks: [...new Set(completed)],
          seconds,
          rating,
          friction,
          expiresAt: new Date(Date.now() + 30 * day),
        },
      },
      { upsert: true },
    );
    res.json({ saved: true });
  }),
);
router.delete(
  '/study',
  wrap(async (req, res) => {
    await Study.deleteOne({ learner: req.user.id });
    res.json({ removed: true });
  }),
);
router.get(
  '/study',
  requireAdmin,
  wrap(async (req, res) => {
    const rows = await Study.find({ expiresAt: { $gt: new Date() } })
      .select('tasks rating seconds friction')
      .lean();
    if (rows.length < 5) return res.json({ responses: rows.length });
    const mean = (key) => Number((rows.reduce((s, r) => s + r[key], 0) / rows.length).toFixed(1));
    res.json({
      responses: rows.length,
      rating: mean('rating'),
      seconds: mean('seconds'),
      completed: Object.fromEntries(tasks.map((t) => [t, rows.filter((r) => r.tasks.includes(t)).length])),
      friction: Object.fromEntries(issues.map((t) => [t, rows.filter((r) => r.friction === t).length])),
    });
  }),
);
export default router;
