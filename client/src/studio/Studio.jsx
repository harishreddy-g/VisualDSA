import { completeStudyTask } from './study';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Circle, Brain, ScanSearch, GraduationCap } from 'lucide-react';
import { loadStudio, progressRows, recordEvent, recurringMistakes, reviewQueue, skills, stages, studioStatus } from './progress';
import { DebugPractice, ChangePractice, GuidedExample } from './Practice';
import { puzzles, practiceCases } from './challenges';
import { RealLab, CostLab } from './Labs';
import { getLocalProblem } from '../data/problemBank';

const pages = [
  ['overview', 'Overview'], ['learn','Walkthrough'], ['diagnose', 'Diagnosis'],
  ['break', 'Break my algorithm'], ['change', 'Variations'], ['review', 'Mistake memory'],
  ['master', 'Mastery'], ['lab', 'Real-world lab'], ['cost', 'Cost simulator'],
];

function Overview({ row, queue, rows }) {
  const ready = rows.filter(r => r.ready);
  const due = queue.filter(q => q.dueNow);
  const cards = [
    ['Understand', Brain, 'Pause a walkthrough, predict what changes and test your intuition in a working simulation.', [
      ['Predict before playing', row.path], ['Explore 10 real-world simulations', '/studio/lab'], ['Compare algorithm costs', '/studio/cost']]],
    ['Diagnose', ScanSearch, 'Trace your code or find an input that exposes a faulty implementation.', [
      ['Visual mistake diagnosis', '/studio/diagnose/' + row.slug], ['Break my algorithm', '/studio/break/' + row.slug], ['Personal mistake memory', '/studio/review/'+row.slug]]],
    ['Master', GraduationCap, 'Solve a variation, then come back after three days for an independent coding check.', [
      ['Change the problem', '/studio/change/' + row.slug], ['Review your five milestones', '/studio/master'], ['Practice ' + row.problemTitle, '/problems/' + row.slug]]],
  ];
  return <>
    {(due.length > 0 || ready.length > 0) && <div className="panel flex flex-wrap items-center gap-4">
      <h2>Ready today</h2>
      {due.length > 0 && <Link className="link" to={'/studio/review/' + due[0].slug}>{due.length} review{due.length === 1 ? '' : 's'} due →</Link>}
      {ready.map(r => <Link className="link" to={'/studio/change/' + r.slug} key={r.slug}>{r.problemTitle} mastery check →</Link>)}
    </div>}
    <div className="grid gap-4 lg:grid-cols-3">
      {cards.map(([title, Icon, description, links], i) => <article key={title} className="panel flex flex-col gap-4">
        <div className="flex items-center justify-between"><Icon size={28} className={['text-cyan-300','text-amber-300','text-violet-300'][i]} /><span className="font-mono text-slate-500">0{i+1}</span></div>
        <h2>{title}</h2>
        <p className="muted mb-2 grow">{description}</p>
        <div className="divide-y divide-slate-800">{links.map(([text, path]) => <Link className="flex items-center justify-between gap-3 py-3 text-sm font-semibold text-slate-200 hover:text-cyan-200" key={text} to={path}>{text}<ArrowRight size={16} /></Link>)}</div>
      </article>)}
    </div>
  </>;
}

function Mastery({ rows }) {
  const [query,setQuery]=useState('');
  const [limit,setLimit]=useState(15);
  const filtered=rows.filter(r=>r.problemTitle.toLowerCase().includes(query.trim().toLowerCase()));

  return <article className="panel space-y-5">
    <h2>Prove that you understand</h2>
    <p className="muted">Choose the next step beside any problem. Complete the four milestones and a variation to unlock a fresh check three days later.</p>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {stages.map((stage,i) => <div key={stage} className="rounded-lg bg-slate-950 p-3"><p className="muted">{stage}</p><strong className="text-2xl">{rows.filter(r => r.flags[i]).length}</strong> <span className="muted">/ {rows.length}</span></div>)}
    </div>
    <input type="search" aria-label="Search mastery" className="field" placeholder="Find a problem" value={query} onChange={e=>{setQuery(e.target.value);setLimit(15);}}/>
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="text-slate-400"><tr>{['Problem', ...stages, 'Next step'].map(t => <th key={t} className="p-3">{t}</th>)}</tr></thead>
        <tbody>{filtered.slice(0,limit).map(r => <tr className="border-t border-slate-800" key={r.slug}>
          <th className="py-3 pr-3"><Link to={r.path}>{r.problemTitle}</Link></th>
          {r.flags.map((flag,i) => <td key={i} className="p-3">{flag ? <Check className="text-emerald-300" size={18} aria-label="Complete" /> : <Circle className="text-slate-600" size={14} aria-label="Incomplete" />}</td>)}
          <td><Link className="link" to={r.nextPath}>{r.record.mastered ? 'Revisit' : r.ready ? 'Take check' : r.record.unlockAt ? 'Check on ' + new Date(r.record.unlockAt).toLocaleDateString() : ['Trace', 'Predict', 'Solve', 'Debug', 'Adapt'][r.flags.indexOf(false)]} →</Link></td>
        </tr>)}</tbody>
      </table>
    </div>
    {!filtered.length && <p>No matching problems.</p>}
    {filtered.length>limit && <button onClick={()=>setLimit(limit+15)}>Show more problems</button>}
  </article>;
}

function ReviewDrill({ row }) {
  const { slug, record } = row;
  const [cases] = useState(() => {
    const pool = practiceCases(slug);
    const offset = (record.reviews || 0) % pool.length;
    return pool.slice(offset).concat(pool.slice(0, offset)).slice(0,3);
  });
  const [index,setIndex] = useState(0);
  const [answer,setAnswer] = useState('');
  const [feedback,setFeedback] = useState('');
  const test = cases[index];
  function check(e) {
    e.preventDefault();
    let parsed;
    try { parsed = JSON.parse(answer); } catch { setFeedback('Use JSON, for example true, 2 or [1,2].'); return; }
    const matches = JSON.stringify(parsed) === JSON.stringify(test.expected) ||
      (slug === 'two-sum' && JSON.stringify(parsed) === JSON.stringify([...test.expected].reverse()));
    if (!matches) {
      recordEvent(slug, 'review', false, 'Output prediction · ' + (skills[slug] || row.pattern));
      setFeedback('Recheck your answer. ' + (puzzles[slug]?.[3] || getLocalProblem(slug).hints?.[0] || 'Trace each step on the sample input.'));
      return;
    }
    if (index === cases.length - 1) recordEvent(slug, 'review', true, 'Completed ' + cases.length + ' predictions');
    setFeedback('Correct.'); setIndex(index+1); setAnswer('');
  }
  return <article className="panel space-y-4">
    <h2>{row.problemTitle} · {skills[slug] || row.pattern}</h2>
    {test ? <>
      <p className="muted">{getLocalProblem(slug).description.replaceAll('`','')}</p>
      <p>Predict the output · {index+1} / {cases.length}</p>
      <pre className="whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-4 text-cyan-100">{JSON.stringify(test.input)}</pre>
      <form className="flex flex-wrap gap-2" onSubmit={check}><input required className="field !w-60" aria-label="Predicted output" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Output in JSON" /><button className="primary">Check prediction</button></form>
      <p role="status">{feedback}</p>
    </> : <p className="text-emerald-300" role="status">Review complete. {record.due && 'Next scheduled review on ' + new Date(record.due).toLocaleDateString() + '.'}</p>}
    <Link to={row.path} className="link">Revisit the visualization →</Link>
  </article>;
}

function Memory({ queue, row }) {
  const groups = recurringMistakes(queue);
  return <>
    <article className="panel space-y-3">
      <h2>Personal mistake memory</h2>
      <p className="muted">Review the lessons behind missed predictions and failed checks. Passing a due review schedules another in 1, 3, 7 or 14 days. A new miss brings it back today.</p>
      {!queue.length && <p>No mistakes recorded yet. Start a review below or try a prediction in any guided lesson.</p>}
      {!!groups.length && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map(group => <Link key={group.name} className="rounded-lg border border-slate-800 bg-slate-950 p-4 hover:border-cyan-400/60" to={'/studio/review/' + group.slug}>
          <h3>{group.name}</h3>
          <p className="muted">{group.count} {group.count === 1 ? 'miss' : 'misses'} across {group.problems} {group.problems === 1 ? 'problem' : 'problems'}</p>
          <span className={'text-sm ' + (group.due ? 'text-amber-200' : 'text-emerald-300')}>{group.due ? group.due + ' due for review →' : 'Reviewed'}</span>
        </Link>)}
      </div>}
      <div className="max-h-64 overflow-y-auto">{queue.map(q => <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 py-3" key={q.slug}>
        <div className="min-w-0"><h3>{getLocalProblem(q.slug).title} · {q.errors} {q.errors === 1 ? 'miss' : 'misses'}</h3>
          <p className="muted break-words">{q.lastError.category || q.lastError.type} · {q.lastError.detail}</p>
          <details className="mt-1 text-sm text-slate-400"><summary>Recent activity</summary>{q.journal.map((event,i) => <p key={i} className="break-words py-1">{new Date(event.at).toLocaleDateString()} · {event.type} · {event.passed ? 'Passed' : 'Missed'} · {event.detail}</p>)}</details>
        </div>
        <Link className="link" to={'/studio/review/' + q.slug}>{q.dueNow ? 'Review now' : 'Next ' + new Date(q.due).toLocaleDateString()} →</Link>
      </div>)}</div>
    </article>
    <ReviewDrill key={row.slug} row={row} />
  </>;
}

export default function Studio() {
  const { mode = 'overview', slug } = useParams();
  useEffect(()=>{if(mode==='review'&&slug)completeStudyTask('review');},[mode,slug]);
  const navigate = useNavigate();
  const [,refresh] = useState(0);
  const rows = progressRows();
  const data = loadStudio();
  const queue = reviewQueue(data).filter(q => getLocalProblem(q.slug));
  const selected = slug || (mode === 'review' && queue[0]?.slug) || 'binary-search';
  const choices = rows;
  const row = choices.find(r => r.slug === selected);
  useEffect(() => {
    const update = () => refresh(n => n + 1);
    window.addEventListener('studio-progress',update);
    window.addEventListener('storage',update);
    window.addEventListener('focus',update);
    const interval = setInterval(update, 60000);
    return () => {
      window.removeEventListener('studio-progress',update);
      window.removeEventListener('storage',update);
      window.removeEventListener('focus',update);
      clearInterval(interval);
    };
  },[]);
  if (!row || !pages.some(([name]) => name === mode)) return <Navigate replace to="/studio" />;
  if (mode === 'review' && !slug) return <Navigate replace to={'/studio/review/' + selected} />;
  if (mode==='learn' && puzzles[row.slug]) return <Navigate replace to={row.path} />;
  const path = name => name==='learn' ? row.path : '/studio/' + name + '/' + row.slug;
  return <section className="studio space-y-5 pb-14">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {mode==='overview' ? <p className="eyebrow">Understand · Diagnose · Master</p> :
          <Link className="text-sm text-cyan-200" to={path('overview')}>← All practice tools</Link>}
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Practice studio</h1>
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap items-end gap-3">
        {mode!=='overview'&&<label className="w-full text-sm text-slate-300 sm:w-52">Practice tool
          <select className="field mt-1" value={mode} onChange={e=>navigate(path(e.target.value))}>
            {pages.map(([name,title])=><option key={name} value={name}>{title}</option>)}
          </select>
        </label>}
        {!['lab','cost','master'].includes(mode) && <label className="w-full min-w-0 text-sm text-slate-300 sm:w-80">Practice problem
          <select className="field mt-1" value={selected} onChange={e=>navigate('/studio/'+mode+'/'+e.target.value)}>
            {choices.map(r=><option value={r.slug} key={r.slug}>{r.problemTitle}</option>)}
          </select>
        </label>}
      </div>
    </header>
    {mode === 'learn' && <GuidedExample key={selected} row={row} />}
    {mode === 'overview' && <Overview row={row} queue={queue} rows={rows} />}
    {mode === 'master' && <Mastery rows={rows} />}
    {mode === 'review' && <Memory queue={queue} row={row} />}
    {mode === 'change' && <ChangePractice key={selected} row={row} />}
    {['break', 'diagnose'].includes(mode) && <DebugPractice key={mode+selected} row={row} puzzle={mode === 'break'} />}
    {mode === 'cost' && <CostLab />}
    {mode === 'lab' && <RealLab />}
    <p className="muted">{studioStatus()}</p>
  </section>;
}
