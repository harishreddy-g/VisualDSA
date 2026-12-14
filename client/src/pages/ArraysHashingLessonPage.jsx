import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Hash } from 'lucide-react';
import { Link } from 'react-router-dom';
import TraceControls from '../components/TraceControls';
import TwoSumInputs from '../components/TwoSumInputs';
import { arraysLesson } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, readLessonProgress } from '../utils/learningProgress';
import { parseTwoSumInput, traceTwoSum } from '../utils/twoSumTrace';
import { useLessonTrace } from '../utils/useLessonTrace';

const examples = [
  { label: 'First index matches', nums: [2, 7, 11, 15], target: 9 },
  { label: 'Duplicate values', nums: [3, 3], target: 6 },
  { label: 'Negative values', nums: [-4, 2, 7, -1], target: 3 },
  { label: 'No match', nums: [1, 4, 7], target: 6 },
];
const pseudocode = [
  'seen = empty map',
  'for each index i and value:',
  '  need = target - value',
  '  look up need in seen',
  '  if found: return [seen[need], i]',
  '  seen[value] = i',
  'return no pair',
];
const button = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800';
const traceLimit = 12;

function toFields({ nums, target }) {
  return { numbers: nums.join(', '), target: String(target) };
}

function stepCopy(step) {
  if (step.phase === 'ready') return ['Start with an empty map', 'Only values from earlier indices will be in the map.'];
  if (step.phase === 'lookup') return [`Look up ${step.complement}`, step.match === undefined ? 'The complement is missing from the map.' : `The complement is stored at index ${step.match}.`];
  if (step.phase === 'store') return [`Store ${step.value} → ${step.index}`, step.replaced ? 'This replaces the previous index for this value.' : 'A later element can look up this value by its key.'];
  if (step.phase === 'found') return [`Return [${step.pair.join(', ')}]`, `Values ${step.complement} and ${step.value} reach the target using two distinct indices.`];
  return ['No matching pair', 'The scan reached the end without finding a complement.'];
}

export default function ArraysHashingLessonPage() {
  const [saved] = useState(() => readLessonProgress(arraysLesson.id));
  const [input, setInput] = useState(() => {
    const previous = saved.input;
    if (!Array.isArray(previous?.nums)) return examples[0];
    const fields = toFields(previous);
    return parseTwoSumInput(fields.numbers, fields.target, traceLimit).input || examples[0];
  });
  const [draft, setDraft] = useState(() => toFields(input));
  const [error, setError] = useState('');
  const steps = useMemo(() => traceTwoSum(input), [input]);
  const trace = useLessonTrace(arraysLesson.id, input, steps, saved.step, 1000);
  const { step, traced, seek } = trace;
  const solved = getLearnerSolvedSlugs().includes(arraysLesson.problemSlug);
  const problemPath = `/problems/${arraysLesson.problemSlug}`;
  const [stepTitle, stepDescription] = stepCopy(step);

  function load(input) {
    setInput(input);
    setDraft(toFields(input));
    setError('');
    seek(0);
  }

  function traceCustom(event) {
    event.preventDefault();
    const result = parseTwoSumInput(draft.numbers, draft.target, traceLimit);
    if (result.error) setError(result.error);
    else trace.withPlaybackAccess(load)(result.input);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/roadmap" className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"><ArrowLeft size={16} /> Roadmap</Link>
        <span className="flex items-center gap-2 text-sm text-slate-300"><Hash size={15} className="text-cyan-300" /> Arrays &amp; Hashing</span>
      </div>

      <header className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{arraysLesson.title}</h1>
            <p className="mt-2 leading-7 text-slate-300">A hash map retrieves a value by key. For Two Sum, use each number as a key and store its array index so you can find an earlier partner without scanning the array again.</p>
          </div>
          <Link to={problemPath} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{solved ? 'Revisit Two Sum' : 'Practice Two Sum'} <ArrowRight size={16} /></Link>
        </div>
        <ol className="mt-5 grid gap-3 border-t border-slate-800 pt-4 text-sm leading-6 text-slate-300 sm:grid-cols-3">
          <li><strong className="text-white">Subtract</strong> the current value from the target.</li>
          <li><strong className="text-white">Look up</strong> that complement in the map of earlier values.</li>
          <li><strong className="text-white">Store</strong> the current value and index when the lookup misses.</li>
        </ol>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <article className="min-w-0 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Trace Two Sum</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {examples.map((example) => (
                <button key={example.label} type="button" aria-pressed={input.target === example.target && input.nums.join(',') === example.nums.join(',')} onClick={() => load(example)} className={`${button} aria-pressed:border-cyan-500/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100`}>{example.label}</button>
              ))}
            </div>
          </div>
          <form className="space-y-2" onSubmit={traceCustom}>
            <TwoSumInputs values={draft} onChange={(values) => { setDraft(values); setError(''); }} invalid={Boolean(error)} maxCharacters={160} />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={button}>Trace input</button>
              <p className="text-xs text-slate-400">Enter 2–12 integers separated by commas.</p>
            </div>
            {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
          </form>

          <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300"><p>Array indices and values</p><p className="rounded bg-slate-800 px-2 py-1">Target <strong className="font-mono text-white">{input.target}</strong></p></div>
            <ol aria-label="Array values by index" className="flex flex-wrap gap-2">
              {input.nums.map((value, index) => {
                const paired = step.pair?.includes(index);
                const current = step.index === index;
                let style = 'border-slate-700 text-slate-300';
                if (paired) style = 'border-emerald-400/70 bg-emerald-400/10 text-emerald-100';
                else if (current) style = 'border-cyan-300 bg-cyan-300 text-slate-950';
                return (
                  <li key={index} aria-current={current ? 'step' : undefined} className="text-center font-mono">
                    <span className="text-xs text-slate-400">{index}</span>
                    <span className={`block min-w-10 rounded-lg border px-2 py-1 text-sm font-semibold ${style}`}>{value}</span>
                  </li>
                );
              })}
            </ol>
            <div aria-live="polite" className="min-h-[5rem] border-t border-slate-800 pt-3">
              <p className={`font-semibold ${step.phase === 'found' ? 'text-emerald-300' : 'text-cyan-100'}`}>{stepTitle}</p>
              {step.complement !== undefined && <p className="mt-1 font-mono text-xs text-slate-300">{input.target} − ({step.value}) = {step.complement}</p>}
              <p className="mt-1 text-sm leading-6 text-slate-300">{stepDescription}</p>
            </div>
            <TraceControls {...trace} />
            <div className="border-t border-slate-800 pt-3">
              <h3 className="text-sm font-semibold text-slate-200">Hash map <span className="ml-1 font-normal text-slate-400">Value → index</span></h3>
              {step.entries.length > 0 ? (
                <ul aria-label="Hash map entries" className="mt-2 flex flex-wrap gap-2">
                  {step.entries.map(([value, index]) => <li key={value} className={`rounded-md border px-2.5 py-1.5 font-mono text-sm ${step.phase === 'store' && step.index === index || step.match === index ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-100' : 'border-slate-700 text-slate-200'}`}>{value} → {index}</li>)}
                </ul>
              ) : <p className="mt-2 text-sm text-slate-400">Empty map</p>}
            </div>
          </div>
        </article>

        <aside className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white">Algorithm</h2>
          <ol className="mt-3 space-y-0.5 rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs sm:text-sm">
            {pseudocode.map((line, index) => (
              <li key={line} aria-current={index === step.line ? 'step' : undefined} className={`whitespace-pre-wrap rounded px-2 py-1.5 ${index === step.line ? 'bg-cyan-400/15 text-cyan-100' : 'text-slate-300'}`}>{line}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-6 text-slate-300"><strong className="text-white">O(n) average time.</strong> Each element needs one lookup and at most one insert. <strong className="text-white">O(n) space.</strong> The map can hold one entry per element.</p>
          <p className="mt-3 text-sm leading-6 text-slate-300">Look up before inserting. With <code>[3, 3]</code> and target <code>6</code>, the first 3 gets stored and the second 3 matches it.</p>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">Your progress</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={traced ? 'text-emerald-300' : 'text-slate-600'} /> {traced ? 'Example traced' : 'Trace an example to the end'}</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={solved ? 'text-emerald-300' : 'text-slate-600'} /> {solved ? 'Two Sum solved' : 'Solve Two Sum'}</li>
            </ul>
            <Link to={problemPath} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 hover:text-white">Open problem <ArrowRight size={15} /></Link>
          </div>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">More hashing practice</h3>
            <ul className="mt-2 divide-y divide-slate-800 text-sm">
              <li><Link to="/problems/contains-duplicate" className="flex min-h-10 items-center justify-between gap-2 py-2 text-slate-200 hover:text-cyan-200">Contains Duplicate <span className="text-xs text-slate-400">Membership</span></Link></li>
              <li><Link to="/problems/valid-anagram" className="flex min-h-10 items-center justify-between gap-2 py-2 text-slate-200 hover:text-cyan-200">Valid Anagram <span className="text-xs text-slate-400">Frequency</span></Link></li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
