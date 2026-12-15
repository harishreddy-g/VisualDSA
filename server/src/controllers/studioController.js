import mongoose from 'mongoose';
import { applyActivity } from '../../../shared/studioProgress.mjs';
import { problems } from '../utils/seed.js';

const schema = new mongoose.Schema(
  {
    _id: mongoose.Schema.Types.ObjectId,
    records: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    recentIds: [String],
  },
  { optimisticConcurrency: true, minimize: false },
);
export const StudioHistory = mongoose.model('StudioHistory', schema);
const slugs = new Set(problems.map((p) => p.slug));
const types = new Set([
  'predict',
  'submission',
  'trace',
  'variation',
  'retest',
  'review',
  'break',
  'diagnose',
  'samples',
  'custom',
]);
const count = (x) => (Number.isSafeInteger(x) && x > 0 ? Math.min(x, 1e8) : 0);
const validDate = (x) => Number.isSafeInteger(x) && x > 0 && x < Date.now() + 86400000 * 40;
const text = (x) => (typeof x === 'string' ? x.slice(0, 180) : '');

function activity(e) {
  if (!e || !types.has(e.type) || typeof e.passed !== 'boolean' || !validDate(e.at)) return null;
  return {
    type: e.type,
    passed: e.passed,
    at: Math.min(Date.now(), e.at),
    detail: text(e.detail),
    implemented: e.implemented === true,
    observed: e.observed === true,
  };
}

function migrate(record) {
  const result = {};
  for (const flag of ['observed', 'implemented', 'debugged', 'adapted', 'predicted', 'mastered'])
    if (record[flag] === true) result[flag] = true;
  if (validDate(record.unlockAt)) result.unlockAt = record.unlockAt;
  result.journal = Array.isArray(record.journal) ? record.journal.slice(0, 12).map(activity).filter(Boolean) : [];
  if (count(record.errors)) {
    result.errors = count(record.errors);
    result.reviews = count(record.reviews);
    result.due = validDate(record.due) ? record.due : Date.now();
    const last = record.lastError;
    result.lastError = {
      category: text(last?.category) || 'Incorrect result',
      detail: text(last?.detail),
      at: validDate(last?.at) ? last.at : Date.now(),
    };
    result.categories = Object.fromEntries(
      Object.entries(record.categories || {})
        .slice(0, 16)
        .filter(([k, v]) => /^[A-Z][a-zA-Z ]{1,40}$/.test(k) && count(v))
        .map(([k, v]) => [k, count(v)]),
    );
    if (!Object.keys(result.categories).length) result.categories = { 'Incorrect result': result.errors };
  }
  return result;
}

export async function syncStudio(req, res, next) {
  const { events, legacy = {} } = req.body || {};
  if (
    !Array.isArray(events) ||
    events.length > 100 ||
    !legacy ||
    typeof legacy !== 'object' ||
    events.some(
      (e) => !activity(e) || !slugs.has(e.slug) || typeof e.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(e.id),
    )
  )
    return res.status(400).json({ message: 'Invalid practice history.' });
  try {
    for (let retry = 0; retry < 4; retry++) {
      const doc = (await StudioHistory.findById(req.user.id)) || new StudioHistory({ _id: req.user.id });
      let changed = false;
      for (const [slug, record] of Object.entries(legacy)) {
        if (!slugs.has(slug) || doc.records[slug] || !record) continue;
        doc.records[slug] = migrate(record);
        changed = true;
      }
      const seen = new Set(doc.recentIds);
      for (const e of events) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        doc.records[e.slug] = applyActivity(doc.records[e.slug] || {}, activity(e));
        changed = true;
      }
      if (changed) {
        doc.recentIds = [...seen].slice(-1500);
        doc.markModified('records');
        try {
          await doc.save();
        } catch (error) {
          if (error.name === 'VersionError' || error.code === 11000) continue;
          throw error;
        }
      }
      return res.json({ records: doc.records });
    }
    return res.status(409).json({ message: 'Practice changed on another device. Please retry.' });
  } catch (error) {
    next(error);
  }
}
