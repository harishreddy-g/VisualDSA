import { completeStudyTask } from '../studio/study';
import FrameInspector from './FrameInspector';
import { useNote } from '../studio/notebook';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { confirmReplayEdit, validReplayEdit } from '../../../shared/replayEdit.mjs';
import { useVisualizerAction } from '../context/AccessContext';
import { readCase } from '../studio/challenges';
import { checkInvariant, recommendedRules } from '../studio/invariants';
import { replayCase, runChecks } from '../studio/runner';
import { useRunner } from '../studio/useRunner';

const show = (value) => (JSON.stringify(value) ?? 'undefined').slice(0, 400);
const display = (result) => result.error || show(result.actual);

function Source({ code, line }) {
  const box = useRef(null);
  useEffect(() => {
    const active = box.current.querySelector('[aria-current]');
    if (active) box.current.scrollTop = active.offsetTop - box.current.clientHeight / 2;
  }, [line]);
  return (
    <pre className="lab-source" ref={box}>
      {code.split('\n').map((text, i) => (
        <span key={i} aria-current={line === i + 1 ? 'step' : undefined}>
          <b>{i + 1}</b>
          {text}
        </span>
      ))}
    </pre>
  );
}

function Rules({ result, language, slug, jump }) {
  const rules = useMemo(() => recommendedRules(result, slug, language), [result, slug, language]);
  const [rule, setRule] = useNote('ReplayLabrule', rules[0]?.rule || '');
  const [line, setLine] = useNote('ReplayLabline', '');
  const [report, setReport] = useState(null);
  const selected = rules.find((item) => item.rule === rule);
  const lines = [...new Set(result.frames.map((f) => f.line))].sort((a, b) => a - b);
  function check() {
    const found = checkInvariant(result.frames, rule, language, line);
    setReport(found);
    if (found.at !== undefined) jump(found.at);
  }
  return (
    <div className="lab-box">
      <p>What should stay true? Check a rule against your recorded steps.</p>
      {rules.length > 0 && (
        <select
          className="field"
          aria-label="Suggested invariant"
          value={selected?.rule || ''}
          onChange={(e) => {
            setRule(e.target.value);
            setReport(null);
          }}
        >
          <option value="">Write my own rule</option>
          {rules.map((item) => (
            <option key={item.rule} value={item.rule}>
              {item.rule}
            </option>
          ))}
        </select>
      )}
      <p className="muted">
        {selected?.why ||
          'Use a variable name, a number, .length, initial.x or prev.x. For example, i >= 0 or left <= right + 1.'}
      </p>
      <div className="lab-actions">
        <input
          className="field flex-1 font-mono"
          aria-label="Invariant rule"
          value={rule}
          maxLength={160}
          placeholder="i >= 0"
          onChange={(e) => {
            setRule(e.target.value);
            setReport(null);
          }}
        />
        <select
          aria-label="Where to check"
          className="field"
          value={line}
          onChange={(e) => {
            setLine(e.target.value);
            setReport(null);
          }}
        >
          <option value="">All steps</option>
          {lines.map((n) => (
            <option key={n} value={n}>
              Before line {n}
            </option>
          ))}
        </select>
        <button className="primary" disabled={!rule.trim()} onClick={check}>
          Check rule
        </button>
      </div>
      {report && (
        <div role="status">
          {report.error ? (
            <p className="text-amber-200">{report.error}</p>
          ) : report.at !== undefined ? (
            <button onClick={() => jump(report.at)}>
              First violation at step {report.at + 1} · {report.detail}
            </button>
          ) : (
            <p className="text-emerald-300">Held at {report.checked} comparable steps.</p>
          )}
          {report.skipped > 0 && (
            <p className="muted">Skipped {report.skipped} steps with unavailable or incompatible values.</p>
          )}
          <p className="muted">
            A rule tests your assumption on this trace. A violation can also mean the rule needs adjusting.
          </p>
        </div>
      )}
    </div>
  );
}

function BranchEditor({ frame, change, busy }) {
  const keys = frame.editable || [];
  const [name, setName] = useState(keys[0]);
  const [value, setValue] = useState('');
  if (!keys.length)
    return <p className="muted">No editable integers here. Move to another step or change the input above.</p>;
  return (
    <div className="lab-box">
      <p>What if a value changed just before this line?</p>
      <form
        className="lab-actions"
        onSubmit={(event) => {
          event.preventDefault();
          change(name, Number(value));
        }}
      >
        <select
          className="field"
          aria-label="Variable to change"
          value={name}
          disabled={busy}
          onChange={(e) => {
            setName(e.target.value);
            setValue('');
          }}
        >
          {keys.map((k) => (
            <option key={k} value={k}>
              {k} = {frame.values[k]}
            </option>
          ))}
        </select>
        <input
          className="field flex-1"
          type="number"
          aria-label="New integer value"
          required
          min={-1000000}
          max={1000000}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="New value"
          disabled={busy}
        />
        <button className="primary" disabled={busy || !value || Number(value) === Number(frame.values[name])}>
          Run from here
        </button>
      </form>
    </div>
  );
}

export default function ReplayLab({ problem, attempt, cases, rules, toggle, example }) {
  const { slug } = problem;
  const play = useVisualizerAction();
  const { run, busy, error, clearError } = useRunner();
  const [record, setRecord] = useNote(
    'trace',
    () => {
      const input = example?.input || attempt.failure?.input || attempt.results?.[0]?.input;
      const text = JSON.stringify(input || cases[0].input);
      const raw = readCase(slug, text).error ? JSON.stringify(cases[0].input) : text;
      return { raw, original: null, branch: null, step: 0 };
    },
    !!example,
  );
  const { raw, original, branch, step } = record;
  const setStep = (step) => setRecord((current) => ({ ...current, step }));
  const result = branch?.result || original;
  const frame = result?.frames[step];
  const last = result ? result.frames.length - 1 : 0;
  const jump = play(setStep);

  function inputChanged(text) {
    setRecord({ raw: text, original: null, branch: null, step: 0 });
    clearError();
  }
  function trace() {
    run(async (signal) => {
      const test = readCase(slug, raw);
      if (test.error) throw Error(test.error);
      const output = await runChecks(problem, attempt, [test], signal);
      const sample = output.results?.[0];
      if (!sample) throw Error(output.diagnostic || output.message || 'No example result was returned.');
      const replay = await replayCase(problem, attempt, sample, signal);
      if (signal.aborted) return;
      setRecord({ raw, original: replay.result, branch: null, step: 0 });
      completeStudyTask('replay');
    });
  }
  function change(name, value) {
    const edit = { name, value, step };
    run(async (signal) => {
      if (!validReplayEdit(edit)) throw Error('Choose a whole number between −1,000,000 and 1,000,000.');
      const output = await runChecks(problem, attempt, [original], signal, 'trace', 0, edit);
      if (signal.aborted) return;
      const next = output.results?.[0];
      if (!confirmReplayEdit(original.frames, next?.frames, edit)) {
        throw Error(
          output.diagnostic ||
            'The changed run could not reproduce this step. Try a different value or an earlier step.',
        );
      }
      setRecord({ raw, original, branch: { result: next, edit }, step });
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h3>{rules ? 'Where does a rule break?' : 'What happens at each step?'}</h3>
        <p className="muted">
          {rules
            ? 'An invariant is a condition you expect to hold at a particular point in your algorithm.'
            : 'Rewind a recorded run, change an integer and compare the new outcome.'}
        </p>
      </div>
      {attempt.status === 'Compile Error' ? (
        <p className="text-amber-200">
          Fix the compiler error and run again to record steps. You can still try the test case challenge.
        </p>
      ) : (
        <>
          <div className="lab-actions">
            <select
              className="field"
              aria-label="Example input"
              disabled={busy}
              value={cases.findIndex((item) => JSON.stringify(item.input) === raw)}
              onChange={(e) => inputChanged(JSON.stringify(cases[e.target.value].input))}
            >
              <option value="-1" disabled>
                Custom input
              </option>
              {cases.map((item, i) => (
                <option value={i} key={i}>
                  Example {i + 1}
                </option>
              ))}
            </select>
            <input
              className="field flex-1 font-mono"
              aria-label="Replay input in JSON"
              maxLength={3000}
              value={raw}
              onChange={(e) => inputChanged(e.target.value)}
              disabled={busy}
            />
            {!original && (
              <button className="primary" onClick={play(trace)} disabled={busy}>
                Start replay
              </button>
            )}
          </div>
          {busy && <p role="status">Running a copy in {attempt.language}…</p>}
          {error && (
            <p className="text-amber-200" role="alert">
              {error}
            </p>
          )}
          {result && frame && (
            <>
              <div className="lab-feedback">
                <p>
                  Expected <code>{show(result.expected)}</code> · Original <code>{display(original)}</code>
                </p>
                {branch && (
                  <div className="lab-actions mt-2" role="status">
                    <p>
                      Changed <code>{branch.edit.name}</code> to {branch.edit.value} at step {branch.edit.step + 1}{' '}
                      · New output <code>{display(result)}</code>
                    </p>
                    <button
                      onClick={() => {
                        setRecord({ raw, original, branch: null, step: branch.edit.step });
                        clearError();
                      }}
                    >
                      <RotateCcw size={15} /> Restore original
                    </button>
                  </div>
                )}
              </div>
              <div hidden={!rules}>
                <Rules
                  key={branch ? 'changed' : 'original'}
                  result={result}
                  slug={slug}
                  language={attempt.language}
                  jump={jump}
                />
              </div>
              <Source code={attempt.code} line={frame.line} />
              <div>
                <div className="lab-actions">
                  <button disabled={busy || !step} onClick={() => jump(step - 1)}>
                    <ChevronLeft size={16} /> Back
                  </button>
                  <span className="flex-1 text-center text-sm">
                    Step {step + 1} / {last + 1} · Before line {frame.line}
                  </span>
                  <button disabled={busy || step === last} onClick={() => jump(step + 1)}>
                    Next <ChevronRight size={16} />
                  </button>
                </div>
                {last > 0 && (
                  <input
                    aria-label="Replay step"
                    type="range"
                    min="0"
                    max={last}
                    value={step}
                    onChange={(e) => jump(Number(e.target.value))}
                    disabled={busy}
                  />
                )}
              </div>
              <FrameInspector frames={result.frames} step={step} jump={jump} />
              <div className="lab-vars">
                {Object.entries(frame.values).map(([key, value]) => (
                  <code
                    key={key}
                    className={step && result.frames[step - 1].values[key] !== value ? 'text-cyan-200' : ''}
                  >
                    {key} = {value}
                  </code>
                ))}
              </div>
              {!rules && !branch && <BranchEditor frame={frame} key={step} change={play(change)} busy={busy} />}
              <div className="lab-actions">
                <button onClick={toggle}>{rules ? 'Change a value' : 'Check an invariant'}</button>
                <p className="muted">
                  Snapshots and long values are limited. Edits rerun the input up to the selected step.
                </p>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
