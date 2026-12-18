import { draftKey, useNote, sharedNote } from './notebook';
import { useRunner } from './useRunner';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAccess, useVisualizerAction } from '../context/AccessContext';
import { editorOptions } from '../utils/attempt';
import { nativeStarter, languages } from '../../../shared/practice/signatures.mjs';
import { pythonStarter } from '../../../shared/practice/starters.mjs';
import { useLessonTrace } from '../utils/useLessonTrace';
import TraceControls from '../components/TraceControls';
import { runChecks, replayCase, simplify } from './runner';
import { generatedCases, challengesFor, adaptationCases, faultChallenge } from './explore';
import { getLocalProblem } from '../data/problemBank';
import { patternLessons } from '../data/patternLessons';
import AlgorithmTraceBoard from '../components/AlgorithmTraceBoard';
import { puzzles, practiceCases, readCase, referenceFrames } from './challenges';
import { recordEvent, skills } from './progress';

const show = value => JSON.stringify(value) ?? 'undefined';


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
  const source=useRef(null);
  useEffect(()=>{
    const box=source.current;
    const active=box?.querySelector('[aria-current="step"]');
    if (active) box.scrollTop=active.offsetTop-box.clientHeight/2;
  },[step]);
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
        <h3>{replay.language || 'JavaScript'} · before line {frame?.line ?? '—'}</h3>
        <pre ref={source} className="relative max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 text-xs leading-6">{code.split('\n').map((line, i) =>
          <span key={i} aria-current={i+1===frame?.line?'step':undefined} className={'block w-max min-w-full px-2 ' + (i + 1 === frame?.line ? 'bg-cyan-400/20 text-cyan-100' : '')}>{i + 1}   {line}</span>)}</pre>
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
        <p className="muted">Replay shows a limited set of snapshots. Long values and traces may be shortened.</p>
      </div>
      <div className="min-w-0 space-y-3">
        <h3>Reference · {refIndex+1} / {reference.length}</h3>
        <AlgorithmTraceBoard frame={reference[refIndex]} />
        {reference.length > 1 && <input className="w-full" type="range" aria-label="Reference step" min="0" max={reference.length - 1} value={refIndex} onChange={e => play(setPin)(+e.target.value)} />}
        {pin !== null && <button onClick={play(() => setPin(null))}>Sync playback</button>}
        {reference.length > 1 && <p className="muted">Playback pairs steps by relative progress. Drag the reference slider to inspect a different step. Different algorithms can both be correct.</p>}
      </div>
    </div>
  </article>;
}


function Steps({ slug,input }) {
  const frames=useMemo(()=>referenceFrames(slug,input),[slug,input]);
  const trace=useLessonTrace('catalog:'+slug,input,frames,0,1200);
  return <div className="space-y-4">
    {trace.stepIndex>0 && <p className="break-all font-mono text-xs text-slate-300">Input · {show(input)}</p>}
    <AlgorithmTraceBoard frame={trace.step} />
    <TraceControls {...trace} />
  </div>;
}

export function GuidedExample({ row }) {
  const problem=getLocalProblem(row.slug);
  const note = patternLessons[row.slug];
  const [input,setInput]=useState(problem.testCases[0].input);
  const [raw,setRaw]=useNote(sharedNote(row.slug,'walkthrough'),show(input));
  const [error,setError]=useState('');
  function apply(text) {
    const test=readCase(row.slug,text);
    if (test.error) return setError(test.error);
    setError(''); setRaw(show(test.input)); setInput(test.input);
  }
  return <article className="panel space-y-4">
    <h2>{row.problemTitle}</h2>
    <p>{problem.description.replaceAll('`','')}</p>
    {note && <div className="rounded-lg border border-violet-400/30 bg-violet-400/5 p-4">
      <h3>{note[0]}</h3><p className="muted my-2">{note[1]}</p>
      <p className="text-sm font-medium text-violet-200">{note[2]}</p>
    </div>}
    <div className="flex flex-wrap gap-2">{practiceCases(row.slug).map(({input:item},i)=>
      <button key={i} aria-pressed={show(input)===show(item)} onClick={()=>apply(show(item))}>Example {i+1}</button>)}</div>
    <details><summary>Try your own input</summary>
      {(problem.scenario || problem.applied) && <p className="muted mt-2">Use up to {problem.scenario ? 24 : 12} items for playback. Online submissions use the full problem constraints.</p>}
      <textarea className="field my-2 font-mono" value={raw} aria-label="Walkthrough JSON" maxLength={3000} onChange={e=>setRaw(e.target.value)}/>
      <button onClick={()=>apply(raw)}>Load input</button>
      {error && <p role="alert">{error}</p>}
    </details>
    <Steps key={show(input)} slug={row.slug} input={input}/>
    <Link className="link inline-block" to={'/problems/'+row.slug}>Solve this problem →</Link>
  </article>;
}

function useLanguage() {
  const [language,set]=useState(()=>localStorage.getItem('practice-language')||'JavaScript');
  const select=<label className="inline-flex items-center gap-3 text-sm">Language
    <select className="field" value={language} onChange={event=>{
      set(event.target.value);
      localStorage.setItem('practice-language',event.target.value);
    }}>{languages.map(name=><option key={name}>{name}</option>)}</select>
  </label>;
  return {language,select};
}

function CachePuzzle({row}) {
  const {slug}=row;
  const [{a,b,rule,matches}]=useState(()=>faultChallenge(slug));
  const [raw,setRaw]=useState(show(a.input));
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  function test() {
    const item=readCase(slug,raw);
    if (item.error) return setError(item.error);
    const actual=matches(item.input)?a.expected:item.expected;
    const passed=show(actual)===show(item.expected);
    setResult({...item,actual,passed});
    if (!passed) recordEvent(slug,'break',true,'Found a stale result in a cache');
  }
  return <article className="panel space-y-4">
    <h2>Find a stale answer</h2>
    <p className="muted">This example works the same way in every language.</p>
    <p>{getLocalProblem(slug).description}</p>
    <p className="muted">{rule} Change the input so the saved answer is wrong.</p>
    <p className="break-all font-mono text-sm">Saved {show(a.input)} → {show(a.expected)}</p>
    <textarea aria-label="Counterexample JSON" maxLength={3000} className="field font-mono" value={raw}
      onChange={e=>{setRaw(e.target.value);setError('');setResult(null);}}/>
    <div className="flex flex-wrap gap-3"><button className="primary" onClick={test}>Test counterexample</button>
      {b && <button onClick={()=>{setRaw(show(b.input));setResult(null);setError('');}}>Suggest an input</button>}</div>
    {error && <p role="alert">{error}</p>}
    {result && <><Output result={result}/><p role="status">{result.passed?'This case still works. Try another input.':'You found a counterexample. The cache must account for every argument that affects the answer.'}</p></>}
    <Link className="link inline-block" to={'/studio/diagnose/'+slug}>Test your own solution →</Link>
  </article>;
}

export function DebugPractice({row,puzzle}) {
  const {language,select}=useLanguage();
  const [params,setParams]=useSearchParams();
  const prepared=puzzle && params.has('example');
  const cache=prepared && !(language==='JavaScript'&&puzzles[row.slug]);
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      {select}
      {puzzle&&<button onClick={()=>setParams(prepared?{}:{example:'1'})}>{prepared?'Use my own code':'Try a prepared bug'}</button>}
    </div>
    {cache ? <CachePuzzle row={row}/> :
      <Scratchpad key={language+prepared} language={language} row={row} puzzle={prepared} findFirst={puzzle&&!prepared}/>}
    {puzzle && <Link className="link inline-block" to={'/studio/change/'+row.slug}>Try a changed requirement →</Link>}
  </div>;
}

function Scratchpad({row,puzzle,language,findFirst}) {
  const {slug}=row;
  const problem=getLocalProblem(slug);
  const { state }=useLocation();
  const [sample,,body,hint]=puzzles[slug]||[];
  const play=useVisualizerAction();
  const {busy,run,error}=useRunner();
  const [replay,setReplay]=useState(null);
  const [checked,setChecked]=useState(null);
  const example=state?.input && !readCase(slug,show(state.input)).error?state.input:problem.testCases[0].input;
  const [raw,setRaw]=useNote(sharedNote(slug,(puzzle?'puzzle:':'debug:')+language),show(puzzle?sample:example),!!state?.input);
  const [code,setCode]=useNote(sharedNote(slug,(puzzle?'puzzleCode:':'debugCode:')+language),()=>puzzle
    ? 'function '+problem.functionName+'('+Object.keys(sample).join(', ')+') {\n  '+body.replaceAll('\n','\n  ')+'\n}'
    : localStorage.getItem(draftKey(slug,language))??editorOptions(problem).starters[language]);
  function clear() { setReplay(null);setChecked(null); }
  function check(find) {
    clear();
    run(async signal=>{
      const tests=find?generatedCases(slug):[readCase(slug,raw)];
      if (tests[0]?.error) throw Error(tests[0].error);
      const attempt={language,code};
      const output=await runChecks(problem,attempt,tests,signal);
      if (signal.aborted) return;
      if (!output.results.length) throw Error(output.diagnostic||output.message||output.status);
      let test=find?output.results.find(r=>!r.passed):output.results[0];
      if (!test) throw Error('These cases passed. Try another generated set or enter your own input.');
      if (find) {
        const smaller=await simplify(problem,attempt,test,signal).catch(()=>null);
        if (signal.aborted) return;
        test=smaller||test;
      }
      setRaw(show(test.input)); setChecked(test);
      if (find || ((puzzle||findFirst)&&!test.passed)) recordEvent(slug,'break',true,skills[slug]||'Found a counterexample');
      const replay=await replayCase(problem,attempt,test,signal);
      if (signal.aborted) return;
      if (puzzle) replay.diagnosis.note=test.passed?'This input still passes. Change it to expose the bug.':'Counterexample found! '+hint;
      else if (!test.passed) recordEvent(slug,'diagnose',false,test.error?'Runtime Error':replay.diagnosis.note);
      setReplay(replay);
    });
  }
  return <>
    <article className="panel grid gap-5 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <h2>{puzzle?'Find a counterexample':findFirst?'Break my algorithm':'Replay your solution'}</h2>
        <p className="muted">{puzzle?'Change the input to expose a bug.':findFirst?'Run generated examples against your draft. We’ll replay the first failure we find.':'Experiment with a copy of your draft. Your editor stays unchanged.'}</p>
        <p>{problem.description.replaceAll('`','')}</p>
        <label className="block">Test input · JSON
          <textarea className="field mt-2 font-mono" rows={3} maxLength={3000} disabled={busy} value={raw} onChange={e=>{setRaw(e.target.value);clear();}}/>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button className="primary" disabled={busy} onClick={play(()=>check(findFirst))}>{busy?'Checking…':puzzle?'Test counterexample':findFirst?'Find a failing case':'Trace my code'}</button>
          {!puzzle && <button disabled={busy} onClick={play(()=>check(!findFirst))}>{findFirst?'Trace this input':'Find a failing case'}</button>}
          <Link className="link" to={'/problems/'+slug}>Open problem →</Link>
        </div>
        {puzzle && <details><summary>Need a hint?</summary><p>{hint}</p></details>}
      </div>
      <label className="min-w-0">{puzzle?'Faulty implementation':language+' scratchpad'}
        <textarea className="field mt-2 font-mono" aria-label="Replay code" rows={12} spellCheck={false} readOnly={puzzle||busy} value={code} onChange={e=>{setCode(e.target.value);clear();}}/>
      </label>
      {error && <p role="alert" className="break-all whitespace-pre-wrap text-rose-300">{error}</p>}
    </article>
    {replay?<Replay slug={slug} replay={replay}/>:checked&&<Output result={checked}/>}
  </>;
}

export function ChangePractice({row}) {
  const {language,select}=useLanguage();
  const [index,setIndex]=useState(row.ready?-1:0);
  const items=challengesFor(row.slug);
  const retest=index===-1;
  return <article className="panel space-y-4">
    <div className="flex flex-wrap justify-between gap-3"><h2>Change the problem</h2>{select}</div>
    <div className="flex flex-wrap gap-2">
      {items.map(({title},i)=><button key={title} aria-pressed={index===i} onClick={()=>setIndex(i)}>{title}</button>)}
      <button aria-pressed={retest} disabled={!row.ready&&!row.record.mastered} onClick={()=>setIndex(-1)}>Delayed mastery check</button>
    </div>
    <Variation key={language+index} language={language} item={items[retest?0:index]} index={Math.max(index,0)} row={row} retest={retest}/>
    <p className="muted">{row.record.mastered?'Mastery check passed.':row.record.unlockAt?'Delayed check opens '+new Date(row.record.unlockAt).toLocaleString():'Finish a walkthrough, predict a step, submit a correct solution, find a counterexample and pass a variation. A new check opens three days later.'}</p>
  </article>;
}

function Variation({item,index,row,retest,language}) {
  const {requireAccess}=useAccess();
  const problem=getLocalProblem(row.slug);
  const [tests]=useState(()=>adaptationCases(row.slug,item,retest,language));
  const [code,setCode]=useNote(sharedNote(row.slug,(retest?'retest:':'variation:')+index+':'+language),()=>{
    const args=Object.keys(tests[0].input);
    if (language==='JavaScript') return 'function adapt('+args.join(', ')+') {\n  \n}';
    if (language==='Python') return pythonStarter('adapt',args);
    return nativeStarter({...problem,adaptation:{index}},language);
  });
  const [outcome,setOutcome]=useState(null);
  const {busy,error,run}=useRunner();
  function submit() {
    requireAccess('submit',()=>run(async signal=>{
      const result=await runChecks(problem,{language,code},tests,signal,'adapt',index);
      if (signal.aborted) return;
      if (!result.results.length) throw Error(result.diagnostic||result.message||result.status);
      setOutcome(result);
      recordEvent(row.slug,retest?'retest':'variation',result.status==='Accepted',language+' · '+item.title);
    }));
  }
  const failed=outcome?.results.find(r=>!r.passed);
  return <div className="grid gap-5 md:grid-cols-2">
    <div className="min-w-0 space-y-3">
      <h3>{row.problemTitle}</h3>
      {(item.verify||item.followup)&&<p className="muted">{problem.description.replaceAll('`','')}</p>}
      <p>{item.task}</p>
      {retest&&<p className="text-amber-200">{Array.isArray(tests[0].input.data)?'Return an array with one answer per input in the batch, in order.':'Check a fresh batch of examples. Each call is independent.'}</p>}
      <pre className="whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-4 text-sm">{show(tests[0].input)}{'\n'}Return {show(tests[0].expected)}</pre>
      {error&&<p role="alert" className="break-all whitespace-pre-wrap text-rose-300">{error}</p>}
      {outcome&&<div role="status"><p>{outcome.status} · {outcome.results.filter(r=>r.passed).length} / {tests.length} passed</p>
        {failed?<Output result={failed}/>:<Link className="link" to="/studio/master">View mastery progress →</Link>}
      </div>}
    </div>
    <div className="space-y-3">
      <textarea aria-label="Variation code" className="field font-mono" spellCheck={false} value={code} readOnly={busy} rows={12} onChange={e=>{setCode(e.target.value);setOutcome(null);}}/>
      <button className="primary" disabled={busy||!code.trim()} onClick={submit}>{busy?'Checking…':'Check variation'}</button>
    </div>
  </div>;
}
