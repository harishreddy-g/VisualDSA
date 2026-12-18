import Problem from '../models/Problem.js';
import { chatWithTutor, generateHint, analyzeComplexity } from '../../config/gemini.js';

export const chat = async (req, res) => {
  try {
    const { messages = [], context = '' } = req.body;
    if (!Array.isArray(messages)) return res.status(400).json({ message: 'Send a question.' });
    const safeMessages = messages
      .filter((message) => ['user', 'assistant'].includes(message?.role) && typeof message.content === 'string')
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content.slice(0, 4000) }));

    if (!safeMessages.some((message) => message.role === 'user')) {
      return res.status(400).json({ message: 'Send a question to start a conversation.' });
    }

    const result = await chatWithTutor({ messages: safeMessages, context: String(context).slice(0, 16000) });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};

export const getHint = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const { code = '' } = req.body;
    const result = await generateHint({
      title: problem.title,
      description: problem.description,
      code,
      difficulty: problem.difficulty,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};

export const getAnalysis = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const { code = '', language = 'JavaScript' } = req.body;

    if (typeof code!=='string'||code.length>25000||!problem.languages.includes(language)) {
      return res.status(400).json({message:'Check your source code and selected language.'});
    }
    const result = await analyzeComplexity({
      title: problem.title,
      description: problem.description,
      code,
      language,
      difficulty: problem.difficulty,
      functionName: problem.functionName,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Request failed. Please try again.' });
  }
};
