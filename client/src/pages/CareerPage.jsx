import { useEffect, useState } from 'react';
import { Link, NavLink, useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../config/api';
import { useAccess } from '../context/AccessContext';
import { getLocalProblem, problemBank } from '../data/problemBank';
import { progressRows } from '../studio/progress';
import { learningPlan } from '../studio/plan';
import { readSaved } from '../utils/learningProgress';
import { owner, clearNotebook } from '../studio/notebook';
import PairRoom from '../components/PairRoom';
import Study from '../components/Study';

const modes = { plan: 'My plan', mock: 'Interview', room: 'Pair coding', contest: 'Weekly contest' };
const sets = {
  Amazon: {
    topic: 'Order processing and delivery',
    slugs: ['two-sum', 'dispatch', 'join-ropes', 'bundles-boat-pairs'],
  },
  Google: {
    topic: 'Search and graph reasoning',
    slugs: ['binary-search', 'cycle-nodes', 'jump-cost', 'segments-rising-path'],
  },
  Microsoft: {
    topic: 'Data structures and streams',
    slugs: ['valid-parentheses', 'merge-two-sorted-lists', 'running-median', 'bundles-xor-fold'],
  },
  Meta: {
    topic: 'Social data and connections',
    slugs: ['valid-palindrome', 'number-of-islands', 'orbit', 'segments-bit-load'],
  },
};
function Plan() {
  const { token } = useAccess();
  const [recent, setRecent] = useState([]);
  const [status, setStatus] = useState(token ? 'Loading submissions…' : 'Sign in to include online submissions.');
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((x) => x + 1);
    window.addEventListener('studio-progress', update);
    const controller = new AbortController();
    if (token)
      apiFetch('/career/readiness', { signal: controller.signal })
        .then((data) => {
          setRecent(data);
          setStatus('');
        })
        .catch(() => setStatus('Online results unavailable. Showing saved practice.'));
    return () => {
      controller.abort();
      window.removeEventListener('studio-progress', update);
    };
  }, [token]);
  const rows = progressRows();
  const { queue, weak } = learningPlan(rows, recent);
  const solved = recent.filter((x) => x.accepted);
  const count = recent.reduce((n, x) => n + x.attempts, 0);
  const attempts = recent.reduce((n, x) => n + x.accepted, 0);
  const [paused, setPaused] = useState(localStorage.getItem('pause:' + owner()) === '1');
  const [message, setMessage] = useState('');
  return (
    <>
      <div className="career-card">
        <h2>What to practice next</h2>
        <p>
          Learn and visualize, then solve and submit. Debug a missed case or explain a passing solution. Review it
          again to check mastery.
        </p>
        {weak.length > 0 && (
          <p className="text-amber-200">
            Focus on {weak.slice(0, 2).join(' and ')} based on missed checks and reviews.
          </p>
        )}
        {queue.map((item, i) => (
          <Link className="career-row" key={item.slug} to={item.url}>
            <span>
              <strong>
                {i + 1}. {getLocalProblem(item.slug)?.title}
              </strong>
              <small>{item.reason}</small>
            </span>
            <b>{item.label} →</b>
          </Link>
        ))}
        {!queue.length && <Link to="/career/mock">Try a timed interview →</Link>}
      </div>
      <div className="career-card">
        <h2>Interview readiness</h2>
        <p>
          Last 30 days of online submissions ·{' '}
          {status || [...new Set(recent.flatMap((x) => x.languages))].join(', ') || 'No submissions yet'}
        </p>
        <div className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-4">
          {[
            [solved.length, 'solved'],
            [count ? Math.round((attempts / count) * 100) + '%' : '—', 'accepted attempts'],
            [solved.filter((x) => getLocalProblem(x.slug)?.difficulty === 'Hard').length, 'hard solved'],
            [rows.filter((x) => x.record.mastered).length, 'mastered all time'],
          ].map(([n, label]) => (
            <div className="rounded-xl bg-violet-400/10 p-4" key={label}>
              <strong className="text-2xl">{n}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <p>
          {!count
            ? 'Submit your first solution to start measuring accuracy.'
            : solved.length < recent.length
              ? 'Revisit open problems before your next timed round.'
              : 'Try a new problem without hints and explain the tradeoffs.'}
        </p>
        <Link to="/career/mock">Start interview practice →</Link>
      </div>
      {token && (
        <details className="career-card">
          <summary>Saved work on this device</summary>
          <p>
            Lab replays, revisions, tests, feedback, custom inputs and interview responses stay in this browser for
            up to 30 days or 100 recent entries. Run the same code to reopen its lab. Drafts and submission history
            are separate.
          </p>
          <label>
            <input
              type="checkbox"
              checked={!paused}
              onChange={() => {
                localStorage.setItem('pause:' + owner(), paused ? '0' : '1');
                setPaused(!paused);
              }}
            />{' '}
            Remember practice work on this device
          </label>
          <button
            className="block py-2 text-rose-200"
            onClick={() => {
              if (window.confirm('Remove all saved practice notes for this account on this device?')) {
                clearNotebook();
                setMessage('Saved notes cleared.');
              }
            }}
          >
            Clear practice notes
          </button>
          <span role="status">{message}</span>
        </details>
      )}
    </>
  );
}
function Interview() {
  const [company, setCompany] = useState('Amazon');
  const [difficulty, setDifficulty] = useState('Medium');
  const [slug, setSlug] = useState('');
  const navigate = useNavigate();
  const { requireAccess } = useAccess();
  function start(mock) {
    const options = problemBank.filter((p) => p.difficulty === difficulty);
    const selected = slug || options[Math.floor(Math.random() * options.length)].slug;
    const path = '/problems/' + selected + '?blind=1' + (mock ? '&mock=1' : '');
    if (mock) requireAccess('career', () => navigate(path));
    else navigate(path);
  }
  return (
    <>
      <div className="career-card">
        <h2>Practice under interview conditions</h2>
        <p>
          Blind mode hides the title, topic, difficulty and hints. The 30-minute mock adds four questions with AI
          feedback or an offline self-check.
        </p>
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Interview difficulty"
            value={difficulty}
            disabled={!!slug}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            {['Easy', 'Medium', 'Hard'].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select aria-label="Interview problem" value={slug} onChange={(e) => setSlug(e.target.value)}>
            <option value="">Surprise me</option>
            {problemBank.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-4">
          <button className="career-action" onClick={() => start(true)}>
            Start mock interview
          </button>
          <button onClick={() => start(false)}>Practice blind →</button>
        </div>
      </div>
      <div className="career-card">
        <h2>Company practice sets</h2>
        <p>
          Independent themed simulations. These exercises are original practice material and carry no company
          endorsement or interview-frequency claims.
        </p>
        <select aria-label="Company" value={company} onChange={(e) => setCompany(e.target.value)}>
          {Object.keys(sets).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <p>{sets[company].topic}</p>
        {sets[company].slugs.map((id) => (
          <Link className="career-row" key={id} to={'/problems/' + id + '?blind=1'}>
            {getLocalProblem(id)?.title}
            <b>Try blind →</b>
          </Link>
        ))}
      </div>
    </>
  );
}
function Contest() {
  const [data, setData] = useState();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load(action = 'read') {
    setBusy(true);
    setError('');
    try {
      setData(await apiFetch('/career/contest', { method: 'POST', body: JSON.stringify({ action }) }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="career-card">
      <h2>Weekly challenge</h2>
      <p>
        Join to appear under a random alias. Each distinct online acceptance after joining earns one point. Ties
        share a rank. Leaving removes your entry and score.
      </p>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <p>
            Ends {new Date(data.end).toLocaleString()} · {data.solved.length} / 3 solved
          </p>
          <button
            className="career-action"
            disabled={busy}
            onClick={() => {
              if (!data.joined || window.confirm('Leave and reset your contest score?'))
                load(data.joined ? 'leave' : 'join');
            }}
          >
            {data.joined ? 'Leave contest' : 'Join this week'}
          </button>
          {data.slugs.map((slug) => (
            <Link className="career-row" key={slug} to={'/problems/' + slug + '?contest=1'}>
              {getLocalProblem(slug)?.title}
              <b>{data.solved.includes(slug) ? 'Solved ✓' : getLocalProblem(slug)?.difficulty + ' →'}</b>
            </Link>
          ))}
          <h2>Leaderboard</h2>
          {!data.board.length && <p>No entries yet.</p>}
          {data.board.map((e) => (
            <div key={e.alias} className="career-row">
              <strong>
                #{e.rank} · {e.alias}
                {e.me ? ' (you)' : ''}
              </strong>
              <span>{e.score} / 3</span>
            </div>
          ))}
        </>
      )}
      <button disabled={busy} onClick={() => load()}>
        {busy ? 'Refreshing…' : 'Refresh standings'}
      </button>
    </div>
  );
}
export default function CareerPage() {
  const { mode = 'plan' } = useParams();
  const { token, requireAccess } = useAccess();
  const locked = ['room', 'contest', 'study'].includes(mode) && !token;
  return (
    <section className="career mx-auto max-w-4xl space-y-5 pb-12">
      <h1 className="text-3xl font-bold">Interview prep</h1>
      <nav className="flex flex-wrap gap-2" aria-label="Interview prep">
        {Object.entries(modes).map(([key, label]) => (
          <NavLink key={key} to={'/career/' + key} className={key === mode ? 'selected' : ''}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-5" key={owner()}>
        {locked ? (
          <button className="career-action" onClick={() => requireAccess('career', () => {})}>
            Sign in or create an account
          </button>
        ) : mode === 'mock' ? (
          <Interview />
        ) : mode === 'room' ? (
          <PairRoom />
        ) : mode === 'contest' ? (
          <Contest />
        ) : mode === 'study' ? (
          <Study />
        ) : (
          <Plan />
        )}
      </div>
      {mode !== 'study' && (
        <Link className="inline-block text-sm" to="/career/study">
          Help test VisualDSA · Optional student study →
        </Link>
      )}
    </section>
  );
}
