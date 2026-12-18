import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Bug, ScanSearch, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../config/api';
import { useVisualizerAction } from '../context/AccessContext';
import { getLocalProblem } from '../data/problemBank';
import { getProblemLesson } from '../data/guidedLessons';
import { readCase, referenceFrames } from '../studio/challenges';
import { recordEvent } from '../studio/progress';
import { generatedCases } from '../studio/explore';
import { runChecks,replayCase,simplify } from '../studio/runner';
import { costSuggestion, tutorFallback } from '../utils/attempt';
import { CostLab } from '../studio/Labs';
import { Replay } from '../studio/Practice';
import AlgorithmTraceBoard from './AlgorithmTraceBoard';

const show = value => (JSON.stringify(value) ?? 'undefined').slice(0, 500);

function ResultDialog({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-label={title} onCancel={close} className="studio m-auto max-h-[90dvh] w-[min(1100px,96vw)] max-w-none overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 text-slate-100 backdrop:bg-black/70">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
      <h2>{title}</h2><button aria-label="Close feedback" onClick={close}><X size={17} /></button>
    </header>
    <div className="space-y-4 p-3 sm:p-5">{children}</div>
  </dialog>;
}

function FailureDetails({ problem, attempt, result, isBreak }) {
  const play = useVisualizerAction();
  const [index, setIndex] = useState(0);
  const frames = !isBreak && getLocalProblem(problem.slug) ? referenceFrames(problem.slug, result.input) : [];
  const reference = frames[index];
  const hint = problem.hints?.[0] || problem.approach?.explanation;
  return <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
    <article className="panel space-y-3">
      <h3>{result.passed ? 'This case passes' : 'Your result differs'}</h3>
      <dl className="grid gap-2 break-all font-mono text-sm">
        <dt>Input</dt><dd>{show(result.input)}</dd>
        <dt>Expected</dt><dd className="text-emerald-300">{show(result.expected)}</dd>
        <dt>Your output</dt><dd className={result.passed ? 'text-emerald-300' : 'text-rose-300'}>{result.error || show(result.actual)}</dd>
      </dl>
      {result.reason && <p className="text-amber-200">{result.reason}</p>}
      {!isBreak && hint && !result.passed && <p>{hint}</p>}
      <details><summary>Submitted {attempt.language}</summary><pre className="mt-2 overflow-auto text-xs">{attempt.code}</pre></details>
    </article>
    {reference && <div className="min-w-0 space-y-2"><h3>Reference example</h3>
      <AlgorithmTraceBoard frame={reference} />
      {frames.length > 1 && <div className="flex flex-wrap items-center gap-2">
        <button disabled={!index} onClick={play(() => setIndex(index-1))}>Previous</button>
        <span>{index+1} / {frames.length}</span>
        <button disabled={index === frames.length-1} onClick={play(() => setIndex(index+1))}>Next</button>
      </div>}
    </div>}
  </div>;
}

function Inspect({ attempt, problem, isBreak }) {
  const { slug } = problem;
  const lesson = getProblemLesson(slug);
  const { code, language } = attempt;
  const local=getLocalProblem(slug);
  const [cases]=useState(()=>local?generatedCases(slug):[]);
  const [raw, setRaw] = useState(() => show(cases[0]?.input));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);
  const [checks, setChecks] = useState([]);
  const [smaller, setSmaller] = useState(null);
  const [replay, setReplay] = useState(null);
  const controller = useRef(null);

  async function inspect(custom,fresh=false,selected=null) {
    controller.current?.abort();
    const control = new AbortController();
    const { signal } = control;
    controller.current = control;
    setBusy(true); setMessage(''); setReplay(null); setResult(null); setChecks([]); setSmaller(null);
    try {
      const tests = selected?[selected]:custom ? [readCase(slug, raw)] : fresh?generatedCases(slug):cases;
      if (tests[0]?.error) throw new Error(tests[0].error);
      const checked=tests.length?await runChecks(problem,attempt,tests,signal):
        await apiFetch('/practice/'+slug+'/run',{method:'POST',signal,body:JSON.stringify({language,code})});
      if (signal.aborted) return;
      if (!checked.results?.length) throw new Error(checked.diagnostic || checked.message || 'The compiler is unavailable.');
      const publicChecks = checked.results.map(item => ({ ...item, reason: tests[item.case - 1]?.reason }));
      const failed = publicChecks.find(r => !r.passed);
      const example = failed || publicChecks[0];
      setResult(example);
      setChecks(publicChecks);
      if (!custom) setRaw(JSON.stringify(example.input));
      if (failed && isBreak && !selected && local) recordEvent(slug, 'break', true, 'Found a counterexample in my ' + language + ' submission');
      const failedCount = checked.results.filter(r => !r.passed).length;
      setMessage(checked.diagnostic && failed ? 'Execution stopped on public case ' + failed.case + '.' :
        failed ? failedCount + ' of ' + checked.results.length + ' public checks failed.' :
        custom ? 'This input passed. Try a different case.' : 'These cases passed. Other inputs may still fail. Private tests stay hidden.');
      if (isBreak && failed && local && !custom && !selected) {
        const smaller=await simplify(problem,attempt,failed,signal).catch(()=>null);
        if (smaller && !signal.aborted) {
          setSmaller(smaller); setResult(smaller); setRaw(JSON.stringify(smaller.input));
          setMessage('Found a simpler input that still fails. Compare it with the checks below.');
        }
      }
      if (!isBreak || selected) {
        if (!local) return;
        const replay=await replayCase(problem,attempt,example,signal);
        if (!signal.aborted) setReplay(replay);
      }
    } catch (error) {
      if (!signal.aborted) setMessage(error.message);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    if (attempt.status === 'Compile Error') return;
    const timer = setTimeout(() => inspect(false), 0);
    return () => { clearTimeout(timer); controller.current?.abort(); };
  }, []);

  if (attempt.status === 'Compile Error') return <article className="panel space-y-3">
    <p>Fix the compiler error before checking inputs. Verify the method name, parameters and return type against the starter.</p>
    <pre className="whitespace-pre-wrap break-all text-sm text-rose-300">{attempt.diagnostic || attempt.message}</pre>
    <pre className="overflow-auto text-sm">{code.split('\n').map((line,i) => (i+1) + '  ' + line).join('\n')}</pre>
  </article>;

  return <>
    <p className="muted">{language} · {problem.title} · Checking a copy of your submission.</p>
    {isBreak && local && <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); inspect(true); }}>
      <label className="min-w-0 flex-1 text-sm">Try another input in JSON
        <textarea className="field mt-1 font-mono" rows={2} maxLength={3000} value={raw} onChange={e => setRaw(e.target.value)} />
      </label>
      <button disabled={busy}>Test this input</button>
      <button type="button" disabled={busy} onClick={()=>inspect(false,true)}>Generate more cases</button>
    </form>}
    <p role="status" className="whitespace-pre-wrap break-words text-sm text-cyan-200">{busy ? 'Checking your submission…' : message}</p>
    {isBreak && checks.length>1 && <label className="inline-flex max-w-full items-center gap-3 text-sm">
      <span className="shrink-0">Compare cases</span>
      <select className="field" disabled={busy} value={checks.indexOf(result)} onChange={event=>{
        const item=checks[Number(event.target.value)] || smaller;
        setReplay(null); setResult(item); setRaw(JSON.stringify(item.input));
      }}>
        {smaller&&<option value="-1">Smaller example</option>}
        {checks.map((item,index)=><option key={item.case} value={index}>Case {item.case} · {item.passed?'Passed':'Failed'}</option>)}
      </select>
    </label>}
    {isBreak && local && result && !replay && <button className="primary ml-2" disabled={busy} onClick={()=>inspect(false,false,result)}>Replay this case</button>}
    {replay ? <Replay replay={replay} slug={slug} /> : result && <FailureDetails key={show(result.input)} problem={problem} attempt={attempt} result={result} isBreak={isBreak} />}
    {!result && !busy && <p>{tutorFallback('debug', { problem, attempt })}</p>}
    {local && <div className="flex flex-wrap gap-x-4 text-sm"><Link className="link" to={lesson?.path || "/studio/learn/"+slug}>Learn the pattern →</Link>
      <Link className="link" to={'/studio/break/' + slug + '?example=1'}>Try a prepared bug instead →</Link></div>}
  </>;
}

export default function SubmissionHelp({ problem, attempt, changed, ask, edit, analyze, openLab }) {
  const [mode, setMode] = useState('');
  const panel = useRef(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, [attempt]);
  const success = attempt.status === 'Accepted';
  const compile = attempt.status === 'Compile Error';
  const primary = 'inline-flex min-h-11 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200';
  const cost = costSuggestion(attempt.code, problem.slug);
  const titles = { diagnose: success ? 'Replay solution' : 'Diagnose my submission', break: 'Break my algorithm', cost: 'Simulate cost' };
  const action = 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-100 hover:border-cyan-400';
  return <section ref={panel} className="scroll-mt-32 space-y-3 border-b border-slate-800 bg-slate-900/60 p-4">
    <p className="text-sm text-slate-200">{attempt.message}</p>
    {changed && <p className="text-xs text-amber-200">Feedback is for your last submission. Submit again to check your edits.</p>}
    {attempt.diagnostic && <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all text-xs text-rose-300">{attempt.diagnostic}</pre>}
    {attempt.failure && <p className="break-all font-mono text-xs text-slate-300">Input {show(attempt.failure.input)} · Expected {show(attempt.failure.expected)} · Got {attempt.failure.error || show(attempt.failure.actual)}</p>}
    <p className="text-xs leading-5 text-slate-300">{compile
      ? 'Check the compiler message, then edit and run again.'
      : success ? 'Compare revisions in the practice lab or measure the cost of this solution.'
      : 'Break my algorithm looks for a small failing example. You can replay it step by step.'}</p>
    <div className="flex flex-wrap items-center gap-2">
      {compile ? <button className={primary} onClick={edit}>Fix my code</button>
        : success ? <>
          {openLab && <button className={primary} onClick={openLab}>Improve my solution</button>}
          <button className={action} onClick={()=>setMode('cost')}><Activity size={16}/>Simulate cost</button>
        </> : <>
          <button className={primary} onClick={()=>setMode('break')}><Bug size={16}/>Find why my code failed</button>
          <button className={action} onClick={edit}>Back to code</button>
        </>}
    </div>
    <details>
      <summary className="cursor-pointer text-sm font-medium text-cyan-200">More feedback options</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={action} onClick={()=>setMode('diagnose')}><ScanSearch size={16}/>{compile ? 'Inspect compiler error' : success ? 'Replay solution' : 'Diagnose'}</button>
        {!compile && !success && openLab && <button className={action} onClick={openLab}>Practice lab</button>}
        {!compile && !success && <button className={action} onClick={()=>setMode('cost')}>Simulate cost</button>}
        {success && <button className={action} onClick={()=>setMode('break')}>Break my algorithm</button>}
        {success && getLocalProblem(problem.slug) && <Link className={action} to={'/studio/change/'+problem.slug}>Try a variation →</Link>}
        {success && <Link className={action} to="/studio">My next step →</Link>}
        <button className={action} onClick={()=>ask(success?'How could I improve this solution?':'Help me debug this submission with a small example.')}><Sparkles size={16}/>Ask AI</button>
      </div>
    </details>
    {mode && <ResultDialog title={titles[mode]} close={() => setMode('')}>
      {mode === 'cost' ? <>
        <p>{problem.title} · {attempt.language} · {attempt.status}</p>
        <p className="muted">{cost.reason} These are adjustable estimates. The check took {attempt.elapsed} ms including startup and any network time.
          {Number.isFinite(attempt.runtimeMs) && ' The judge reported ' + attempt.runtimeMs + ' ms of CPU time for the test batch.'}</p>
        <CostLab initialPair={cost.pair} embedded problem={problem} attempt={attempt} />
        {!changed && <button onClick={() => { setMode(''); analyze(); }}>Send this solution to Gemini for complexity review</button>}
      </> : <Inspect attempt={attempt} problem={problem} isBreak={mode === 'break'} />}
      <button className="primary" onClick={() => { setMode(''); edit(); }}>Return to code</button>
    </ResultDialog>}
  </section>;
}
