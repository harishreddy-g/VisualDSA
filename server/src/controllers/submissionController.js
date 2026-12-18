import Submission from '../models/Submission.js';
import Problem from '../models/Problem.js';
import { evaluateSubmission, validSubmissionCode } from '../utils/judge.js';

export const submitSolution = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const { code, language = 'JavaScript' } = req.body;
    if (!validSubmissionCode(code)) return res.status(400).json({ message: 'Enter between 1 and 25,000 characters of solution code.' });

    const evaluation = await evaluateSubmission({ language, code, problem, submit: true });
    if (evaluation.status === 'Runner Unavailable') return res.status(503).json(evaluation);

    const submission = await Submission.create({
      userId: req.user.id,
      problemId: problem._id,
      language,
      code,
      status: evaluation.status,
    });

    res.status(201).json({ submission, ...evaluation });
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};

export const getSubmissions = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const submissions = await Submission.find({
      userId: req.user.id,
      problemId: problem._id,
    }).sort({ createdAt: -1 }).limit(20);

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};
