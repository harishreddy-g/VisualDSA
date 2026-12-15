import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Mail, RefreshCw } from 'lucide-react';
import { contactTopics } from '../../../shared/contact.mjs';
import { useAccess } from '../context/AccessContext';
import { apiFetch } from '../config/api';
import './info.css';

export default function SupportInbox() {
  const { token } = useAccess();
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const refresh = () => setVersion(value => value + 1);

  useEffect(() => {
    setResult(null);
    setError('');
    if (!token) return;
    const request = new AbortController();
    apiFetch('/admin/contact?status=' + status + '&page=' + page, { signal: request.signal })
      .then(data => {
        if (request.signal.aborted) return;
        if (!data.messages.length && page > 1) setPage(page - 1);
        else setResult(data);
      })
      .catch(err => { if (!request.signal.aborted) setError(err.message); });
    return () => request.abort();
  }, [token, status, page, version]);

  async function changeStatus(id) {
    setUpdating(true);
    setError('');
    try {
      await apiFetch('/admin/contact/' + id, {
        method: 'PATCH', body: JSON.stringify({ status: status === 'open' ? 'resolved' : 'open' }),
      });
      refresh();
    } catch (err) {
      if (err.status === 403) setResult(null);
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="info-page info-narrow space-y-6">
      <p className="info-kicker"><Inbox size={16} /> Admin</p>
      <h1>Support inbox</h1>
      {!token ? <Link to="/auth" className="info-link">Sign in with an admin account</Link> : <>
        <div className="flex flex-wrap gap-3">
          {['open', 'resolved'].map(value => (
            <button className="info-secondary capitalize" disabled={updating} key={value} aria-pressed={status === value}
              onClick={() => { setStatus(value); setPage(1); }}>{value}</button>
          ))}
          <button className="info-link ml-auto" disabled={updating} onClick={refresh}><RefreshCw size={15} /> Refresh</button>
        </div>
        {error && <p role="alert" className="text-rose-300">{error}</p>}
        {!error && !result && <p role="status">Loading messages…</p>}
        {result && <>
          {!result.messages.length && <p role="status">No {status} messages.</p>}
          {result.messages.map(item => (
            <article className="info-panel space-y-4" key={item._id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>{contactTopics[item.topic]}</h2>
                <span className="text-xs text-slate-400">#{item.reference} · {new Date(item.createdAt).toLocaleString()}</span>
              </div>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{item.message}</p>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <a className="info-link min-w-0 [overflow-wrap:anywhere]" href={'mailto:' + encodeURIComponent(item.email).replace('%40', '@') + '?subject=VisualDSA%20' + item.reference}>
                  <Mail className="shrink-0" size={16} />{item.email}
                </a>
                <button className="info-secondary" disabled={updating} onClick={() => changeStatus(item._id)}>
                  {status === 'open' ? 'Mark resolved' : 'Reopen'}
                </button>
              </div>
            </article>
          ))}
          {(page > 1 || result.hasMore) && <nav aria-label="Support messages" className="flex items-center justify-between">
            <button className="info-secondary" disabled={updating || page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}</span>
            <button className="info-secondary" disabled={updating || !result.hasMore} onClick={() => setPage(page + 1)}>Next</button>
          </nav>}
        </>}
      </>}
    </section>
  );
}
