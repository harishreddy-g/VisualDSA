import Submission from '../models/Submission.js';

export function getAcceptedSubmissions(userId) {
  return Submission.find({ userId, status: 'Accepted' })
    .select('problemId createdAt')
    .sort('-createdAt')
    .populate('problemId', 'slug difficulty')
    .lean();
}
