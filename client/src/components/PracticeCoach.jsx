import { useNote } from '../studio/notebook';
import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { apiFetch } from '../config/api';
import { useAccess } from '../context/AccessContext';
import { compareChecks, explanationChecks, studyGuide } from '../studio/coach';
import { runChecks } from '../studio/runner';
import { useRunner } from '../studio/useRunner';

function useCoach(problem, attempt) {
  const { requireAccess } = useAccess();
  const runner = useRunner();
  const request = (fields, receive) => requireAccess('assistant', () => runner.run(async signal => {
    const result = await apiFetch('/ai/practice/' + problem.slug, {
      method: 'POST', signal,
      body: JSON.stringify({ language: attempt.language, status: attempt.status, code: attempt.code, ...fields }),
    });
    if (result.source !== 'gemini') throw Error('Live feedback is unavailable. Use the local guide below.');
    if (!signal.aborted) receive(result);
  }));
  return { ...runner, request };
}

function Sample({ guide }) {
  return <div className="lab-box">
    <p className="font-semibold">Try explaining this case</p>
    <p><code>{JSON.stringify(guide.sample.input)}</code> → <code>{JSON.stringify(guide.sample.expected)}</code></p>
    <p className="muted">{guide.prompt}</p>
  </div>;
}

export function TeachBack({ problem, attempt, cases }) {
  const [text, setText] = useNote('PracticeCoachtext', '');
  const [review, setReview] = useNote('PracticeCoachreview', null);
  const { busy, error, request, clearError } = useCoach(problem, attempt);
  const guide = studyGuide(problem, cases);
  const checks = explanationChecks(text, problem);
  return <div className="space-y-4">
    <div>
      <h3>Teach your approach</h3>
      <p className="muted">Imagine a classmate is reading your {attempt.language} solution for the first time. What do you keep track of, and why does it work?</p>
    </div>
    <details><summary>View my code</summary><pre>{attempt.code}</pre></details>
    <Sample guide={guide} />
    <label>Your explanation
      <textarea className="field" rows={5} value={text} maxLength={3000} disabled={busy}
        placeholder="I chose this approach because…"
        onChange={e => { setText(e.target.value); setReview(null); clearError(); }} />
    </label>
    <details open={!!error || undefined}>
      <summary>Local writing checklist · {checks.filter(([done]) => done).length} of {checks.length} topics mentioned</summary>
      <p className="muted">Keyword hints only. Check the reasoning yourself.</p>
      {checks.map(([done, tip]) => <p key={tip} className={done ? 'text-emerald-300' : ''}>{done ? '✓' : '○'} {tip}</p>)}
    </details>
    <button className="primary" disabled={busy || text.trim().length < 20}
      onClick={() => request({ mode: 'teach', explanation: text }, setReview)}>
      <Sparkles size={16} />{busy ? 'Reading your explanation…' : 'Get AI feedback'}
    </button>
    <p className="muted">Write at least 20 characters. This button sends your explanation, code and problem context to Gemini.</p>
    {error && <p role="alert" className="text-amber-200">{error}</p>}
    {review && <div role="status" className="lab-box">
      <p className="eyebrow">Gemini feedback</p>
      <p><strong>What works</strong> · {review.strength}</p>
      <p><strong>Revisit</strong> · {review.gap}</p>
      <p><strong>Can you explain this?</strong> {review.question}</p>
      <p className="muted">Revise your explanation above and ask for another review.</p>
    </div>}
  </div>;
}

function Comparison({ comparison }) {
  const { rows, before, after, passed, regressions } = comparison;
  const output = r => !r ? 'Not run' : r.error || (JSON.stringify(r.actual) ?? 'undefined').slice(0, 140);
  return <div className="lab-box" role="status">
    <p className={passed ? 'text-emerald-300' : 'text-amber-200'}>Public checks passed · {before}/{rows.length} → {after}/{rows.length}</p>
    {regressions > 0 && <p className="text-amber-200">The revision failed {regressions} previously passing tests.</p>}
    {comparison.diagnostic && <p>{comparison.diagnostic}</p>}
    {rows.filter(row => !row.revision?.passed || !row.original?.passed).slice(0, 3).map(({ test, original, revision }, i) =>
      <details key={i}>
        <summary>{revision?.passed ? 'Now passing' : 'Check this case'} · {JSON.stringify(test.input).slice(0, 100)}</summary>
        <p>Expected <code>{JSON.stringify(test.expected)}</code></p>
        <p>Before <code>{output(original)}</code></p>
        <p>After <code>{output(revision)}</code></p>
      </details>)}
    <p className="muted">Public examples can miss bugs. Submit separately to grade your draft.</p>
  </div>;
}

export function Evolution({ problem, attempt, cases, changed, apply }) {
  const [versions, setVersions] = useNote('PracticeCoachversions', [{ code: attempt.code, label: 'Original' }]);
  const [proposal, setProposal] = useNote('PracticeCoachproposal', null);
  const [comparison, setComparison] = useNote('PracticeCoachcomparison', null);
  const { busy, error, request, run, clearError } = useCoach(problem, attempt);
  const guide = studyGuide(problem, cases);
  const current = versions.at(-1);
  const stage = versions.length;
  const accepted = stage > 1 || attempt.status === 'Accepted';

  function propose() {
    request({ mode: 'evolve', code: current.code, phase: stage, status: stage === 1 ? attempt.status : 'Passed public examples' },
      reply => setProposal(reply));
  }
  function compare() {
    run(async signal => {
      const before = await runChecks(problem, { ...attempt, code: current.code }, cases, signal);
      if (signal.aborted) return;
      const after = await runChecks(problem, { ...attempt, code: proposal.code }, cases, signal);
      if (signal.aborted) return;
      if (!after.results?.length) throw Error(after.diagnostic || after.message || 'The revision could not run.');
      setComparison({ ...compareChecks(before, after, cases), diagnostic: after.diagnostic || before.diagnostic });
    });
  }
  function resetProposal() {
    setProposal(null);
    setComparison(null);
    clearError();
  }
  function keep() {
    setVersions([...versions, { ...proposal, label: stage === 1 ? 'Revision 1' : 'Revision 2' }]);
    resetProposal();
  }
  const candidate = comparison?.passed ? proposal : !proposal && stage > 1 ? current : null;
  return <div className="space-y-4">
    <div>
      <h3>Improve one step at a time</h3>
      <p className="muted">Review up to two revisions of your {attempt.language} code. Compare each one with the previous version before you keep it.</p>
    </div>
    <div className="lab-actions">
      {['Original', 'Revision 1', 'Revision 2'].map((label, i) => <span key={label} className={'inline-flex items-center gap-2 text-sm ' + (i < stage ? 'text-cyan-200' : 'text-slate-400')}>
        {i > 0 && <ArrowRight size={14} />}{label}{i < stage - 1 && <Check size={15} />}
      </span>)}
    </div>
    {versions.map((v,i) => <details key={i}>
      <summary>{v.label} · View code</summary>
      {v.change && <p>{v.change}</p>}{v.tradeoff && <p>{v.tradeoff}</p>}
      <pre>{v.code}</pre>
      {i < stage - 1 && <button disabled={busy} onClick={() => { setVersions(versions.slice(0,i+1)); resetProposal(); }}>Return to this version</button>}
    </details>)}
    {!proposal && stage < 3 && <>
      <div className="lab-box">
        <p className="eyebrow">Local guide · {guide.pattern}</p>
        <p>{accepted ? guide.idea : 'Start with correctness. ' + guide.prompt}</p>
        <p>Check <code>{JSON.stringify(guide.sample.input)}</code> → <code>{JSON.stringify(guide.sample.expected)}</code></p>
        <p className="muted">{accepted ? 'Which work can you avoid repeating? What extra memory would that cost?' : 'Trace this input by hand and compare it with your current return value.'}</p>
      </div>
      <div className="lab-actions">
        <button className="primary" onClick={propose} disabled={busy}><Sparkles size={16} />{busy ? 'Preparing a revision…' : 'Ask AI for revision ' + stage}</button>
        <button onClick={() => { clearError(); setProposal({ code: current.code }); }} disabled={busy}>Write my own revision</button>
      </div>
      <p className="muted">Asking AI sends the current version and problem context to Gemini. Read any suggested code before running it.</p>
    </>}
    {proposal && <>
      {proposal.change && <div className="lab-feedback">
        <p className="eyebrow">Gemini suggestion · Unverified</p>
        <p>{proposal.change}</p>
        <p>{proposal.tradeoff}</p>
      </div>}
      <label>Revision {stage} · {attempt.language}
        <textarea rows={9} className="field font-mono" spellCheck={false} value={proposal.code} disabled={busy} maxLength={25000}
          onChange={e => { setProposal({ code: e.target.value }); setComparison(null); clearError(); }} />
      </label>
      <div className="lab-actions">
        <button className="primary" disabled={busy || !proposal.code.trim() || proposal.code.trim() === current.code.trim()} onClick={compare}>
          {busy ? 'Checking both versions…' : 'Run both versions'}
        </button>
        <button disabled={busy} onClick={resetProposal}>Discard revision</button>
      </div>
      {comparison && <Comparison comparison={comparison} />}
    </>}
    {error && <p className="text-amber-200" role="alert">{error}</p>}
    {candidate && <div className="lab-actions">
      {proposal && <button onClick={keep} disabled={busy}>Keep revision {stage}</button>}
      <button className="primary" disabled={changed || busy} onClick={() => apply(candidate.code)}>Use as editor draft</button>
    </div>}
  </div>;
}
