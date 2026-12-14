import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import AlgorithmTraceBoard from '../components/AlgorithmTraceBoard';
import TraceControls from '../components/TraceControls';
import TwoSumInputs from '../components/TwoSumInputs';
import { algorithmLessons, getProblemLesson, supplementalLessons } from '../data/guidedLessons';
import { getLocalProblem, roadmapTracks } from '../data/problemBank';
import { getWalkthroughExamples, parseWalkthroughInput, sortingAlgorithms, walkthroughs } from '../utils/algorithmWalkthroughs';
import { getLearnerSolvedSlugs, readLessonProgress } from '../utils/learningProgress';
import { parseSearchInput } from '../utils/searchTrace';
import { useLessonTrace } from '../utils/useLessonTrace';
import { sortingInfo } from '../utils/visualizers';

const traceButton = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800';

export default function AlgorithmLessonPage() {
  const { lessonId, exerciseSlug } = useParams();
  const path = exerciseSlug ? `/learn/${lessonId}/${exerciseSlug}` : `/learn/${lessonId}`;
  const lesson = [...algorithmLessons, ...supplementalLessons].find((entry) => entry.path === path);
  if (!lesson) return <div className="space-y-3"><h1 className="text-2xl font-bold text-white">Lesson not found</h1><Link to="/roadmap" className="text-cyan-200 hover:text-white">Browse the roadmap</Link></div>;
  return <GuidedExercise key={lesson.id} lesson={lesson} />;
}

function GuidedExercise({ lesson }) {
  const slug = lesson.problemSlug;
  const problem = getLocalProblem(slug);
  const guide = walkthroughs[slug];
  const examples = getWalkthroughExamples(slug);
  const isBinary = slug === 'binary-search';
  const isSorting = slug === 'sort-an-array';
  const [saved] = useState(() => readLessonProgress(lesson.id));
  const [settings, setSettings] = useState(() => {
    const restored = parseWalkthroughInput(slug, JSON.stringify(saved.input?.data), true);
    const algorithm = sortingAlgorithms.includes(saved.input?.algorithm) ? saved.input.algorithm : sortingAlgorithms[0];
    return { data: restored.input || examples[0].input, algorithm };
  });
  const [draft, setDraft] = useState(() => formatInput(settings.data));
  const [inputError, setInputError] = useState('');
  const steps = useMemo(() => guide.trace({ ...settings.data, algorithm: settings.algorithm }), [guide, settings]);
  const trace = useLessonTrace(lesson.id, settings, steps, saved.step, 900);
  const solved = getLearnerSolvedSlugs().includes(slug);
  const problemPath = `/problems/${slug}`;
  const algorithm = isSorting ? sortingInfo[settings.algorithm] : null;
  const pseudocode = algorithm?.pseudocode || guide.pseudocode;
  const track = roadmapTracks.find(({ problemSlugs }) => problemSlugs.includes(slug));
  const related = track?.problemSlugs.filter((entry) => entry !== slug).map(getProblemLesson).filter(Boolean) || [];

  function formatInput(data) {
    return isBinary ? { numbers: data.nums.join(', '), target: String(data.target) } : JSON.stringify(data);
  }

  function load(data) {
    setSettings((current) => ({ ...current, data }));
    setDraft(formatInput(data));
    setInputError('');
    trace.seek(0);
  }

  function editInput(value) {
    setDraft(value);
    setInputError('');
  }

  function traceCustom(event) {
    event.preventDefault();
    const result = isBinary ? parseSearchInput(draft.numbers, draft.target, 16) : parseWalkthroughInput(slug, draft, true);
    if (result.error) setInputError(result.error);
    else trace.withPlaybackAccess(load)(result.input);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/roadmap" className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"><ArrowLeft size={16} /> Roadmap</Link>
        <span className="text-sm font-medium text-cyan-200">{problem.track}</span>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{lesson.title}</h1>
          <p className="mt-2 leading-7 text-slate-300">{guide.explanation}</p>
        </div>
        <Link to={problemPath} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{solved ? 'Revisit' : 'Practice'} {problem.title} <ArrowRight size={16} /></Link>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <article className="min-w-0 space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Step-by-step trace</h2>
            {isSorting && <label className="flex flex-wrap items-center gap-2 text-sm text-slate-300">Sorting algorithm
              <select value={settings.algorithm} onChange={(event) => { setSettings((current) => ({ ...current, algorithm: event.target.value })); trace.seek(0); }} className="min-h-10 rounded-lg border border-slate-700 bg-slate-950 px-2 text-sm text-slate-100">
                {sortingAlgorithms.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>}
          </div>
          <div className="flex flex-wrap gap-2">
            {examples.map(({ label, input }) => <button key={label} type="button" aria-pressed={JSON.stringify(input) === JSON.stringify(settings.data)} onClick={() => load(input)} className={`${traceButton} aria-pressed:border-cyan-500/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100`}>{label}</button>)}
          </div>
          <form className="space-y-2" onSubmit={traceCustom}>
            {isBinary ? <TwoSumInputs values={draft} onChange={editInput} invalid={Boolean(inputError)} maxCharacters={225} /> : (
              <label className="block text-sm font-medium text-slate-200">Input JSON
                <textarea value={draft} onChange={(event) => editInput(event.target.value)} rows={2} maxLength={12_000} spellCheck={false} autoCapitalize="off" aria-invalid={Boolean(inputError)} className="mt-1 block w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-base text-white" />
              </label>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className={traceButton}>Trace input</button>
              {isBinary && <p className="text-xs text-slate-400">Use 1–16 distinct, increasing integers.</p>}
            </div>
            {inputError && <p role="alert" className="text-sm text-rose-300">{inputError}</p>}
          </form>
          <AlgorithmTraceBoard frame={trace.step}><TraceControls {...trace} /></AlgorithmTraceBoard>
        </article>

        <aside className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white">{algorithm ? settings.algorithm : 'Algorithm'}</h2>
          <ol className="mt-3 space-y-0.5 rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs sm:text-sm">
            {pseudocode.map((line, index) => <li key={index} aria-current={index === trace.step.line ? 'step' : undefined} className={`whitespace-pre-wrap rounded px-2 py-1.5 ${index === trace.step.line ? 'bg-cyan-400/15 text-cyan-100' : 'text-slate-300'}`}>{line}</li>)}
          </ol>
          <dl className="mt-4 flex flex-wrap gap-4 text-sm text-slate-300">
            <div><dt>Time</dt><dd className="font-mono font-semibold text-white">{algorithm?.complexity || problem.approach.timeComplexity}{settings.algorithm === 'Quick Sort' && isSorting ? ' average' : ''}</dd></div>
            <div><dt>Extra space</dt><dd className="font-mono font-semibold text-white">{algorithm?.space || problem.approach.spaceComplexity}{settings.algorithm === 'Quick Sort' && isSorting ? ' average' : ''}</dd></div>
          </dl>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">Your progress</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={trace.traced ? 'text-emerald-300' : 'text-slate-600'} /> {trace.traced ? 'Example traced' : 'Trace an example to the end'}</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={solved ? 'text-emerald-300' : 'text-slate-600'} /> {solved ? `${problem.title} solved` : `Solve ${problem.title}`}</li>
            </ul>
            <Link to={problemPath} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 hover:text-white">Open problem <ArrowRight size={15} /></Link>
          </div>
          {related.length > 0 && <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-800 pt-4">
            {related.map((entry) => <Link key={entry.id} to={entry.path} className="text-sm font-semibold text-cyan-200 hover:text-white">{entry.label}</Link>)}
          </div>}
        </aside>
      </div>
    </section>
  );
}
