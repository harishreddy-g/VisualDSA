import { sharedNote, useNote } from '../studio/notebook';
import { useState } from 'react';
import { CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { readCase } from '../studio/challenges';
import { buildChallenge, scoreTests } from '../studio/testChallenge';
import { runChecks } from '../studio/runner';
import { useRunner } from '../studio/useRunner';

const show = value => (JSON.stringify(value) ?? 'undefined').slice(0,400);

export default function TestChallenge({ problem, attempt, replay }) {
  const [{ seed, bugs }] = useState(() => buildChallenge(problem.slug));
  const [raw, setRaw] = useNote('TestChallengeraw', () => JSON.stringify(seed.input));
  const [suite, setSuite] = useNote(sharedNote(problem.slug,'suite'), []);
  const [results, setResults] = useState(null);
  const [message, setMessage] = useState('');
  const { run, busy, error, clearError } = useRunner();
  const hits = scoreTests(bugs, suite);
  const caught = hits.filter(Boolean).length;

  function update(next) {
    setSuite(next);
    setResults(null);
    setMessage('');
    clearError();
  }
  function addTest(event) {
    event.preventDefault();
    const test = readCase(problem.slug, raw);
    if (test.error) return setMessage(test.error);
    if ([seed, ...suite].some(t => JSON.stringify(t.input) === JSON.stringify(test.input)))
      return setMessage('Change the example to try a new input.');
    const next = [...suite, test];
    if (JSON.stringify(next).length > 18000) return setMessage('Use smaller cases or remove a test.');
    update(next);
    const extra = scoreTests(bugs, next).filter(Boolean).length - caught;
    setMessage(extra ? 'Caught ' + extra + (extra === 1 ? ' new bug.' : ' new bugs.') : 'No new bug found. Try a different edge case.');
  }
  function checkSolution() {
    run(async signal => {
      const checked = await runChecks(problem, attempt, suite, signal);
      if (!checked.results?.length) throw Error(checked.diagnostic || checked.message || 'No tests returned.');
      if (!signal.aborted) setResults(checked.results);
    });
  }

  return <div className="space-y-4">
    <div>
      <h3>Can your tests catch every bug?</h3>
      <p className="muted">These hidden, faulty versions all pass the starting example. Write inputs that expose them, then try your tests on your own {attempt.language} code.</p>
    </div>
    <div className="lab-box">
      <p className="font-semibold" role="status">{caught} of {bugs.length} bugs caught{caught === bugs.length ? ' · Challenge complete' : ''}</p>
      {bugs.map((bug,i) => {
        const hit = hits[i];
        return <details key={i}>
          <summary>{hit ? <CheckCircle2 size={16} className="inline text-emerald-300" /> : <Circle size={16} className="inline" />} Bug {i+1} · {hit ? 'Caught by test ' + (hit.index + 1) : 'Show hint'}</summary>
          <p>{bug.hint}</p>
          {hit && <p>Expected <code>{show(suite[hit.index].expected)}</code> · Faulty result <code>{show(hit.actual)}</code></p>}
        </details>;
      })}
    </div>
    <form className="space-y-2" onSubmit={addTest}>
      <label>Edit the input in JSON
        <textarea className="field font-mono" maxLength={3000} rows={2} value={raw} onChange={e => { setRaw(e.target.value); setMessage(''); }} />
      </label>
      <div className="lab-actions">
        <button className="primary" disabled={busy || suite.length >= 12}>Add test</button>
        <button type="button" onClick={() => { setRaw(JSON.stringify(seed.input)); setMessage(''); }}>Starting example</button>
        <span className="muted">{suite.length} / 12 tests</span>
      </div>
      <p role="status" className="text-cyan-200">{message}</p>
    </form>
    {suite.length > 0 && <>
      <div className="lab-actions">
        <button disabled={busy || attempt.status === 'Compile Error'} onClick={checkSolution}>{busy ? 'Checking…' : 'Run tests on my code'}</button>
        {results && <p role="status">{results.filter(r => r.passed).length} passed · {results.filter(r => !r.passed).length} failed · {suite.length - results.length} untested</p>}
      </div>
      {attempt.status === 'Compile Error' && <p className="muted">Fix the compiler error to run your code.</p>}
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      {suite.map((test, i) => {
        const row = results?.find(r => r.case === i + 1);
        return <div className="lab-box" key={JSON.stringify(test.input)}>
          <p>Test {i+1} · <code>{show(test.input)}</code></p>
          <p>Expected <code>{show(test.expected)}</code>
            {row && <span className={row.passed ? 'text-emerald-300' : 'text-amber-200'}> · Your code {row.passed ? 'passed' : 'returned ' + (row.error || show(row.actual))}</span>}
          </p>
          <div className="lab-actions">
            <button disabled={busy || attempt.status === 'Compile Error'} onClick={() => replay(test)}>Open in debugger</button>
            <button disabled={busy} aria-label={'Remove test ' + (i + 1)} onClick={() => update(suite.filter(item => item !== test))}><Trash2 size={15} /></button>
          </div>
        </div>;
      })}
    </>}
  </div>;
}
