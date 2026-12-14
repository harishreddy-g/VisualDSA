import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useVisualizerAction } from '../context/AccessContext';
import { runJavaScriptLocally } from '../utils/localJudge';
import { getLocalProblem } from '../data/problemBank';
import AlgorithmTraceBoard from '../components/AlgorithmTraceBoard';
import { puzzles, practiceCases, readCase, referenceFrames, variants, variationTests } from './challenges';
import { recordEvent, skills } from './progress';

const show = value => JSON.stringify(value) ?? 'undefined';

function useRunner() {
  const current = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => current.current?.abort(), []);
  async function run(work) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    try {
      await work(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || 'Unable to run this example.');
    } finally {
      current.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return { busy, run, error };
}

function Output({ result }) {
  return <div className="flex flex-wrap gap-x-6 gap-y-2 break-all font-mono text-sm">
    <span className="text-slate-300">Input {show(result.input)}</span>
    <span className="text-emerald-300">Expected {show(result.expected)}</span>
    <span className={result.passed ? 'text-emerald-300' : 'text-rose-300'}>Returned {result.error || show(result.actual)}</span>
  </div>;
}

export function Replay({ replay, slug }) {
  const play = useVisualizerAction();
  const { result, code, diagnosis, reference, bounds } = replay;
  const frames = result.frames || [];
  const [step, setStep] = useState(diagnosis.at);
  const [pin, setPin] = useState(null);
  const last = Math.max(0, frames.length - 1);
  const frame = frames[step];
  const refIndex = pin ?? (last ? Math.round(step / last * (reference.length - 1)) : reference.length - 1);
  const [lo, hi] = bounds(frame?.values || {});
  return <article className="panel space-y-4">
    <h2>{result.passed ? 'This case passes' : 'Inspect the difference'}</h2>
    <Output result={result} />
    <p className="text-amber-200" role="status">{diagnosis.note}</p>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <h3>JavaScript · before line {frame?.line ?? '—'}</h3>
        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 text-xs leading-6">{code.split('\n').map((line, i) =>
          <span key={i} className={'block w-max min-w-full px-2 ' + (i + 1 === frame?.line ? 'bg-cyan-400/20 text-cyan-100' : '')}>{i + 1}   {line}</span>)}</pre>
        {frame && <div className="flex flex-wrap gap-2">{Object.entries(frame.values).map(([name, value]) =>
          <code className="break-all rounded bg-slate-800 p-2 text-sm" key={name}>{name} = {String(value)}</code>)}</div>}
        {slug === 'binary-search' && Number.isInteger(lo) && Number.isInteger(hi) && <div className="flex flex-wrap gap-1">{result.input.nums.map((n, i) =>
          <span key={i} className={'rounded border p-2 ' + (i >= lo && i <= hi ? 'border-cyan-400 text-cyan-100' : 'border-slate-800 text-slate-500 line-through')}>{n}</span>)}</div>}
        {last > 0 ? <>
          <input className="w-full" type="range" aria-label="Code replay" value={step} min="0" max={last} onChange={e => play(setStep)(+e.target.value)} />
          <div className="flex flex-wrap items-center gap-2"><button disabled={!step} onClick={play(() => setStep(step - 1))}>Previous</button>
            <span>{step + 1} / {frames.length}</span><button disabled={step === last} onClick={play(() => setStep(step + 1))}>Next</button>
            <button onClick={play(() => setStep(diagnosis.at))}>Jump to check</button></div>
        </> : <p>Use a function with a block body to see local variables.</p>}
        {frames.length === 160 && <p>Showing the first 160 snapshots.</p>}
      </div>
      <div className="min-w-0 space-y-3">
        <h3>{puzzles[slug] ? 'Reference · ' + (refIndex + 1) + ' / ' + reference.length : 'Check the output'}</h3>
        <AlgorithmTraceBoard frame={reference[refIndex]} />
        {reference.length > 1 && <input className="w-full" type="range" aria-label="Reference step" min="0" max={reference.length - 1} value={refIndex} onChange={e => play(setPin)(+e.target.value)} />}
        {pin !== null && <button onClick={play(() => setPin(null))}>Sync playback</button>}
        {reference.length > 1 && <p className="muted">Playback pairs steps by relative progress. Drag the reference slider to inspect a different step. Different algorithms can both be correct.</p>}
      </div>
    </div>
  </article>;
}

export function DebugPractice({ row, puzzle }) {
  const play = useVisualizerAction();
  const { slug } = row;
  const { state } = useLocation();
  const problem = getLocalProblem(slug);
  const [sample, , body, hint] = puzzles[slug] || [];
  const example = state?.input && !readCase(slug, show(state.input)).error ? state.input : problem.testCases[0].input;
  const [raw, setRaw] = useState(show(puzzle ? sample : example));
  const [code, setCode] = useState(() => puzzle
    ? 'function ' + problem.functionName + '(' + Object.keys(sample).join(', ') + ') {\n  ' + body.replaceAll('\n', '\n  ') + '\n}'
    : localStorage.getItem('draft:' + slug + ':JavaScript') ?? problem.starterCode.JavaScript);
  const [replay, setReplay] = useState(null);
  const { run, busy, error } = useRunner();

  function check(find) {
    setReplay(null);
    run(async signal => {
      let test = readCase(slug, raw);
      if (!find && test.error) throw new Error(test.error);
      const options = { signal, compare: problem.comparison };
      if (find) {
        const cases = practiceCases(slug);
        const checked = await runJavaScriptLocally(code, problem.functionName, cases, options);
        if (!checked.results.length) throw new Error(checked.message || checked.status);
        test = cases[checked.results.findIndex(r => !r.passed)];
        if (!test) throw new Error('All small probes passed. Try a different custom input.');
        setRaw(show(test.input));
      }
      const { instrument, diagnose, bounds } = await import('./diagnosis');
      const checked = await runJavaScriptLocally(instrument(code), problem.functionName, [test], { ...options, trace: true });
      if (signal.aborted) return;
      const result = checked.results[0];
      if (!result) throw new Error(checked.message || checked.status);
      const diagnosis = diagnose(slug, result);
      if (puzzle && !result.passed) {
        diagnosis.note = 'Counterexample found! ' + hint;
        recordEvent(slug, 'break', true, skills[slug]);
      } else if (puzzle) diagnosis.note = 'The buggy code agrees with the expected result. Change the input to expose the fault.';
      else if (!result.passed) recordEvent(slug, 'diagnose', false, diagnosis.note);
      setReplay({ result, code, diagnosis, bounds, reference: referenceFrames(slug, test.input) });
    });
  }

  return <div className="space-y-4">
    <article className="panel grid gap-5 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <h2>{puzzle ? 'Break my algorithm' : 'Visual mistake diagnosis'}</h2>
        <p className="muted">{puzzle ? 'Find a valid input where this implementation gives the wrong answer.' : 'Experiment with a copy of your JavaScript draft. Changes here leave the original untouched. Replay uses small browser tests only.'}</p>
        <p className="whitespace-pre-line">{problem.description.replaceAll('`', '')}</p>
        {sample ? <label className="block">Test input · JSON
          <textarea className="field mt-2 font-mono" rows={3} value={raw} disabled={busy} onChange={e => { setRaw(e.target.value); setReplay(null); }} />
        </label> : <label className="block">Sample input
          <select className="field mt-2 font-mono" value={raw} disabled={busy} onChange={e => { setRaw(e.target.value); setReplay(null); }}>
            {practiceCases(slug).map(({ input },i) => <option key={i} value={show(input)}>{show(input)}</option>)}
          </select></label>}
        <div className="flex flex-wrap gap-2">
          <button className="primary" disabled={busy} onClick={puzzle ? () => check(false) : play(() => check(false))}>{busy ? 'Running…' : puzzle ? 'Test counterexample' : 'Trace my code'}</button>
          {!puzzle && <button disabled={busy} onClick={() => check(true)}>Find a failing case</button>}
          <Link className="link" to={'/problems/' + slug}>Open problem →</Link>
        </div>
        {error && <p role="alert" className="text-rose-300">{error}</p>}
        {puzzle && <details><summary>Need a hint?</summary><p>{hint}</p></details>}
      </div>
      <div className="min-w-0">
        <label>{puzzle ? 'Faulty implementation' : 'JavaScript scratchpad'}
          <textarea className="field mt-2 font-mono" aria-label="Replay code" rows={12} spellCheck={false} readOnly={puzzle || busy} value={code} onChange={e => { setCode(e.target.value); setReplay(null); }} />
        </label>
      </div>
    </article>
    {replay && <Replay slug={slug} replay={replay} />}
    {puzzle && replay && !replay.result.passed && <Link className="link" to={'/studio/change/' + slug}>Try the changed requirement →</Link>}
  </div>;
}

export function ChangePractice({ row }) {
  const [index, setIndex] = useState(0);
  const items = variants[row.slug];
  const retest = index === -1;
  const item = items[retest ? 0 : index];
  return <article className="panel space-y-4">
    <h2>Change the problem</h2>
    <p className="muted">Start with {row.problemTitle}. Which assumptions in your original solution still hold?</p>
    <div className="flex flex-wrap gap-2">
      {items.map(({ title }, i) => <button key={title} aria-pressed={index === i} onClick={() => setIndex(i)}>{title}</button>)}
      <button aria-pressed={retest} disabled={!row.ready && !row.record.mastered} onClick={() => setIndex(-1)}>Delayed mastery check</button>
    </div>
    <Variation key={index} item={item} row={row} retest={retest} />
    <p className="muted">{row.record.mastered ? 'Mastery check passed.' : row.record.unlockAt ? 'Delayed check opens ' + new Date(row.record.unlockAt).toLocaleString() : 'Complete the lesson, a correct prediction, a successful submission, a counterexample and a variation to unlock a fresh batch challenge in three days.'}</p>
  </article>;
}

function Variation({ item, row, retest }) {
  const [tests] = useState(() => variationTests(item, retest, Math.floor(Math.random() * item.cases.length)));
  const [code, setCode] = useState('function adapt(data) {\n  \n}');
  const [result, setResult] = useState(null);
  const { run, busy, error } = useRunner();
  function submit() {
    run(async signal => {
      const outcome = await runJavaScriptLocally(code, 'adapt', tests, { signal });
      if (signal.aborted) return;
      if (!outcome.results.length) throw new Error(outcome.message || outcome.status);
      setResult(outcome);
      recordEvent(row.slug, retest ? 'retest' : 'variation', outcome.status === 'Accepted', item.title);
    });
  }
  return <div className="grid gap-5 md:grid-cols-2">
    <div className="min-w-0 space-y-3">
      <h3>{item.title}</h3><p>{item.task}</p>
      {retest && <p className="text-amber-200">New requirement · data is now a batch of inputs. Return one answer per input in order, without sharing state between them.</p>}
      <pre className="whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-4 text-sm">data = {show(tests[0].input.data)}{'\n'}Return {show(tests[0].expected)}</pre>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {result && <div role="status" className="space-y-2"><p>{result.status} · {result.results.filter(r => r.passed).length} / {tests.length} passed</p>
        {result.results.some(r => !r.passed) ? <Output result={result.results.find(r => !r.passed)} /> : <Link className="link" to="/studio/master">View mastery progress →</Link>}
      </div>}
    </div>
    <div className="space-y-3">
      <label>JavaScript · local checks
        <textarea className="field mt-2 font-mono" spellCheck={false} value={code} readOnly={busy} rows={9} onChange={e => { setCode(e.target.value); setResult(null); }} />
      </label>
      <button className="primary" disabled={busy} onClick={submit}>{busy ? 'Checking…' : 'Check variation'}</button>
    </div>
  </div>;
}
