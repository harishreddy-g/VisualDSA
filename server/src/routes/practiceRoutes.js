import express from 'express';
import { problems } from '../utils/seed.js';
import { limitRuns } from '../middleware/practiceLimits.js';
import { protect } from '../middleware/auth.js';
import { evaluateSubmission, validSubmissionCode, getRunnerLanguages, discoverRuntimes } from '../utils/judge.js';

const router = express.Router();
const catalog = new Map(problems.map(problem => [problem.slug, problem]));
let refreshAt = 0;

router.get('/languages', async (_req, res) => {
  if (Date.now() >= refreshAt) {
    refreshAt = Date.now() + 30000;
    await discoverRuntimes();
  }
  res.json({ languages: getRunnerLanguages(catalog.get('two-sum')) });
});

// Practice stays stateless. Only samples and client-provided probes are public.
router.param('mode', (req, res, next, mode) => mode === 'submit' ? protect(req, res, next) : next());
router.post('/:slug/:mode', limitRuns, async (req, res) => {
  const problem = catalog.get(req.params.slug);
  const { mode } = req.params;
  if (!problem || !['submit','run','probe'].includes(mode)) return res.status(404).json({ message: 'Practice exercise not found.' });
  const { code, language, cases } = req.body || {};
  if (!validSubmissionCode(code)) return res.status(400).json({ message: 'Enter between 1 and 25,000 characters of code.' });
  let probes;
  if (mode === 'probe') {
    const keys = Object.keys(problem.testCases[0].input);
    if (!Array.isArray(cases) || !cases.length || cases.length > 12 || JSON.stringify(cases).length > 18000 ||
      cases.some(test => !test?.input || !keys.every(k => Object.hasOwn(test.input,k)))) {
      return res.status(400).json({ message: 'Choose a small example for diagnosis.' });
    }
    probes = cases.map(({ input, expected }) => ({ input: Object.fromEntries(keys.map(k => [k, input[k]])), expected }));
  }
  try {
    const result = await evaluateSubmission({ problem, language, code, submit: mode === 'submit', probes });
    return res.status(result.status === 'Runner Unavailable' ? 503 : 200).json(result);
  } catch {
    return res.status(400).json({ message: 'This input does not match the exercise signature.' });
  }
});

export default router;
