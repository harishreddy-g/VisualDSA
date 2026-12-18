import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../config/api';
import { readSaved } from '../utils/learningProgress';
import { currentStudy, updateStudy, tasks, studyResponse } from '../studio/study';
import { useAccess } from '../context/AccessContext';

export function StudyProgress() {
  const { token } = useAccess();
  const [session, setSession] = useState(currentStudy);
  useEffect(() => {
    const refresh = () => setSession(currentStudy());
    window.addEventListener('study-progress', refresh);
    refresh();
    return () => window.removeEventListener('study-progress', refresh);
  }, [token]);
  return token && session ? (
    <Link className="block rounded-lg bg-violet-950 p-2 text-center text-violet-100" to="/career/study">
      Student study · {session.completed.length} of 3 · Return or stop →
    </Link>
  ) : null;
}
function Operations() {
  const [report, setReport] = useState();
  const [error, setError] = useState('');
  const [busy,setBusy]=useState(false);
  async function refresh() {
    if (busy) return;
    setBusy(true);
    try {
      const [ops, study] = await Promise.all([apiFetch('/admin/metrics'), apiFetch('/career/study')]);
      setReport({ ops, study });
      setError('');
    } catch (e) {
      setReport(null);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="career-card" onToggle={event=>{if(event.currentTarget.open&&!report)refresh();}}>
      <summary>Admin · Service health and study results</summary>
      <button disabled={busy} onClick={refresh}>{busy?'Refreshing…':'Refresh metrics'}</button>
      {error && <p role="alert">{error}</p>}
      {report && (
        <>
          <p>
            {report.ops.requests} requests · {report.ops.failures} errors · {report.ops.throttled} throttled
          </p>
          {['ai', 'runner'].map((k) => (
            <p key={k}>
              {k.toUpperCase()} · {report.ops.used[k]} / {report.ops.limits[k]} calls today ·{' '}
              {report.ops[k + 'Failures']} failures since startup
            </p>
          ))}
          <p>Since {new Date(report.ops.started).toLocaleString()} · Peak concurrency {report.ops.peak}</p>
          <details>
            <summary>Request times and recent errors</summary>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {report.ops.latency.map(({upToMs,count},i,buckets)=>(
                <div className="rounded-lg bg-violet-400/10 p-3" key={upToMs}>
                  <dt>{upToMs==='above'?'Over 10 s':(i?buckets[i-1].upToMs+'–':'Up to ')+upToMs+' ms'}</dt>
                  <dd>{count} requests</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-3 text-sm">
              {report.ops.incidents.map((event,index)=><li key={index}>
                {new Date(event.at).toLocaleString()} · {event.status} · {event.method} {event.route}
              </li>)}
            </ul>
            {!report.ops.incidents.length&&<p>No recent errors.</p>}
          </details>
          <h2>Student feedback</h2>
          <p>{report.study.responses} responses in the past 30 days</p>
          {report.study.completed ? <div className="space-y-3">
            <p>Average ease {report.study.rating} / 5 · Average time {report.study.seconds} seconds</p>
            {Object.entries(report.study.completed).map(([task,count])=>(
              <label key={task} className="block">
                {tasks[task]} · {count} of {report.study.responses}
                <progress value={count} max={report.study.responses} className="block w-full accent-violet-400" />
              </label>
            ))}
            <h3>Where students got stuck</h3>
            <ul>{Object.entries(report.study.friction).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
              .map(([issue,count])=><li className="capitalize" key={issue}>{issue} · {count}</li>)}</ul>
          </div> : <p>Aggregate results appear from five participants.</p>}
        </>
      )}
    </details>
  );
}
export default function Study() {
  const [session, setSession] = useState(currentStudy);
  const [status, setStatus] = useState('');
  const [rating, setRating] = useState('');
  const [friction, setFriction] = useState('none');
  const [busy, setBusy] = useState(false);
  function update(next) {
    if (!updateStudy(next)) {
      setStatus('Browser storage is unavailable. Please allow session storage to use the study.');
      return;
    }
    setSession(next);
    setRating('');
    setFriction('none');
  }
  async function send(remove) {
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch(
        '/career/study',
        remove
          ? { method: 'DELETE' }
          : {
              method: 'POST',
              body: JSON.stringify(studyResponse(session, rating, friction)),
            },
      );
      setStatus(remove ? 'Your response was removed.' : 'Thank you. Your response was saved.');
      update(null);
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {readSaved('user', {})?.role === 'admin' && <Operations />}
      <div className="career-card">
        <h2>Help us test the practice flow</h2>
        <p>
          Participation is optional. Starting records three task completions and elapsed time in this tab. You
          decide whether to submit, even if you get stuck. The study collects no code or typed answers.
        </p>
        <p>
          Sending shares the completed tasks, time (up to one hour), rating and difficulty area linked to your
          account for 30 days. It replaces your previous response. Admins see aggregated results.
        </p>
        {Object.entries(tasks).map(([id, label]) => (
          <p key={id}>
            {session?.completed.includes(id) ? '✓ Done · ' : ''}
            {label}
          </p>
        ))}
        {session ? (
          <div className="space-y-4">
            <p>
              <Link to="/problems/two-sum">Open Two Sum →</Link> · <Link to="/studio/review">Find reviews →</Link>
            </p>
            <label className="block">
              How easy was the experience?{' '}
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value="">Choose</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                    {n === 1 ? ' · difficult' : n === 5 ? ' · easy' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Where did you get stuck?{' '}
              <select value={friction} onChange={(e) => setFriction(e.target.value)}>
                {['none', 'navigation', 'editor', 'results', 'replay', 'review', 'other'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <button className="career-action" disabled={busy || !rating} onClick={() => send(false)}>
              Agree & send results
            </button>
            <button className="ml-3" disabled={busy} onClick={() => update(null)}>
              Stop without sending
            </button>
          </div>
        ) : (
          <button
            className="career-action"
            onClick={() => {
              setStatus('');
              update({ start: Date.now(), completed: [] });
            }}
          >
            Start optional study
          </button>
        )}
        <button className="block text-rose-200" disabled={busy} onClick={() => send(true)}>
          Delete my submitted response
        </button>
        <p role="status">{status}</p>
      </div>
    </>
  );
}
