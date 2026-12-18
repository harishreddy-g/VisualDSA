import { useState, useEffect } from 'react';
import { apiFetch } from '../config/api';
import { useAccess } from '../context/AccessContext';
import { sharedNote, useNote } from '../studio/notebook';

const prompts = [
  'Clarify the input and output. What assumptions do you need?',
  'Explain your approach. What stays true at each step?',
  'Walk through a difficult case and defend the time and space bounds.',
];
export default function MockInterview({ problem, language, code, attempt, finish }) {
  const { requireAccess } = useAccess();
  const [state, setState] = useNote(sharedNote(problem.slug, 'mock-' + language), () => ({
    start: Date.now(),
    rounds: [],
  }));
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [time, setTime] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, 1800 - Math.floor((time - state.start) / 1000));
  const step = state.rounds.length;
  const last = state.rounds.at(-1);
  const prompt = prompts[step] || last?.question;
  const done = step >= 4 || !remaining;
  async function respond() {
    setBusy(true);
    let review;
    try {
      review = await apiFetch('/ai/practice/' + problem.slug, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'interview',
          language,
          code,
          prompt,
          explanation: answer,
          status: attempt?.code === code ? attempt.status : 'No current run',
        }),
      });
    } catch (error) {
      if (error.status === 401) {
        setBusy(false);
        return;
      }
      const sample = problem.examples?.[0];
      review = {
        source: 'local',
        gap: [
          'State a boundary from the constraints. ' + (problem.constraints?.[0] || ''),
          'Check whether the first and last steps both preserve your rule.',
          'Explain which operations grow with input size and which consume extra memory.',
          'Compare your dry run with the expected return value.',
        ][step],
        question: 'How does your reasoning produce ' + sample?.output + ' for ' + sample?.input + '?',
      };
    }
    setState({ ...state, rounds: [...state.rounds, { prompt, answer, ...review }] });
    setAnswer('');
    setBusy(false);
  }
  return (
    <section className="career-card space-y-3" aria-label="Mock interview">
      <div className="flex flex-wrap justify-between gap-2">
        <strong>{done ? 'Interview report' : 'Mock interview · ' + (step + 1) + ' / 4'}</strong>
        <span role="timer">
          {Math.floor(remaining / 60)}m {remaining % 60}s left
        </span>
      </div>
      {state.rounds.map((r, i) => (
        <details key={i} open={done || i === step - 1}>
          <summary>
            {r.source === 'gemini' ? 'AI feedback' : 'Offline self-check'} · {i + 1}
          </summary>
          <p>{r.prompt}</p>
          <blockquote className="my-2 border-l-2 border-violet-400 pl-3">{r.answer}</blockquote>
          {r.strength && <p>{r.strength}</p>}
          <p>{r.gap}</p>
          {(i < 2 || done) && <p>{r.question}</p>}
        </details>
      ))}
      {!done ? (
        <>
          <label className="block">
            {prompt}
            <textarea
              className="mt-2 w-full"
              rows={3}
              maxLength={3000}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Explain your thinking in at least 20 characters"
            />
          </label>
          <p className="text-sm">
            Answering shares your response and current code with the AI interviewer when available. You can edit
            and run below.
          </p>
          <button
            className="career-action"
            disabled={busy || answer.trim().length < 20}
            onClick={() => requireAccess('assistant', respond)}
          >
            {busy ? 'Reviewing…' : 'Answer & continue'}
          </button>
        </>
      ) : (
        <>
          <p>
            {step} of 4 responses completed ·{' '}
            {attempt?.code === code ? attempt.status : 'Run the current code to check correctness.'}
          </p>
          <button
            className="career-action"
            onClick={() => {
              setTime(Date.now());
              setState({ start: Date.now(), rounds: [] });
            }}
          >
            New interview
          </button>
        </>
      )}
      <button className="ml-3 text-violet-200" onClick={finish}>
        Return to practice
      </button>
    </section>
  );
}
