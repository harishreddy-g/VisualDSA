import Progress from '../models/Progress.js';
import User from '../models/User.js';
import { getAcceptedSubmissions } from '../utils/acceptedSubmissions.js';
import { lessonProgressFields } from '../../../shared/lessonProgressFields.mjs';

const lessonFields = Object.values(lessonProgressFields);

export const getMyProgress = async (req, res, next) => {
  try {
    const [user, entries] = await Promise.all([
      User.findById(req.user.id).select(lessonFields.join(' ')).lean(),
      getAcceptedSubmissions(req.user.id),
    ]);
    if (!user) return res.status(401).json({ message: 'Please sign in again.' });
    const accepted = Object.create(null);
    for (const { problemId, createdAt } of entries) {
      if (problemId?.slug && !accepted[problemId.slug]) accepted[problemId.slug] = createdAt;
    }
    res.json({
      ...Object.fromEntries(lessonFields.map((field) => [field, Boolean(user[field])])),
      accepted,
      activityDays: [...new Set(entries.map(({ createdAt }) => createdAt.toISOString().slice(0, 10)))],
    });
  } catch (error) {
    next(error);
  }
};

async function saveCompletedLesson(req, res, next, lessonId) {
  if (!Object.hasOwn(lessonProgressFields, lessonId)) return res.status(404).json({ message: 'Lesson not found.' });
  const field = lessonProgressFields[lessonId];
  try {
    const { matchedCount } = await User.updateOne({ _id: req.user.id }, { $set: { [field]: true } });
    if (!matchedCount) return res.status(401).json({ message: 'Please sign in again.' });
    res.json({ [field]: true });
  } catch (error) {
    next(error);
  }
}

export const completeStackLesson = (req, res, next) => saveCompletedLesson(req, res, next, 'stack');
export const completeLesson = (req, res, next) => saveCompletedLesson(req, res, next, req.params.lessonId);

export const getProgress = async (req, res) => {
  const progress = await Progress.find({ userId: req.params.userId });
  res.json(progress);
};

export const upsertProgress = async (req, res) => {
  const progress = await Progress.findOneAndUpdate(
    { userId: req.params.userId, topicId: req.body.topicId },
    { $set: req.body },
    { upsert: true, new: true }
  );
  res.json(progress);
};
