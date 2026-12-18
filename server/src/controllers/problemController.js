import Problem from '../models/Problem.js';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis.js';
import { indexProblem, isSolrAvailable, searchProblems } from '../../config/solr.js';
import { evaluateSubmission, getCuratedProblem, getRunnerLanguages, validSubmissionCode } from '../utils/judge.js';
import { getPracticeStarters } from '../../../shared/practice/starters.mjs';

const CACHE_KEY = 'problems:catalog-v2';

export const getProblems = async (req, res) => {
  try {
    const { q, difficulty, tag, compact } = req.query;
    if ([q,difficulty,tag].some(x=>x!==undefined&&(typeof x!=='string'||x.length>100))) return res.status(400).json({message:'Invalid filters.'});
    const search = q?.replace(/[.*+?^{}()|[\]\\]/g, '\\$&');
    const key = CACHE_KEY + (compact==='1'?':list':'');
    const fields = compact==='1'?'title slug tags difficulty':'-testCases -solution';

    if (!q && !difficulty && !tag) {
      const cached = await cacheGet(key);
      if (cached) return res.json(cached);
    }

    let query = {};

    if (difficulty) query.difficulty = difficulty;
    if (tag) query.tags = tag;

    let problems;

    if (q && (await isSolrAvailable())) {
      const ids = await searchProblems(q);
      problems = await Problem.find({ ...query, _id: { $in: ids } }).select(fields).lean();
    } else {
      if (q) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { tags: { $regex: search, $options: 'i' } },
        ];
      }
      problems = await Problem.find(query).select(fields).sort({ createdAt: 1 }).lean();
    }

    if (!q && !difficulty && !tag) {
      await cacheSet(key, problems);
    }

    res.json(problems);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};

export const getProblemBySlug = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug }).select('-testCases -solution');
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    const statement = { ...problem.toObject({ flattenMaps: true }), ...getCuratedProblem(problem.slug) };
    const starterCode = getPracticeStarters(statement);
    res.json({ ...statement, starterCode, languages: Object.keys(starterCode), runnerLanguages: getRunnerLanguages(problem) });
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};

export const createProblem = async (req, res) => {
  try {
    const problem = await Problem.create(req.body);
    await Promise.all([cacheDel(CACHE_KEY),cacheDel(CACHE_KEY+':list')]);
    await indexProblem(problem);
    res.status(201).json(problem);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const runProblem = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const { code, language = 'JavaScript' } = req.body;
    if (!validSubmissionCode(code)) return res.status(400).json({ message: 'Enter between 1 and 25,000 characters of solution code.' });
    const result = await evaluateSubmission({ language, code, problem });
    res.status(result.status === 'Runner Unavailable' ? 503 : 200).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};
