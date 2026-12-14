import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import TraceControls from '../components/TraceControls';
import { getProblemLesson, stackLesson } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, readLessonProgress } from '../utils/learningProgress';
import { isValidBracketInput, traceBrackets } from '../utils/brackets';
import { useLessonTrace } from '../utils/useLessonTrace';

const examples = [
  { label: 'Nested pairs', input: '({[]})' },
  { label: 'Wrong order', input: '([)]' },
  { label: 'Unclosed bracket', input: '([]' },
];
const pseudocode = [
  'stack = empty',
  'for each bracket:',
  '  if opening: push bracket',
  '  else:',
  '    if top cannot match: return false',
  '    pop matching opening bracket',
  'return stack is empty',
];
const control = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40';

export default function StackLessonPage() {
  const [saved] = useState(() => readLessonProgress(stackLesson.id));
  const [input, setInput] = useState(() => isValidBracketInput(saved.input, 24) ? saved.input : examples[0].input);
  const [draft, setDraft] = useState(input);
  const steps = useMemo(() => traceBrackets(input), [input]);
  const [inputError, setInputError] = useState('');
  const trace = useLessonTrace(stackLesson.id, input, steps, saved.step);
  const { step, traced, seek } = trace;
  const solved = getLearnerSolvedSlugs().includes(stackLesson.problemSlug);

  function loadTrace(value) {
    if (!isValidBracketInput(value, 24)) {
      setInputError('Enter 1–24 brackets using ( ), [ ], or { }.');
      return;
    }
    setInputError('');
    setInput(value);
    setDraft(value);
    seek(0);
  }

  const problemPath = `/problems/${stackLesson.problemSlug}`;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/roadmap" className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"><ArrowLeft size={16} /> Roadmap</Link>
        <span className="flex items-center gap-2 text-sm text-slate-300"><Layers size={15} className="text-cyan-300" /> Stack</span>
      </div>

      <header className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{stackLesson.title}</h1>
            <p className="mt-3 leading-7 text-slate-300">A stack removes the most recent item first. When brackets are nested, the last one opened must be the first one closed.</p>
          </div>
          <Link to={problemPath} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{solved ? 'Revisit problem' : 'Practice Valid Parentheses'} <ArrowRight size={16} /></Link>
        </div>
        <ol className="mt-5 grid gap-3 border-t border-slate-800 pt-4 text-sm leading-6 text-slate-300 sm:grid-cols-3">
          <li><strong className="text-white">Push</strong> each opening bracket onto the stack.</li>
          <li><strong className="text-white">Pop</strong> only when a closing bracket matches the top.</li>
          <li><strong className="text-white">Check</strong> that the stack is empty when the string ends.</li>
        </ol>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <article className="min-w-0 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Trace a bracket string</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {examples.map((example) => (
                <button type="button" key={example.input} aria-pressed={input === example.input} onClick={() => loadTrace(example.input)} className={`${control} aria-pressed:border-cyan-500/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100`}>{example.label}</button>
              ))}
            </div>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); trace.withPlaybackAccess(loadTrace)(draft); }}>
            <label htmlFor="bracket-input" className="text-sm font-medium text-slate-200">Bracket string</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input id="bracket-input" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={24} autoComplete="off" spellCheck={false} aria-invalid={Boolean(inputError)} aria-describedby={inputError ? 'bracket-error' : undefined} className="min-h-10 min-w-[9rem] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-slate-100" />
              <button type="submit" className={control}>Trace input</button>
            </div>
            {inputError && <p id="bracket-error" className="mt-2 text-sm text-rose-300" role="alert">{inputError}</p>}
          </form>

          <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
            <div>
              <p className="mb-2 text-sm text-slate-400">Input</p>
              <div className="flex flex-wrap gap-1.5" aria-label={`Input: ${input}`}>
                {[...input].map((bracket, index) => (
                  <span key={index} aria-current={index === step.index ? 'step' : undefined} className={`grid h-8 w-8 place-items-center rounded-md border font-mono text-lg ${index === step.index ? 'border-cyan-300 bg-cyan-300 text-slate-950' : index < step.index ? 'border-slate-800 text-slate-400' : 'border-slate-700 text-slate-200'}`}>{bracket}</span>
                ))}
              </div>
            </div>
            <div className="border-t border-slate-800 pt-3">
              <p className="mb-2 text-sm text-slate-400">Stack <span className="ml-1 text-xs">bottom → top</span></p>
              <div className="flex min-h-8 flex-wrap items-center gap-1.5" aria-label={`Stack: ${step.stack.join(', ') || 'empty'}`}>
                {step.stack.length ? step.stack.map((bracket, index) => (
                  <span key={index} className={`grid h-8 w-8 place-items-center rounded-md border font-mono text-lg ${index === step.stack.length - 1 ? 'border-cyan-500/60 bg-cyan-400/15 text-cyan-100' : 'border-slate-700 bg-slate-900 text-slate-200'}`}>{bracket}</span>
                )) : <span className="text-sm text-slate-400">Empty</span>}
              </div>
            </div>
            <div aria-live="polite" className="min-h-[4rem] border-t border-slate-800 pt-3">
              <p className={`font-semibold ${step.valid === false ? 'text-rose-300' : step.valid ? 'text-emerald-300' : 'text-cyan-100'}`}>{step.action}</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">{step.detail}</p>
            </div>
          </div>
          <TraceControls {...trace} />
        </article>

        <aside className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white">Algorithm</h2>
          <ol className="mt-3 space-y-0.5 rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs sm:text-sm">
            {pseudocode.map((line, index) => (
              <li key={line} aria-current={index === step.line ? 'step' : undefined} className={`whitespace-pre-wrap rounded px-2 py-1.5 ${index === step.line ? 'bg-cyan-400/15 text-cyan-100' : 'text-slate-300'}`}>{line}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-6 text-slate-300"><strong className="text-white">O(n) time.</strong> Read each bracket once. <strong className="text-white">O(n) space.</strong> A string of openings can fill the stack.</p>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">Your progress</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={traced ? 'text-emerald-300' : 'text-slate-600'} /> {traced ? 'Example traced' : 'Trace an example to the end'}</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={solved ? 'text-emerald-300' : 'text-slate-600'} /> {solved ? 'Valid Parentheses solved' : 'Solve Valid Parentheses'}</li>
            </ul>
          </div>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">Stack practice</h3>
            <ol className="mt-2 divide-y divide-slate-800 text-sm">
              {[
                { slug: 'stack-commands', title: 'Stack Commands', level: 'Starter' },
                { slug: stackLesson.problemSlug, title: stackLesson.problemTitle, level: 'Core' },
                { slug: 'minimum-bracket-insertions', title: 'Minimum Bracket Insertions', level: 'Variation' },
              ].map(({ slug, title, level }) => (
                <li key={slug}><Link to={slug === stackLesson.problemSlug ? problemPath : getProblemLesson(slug).path} className="flex min-h-10 flex-wrap items-center justify-between gap-1 py-2 text-slate-200 hover:text-cyan-200"><span>{title}</span><span className="text-xs text-slate-400">{level}</span></Link></li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
