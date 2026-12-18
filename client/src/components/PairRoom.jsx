import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../config/api';
import { problemBank, getLocalProblem } from '../data/problemBank';
import { languages } from '../../../shared/practice/signatures.mjs';
import CodeEditor from './CodeEditor';

const post = (url, body, signal) =>
  apiFetch('/career/' + url, { method: 'POST', body: JSON.stringify(body), signal });
function Editor({ invite, leave }) {
  const [room, setRoom] = useState();
  const [local, setLocal] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        if (!document.hidden || !room) {
          const data = await post('room', { invite, action: 'read', version: room?.version }, controller.signal);
          if (!data.unchanged) setRoom((current) => (current && current.version >= data.version ? current : data));
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.message);
        if (e.status === 404 || e.status === 401) return;
      }
      if (!controller.signal.aborted) timer = setTimeout(refresh, 3000);
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [invite, room?.version]);
  const code = local?.code ?? room?.code;
  const conflict = local && room.version !== local.version;
  async function act(action) {
    setBusy(true);
    setError('');
    try {
      if (action === 'run') {
        const result = await apiFetch('/practice/' + room.slug + '/run', {
          method: 'POST',
          body: JSON.stringify({ code, language: room.language }),
        });
        setOutput({ code, result });
      } else {
        const data = await post('room', { action, invite, version: room.version, code });
        if (action === 'close') leave();
        else {
          setRoom((current) => (current.version > data.version ? current : data));
          setLocal((current) => (current?.code === code ? null : { ...current, version: data.version }));
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="career-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Shared editor</h2>
        <button
          onClick={() => {
            if (!local || window.confirm('Discard your unpublished changes?')) leave();
          }}
        >
          Leave room
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {room && (
        <>
          <p>
            Share this private invite only with your partner. Anyone signed in with the code can edit until{' '}
            {new Date(room.expiresAt).toLocaleTimeString()}.
          </p>
          <input
            aria-label="Invite code"
            className="w-full font-mono"
            readOnly
            value={invite}
            onFocus={(e) => e.currentTarget.select()}
          />
          <Link to={'/problems/' + room.slug} target="_blank" rel="noreferrer">
            {getLocalProblem(room.slug)?.title} ↗
          </Link>
          <p>{getLocalProblem(room.slug)?.description}</p>
          <div role="status">
            {room.language} · Version {room.version} ·{' '}
            {local ? 'Unpublished changes' : 'Checking for updates every 3 seconds'}
          </div>
          <CodeEditor
            value={code}
            language={room.language}
            height="340px"
            onChange={(value) =>
              setLocal((current) => ({ code: value ?? '', version: current?.version ?? room.version }))
            }
          />
          {conflict && (
            <div className="space-y-3">
              <p role="alert">
                Your partner published a newer version. Compare it below. Your draft is preserved above.
              </p>
              <pre className="overflow-auto">{room.code}</pre>
              <button onClick={() => setLocal(null)}>Use shared version</button> ·{' '}
              <button onClick={() => setLocal({ ...local, version: room.version })}>I merged the changes</button>
            </div>
          )}
          <div className="flex flex-wrap gap-4">
            <button className="career-action" disabled={!local || busy || conflict} onClick={() => act('save')}>
              Publish changes
            </button>
            <button disabled={busy || !code.trim()} onClick={() => act('run')}>
              Run samples
            </button>
            {room.owner && (
              <button
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Close and delete the room for both partners?')) act('close');
                }}
              >
                Close room
              </button>
            )}
          </div>
          {busy && <p role="status">Working…</p>}
          {output?.code === code && (
            <div role="status">
              <strong>{output.result.status}</strong>
              <pre className="whitespace-pre-wrap">{output.result.diagnostic}</pre>
              {output.result.results?.map((r) => (
                <p key={r.case}>
                  Case {r.case} · Expected {JSON.stringify(r.expected)} · Got {JSON.stringify(r.actual) ?? r.error}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
export default function PairRoom() {
  const [invite, setInvite] = useState(null);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('JavaScript');
  const [slug, setSlug] = useState('two-sum');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true);
    try {
      const data = await post('rooms', { slug, language });
      setInvite(data.invite);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (invite) return <Editor invite={invite} leave={() => setInvite(null)} />;
  return (
    <div className="career-card">
      <h2>Practice with a partner</h2>
      <p>
        Start from a blank template. Take turns publishing edits to the shared solution. Rooms expire in two hours.
      </p>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Shared problem" value={slug} onChange={(e) => setSlug(e.target.value)}>
          {problemBank.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
        <select aria-label="Room language" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <button className="career-action" disabled={busy} onClick={create}>
          Create room
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <form
        className="flex flex-wrap gap-3 border-t border-violet-300/15 pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          setInvite(input.trim());
        }}
      >
        <input
          className="flex-1"
          aria-label="Partner invite"
          placeholder="Paste your partner’s invite"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          pattern="[a-f0-9]{36}"
          required
        />
        <button type="submit">Join room →</button>
      </form>
    </div>
  );
}
