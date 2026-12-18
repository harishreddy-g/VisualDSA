import { Notebook, notebookKey, useNote } from '../studio/notebook';
import { useEffect, useRef, useState } from 'react';
import { FlaskConical, History, ListChecks, MessagesSquare, ShieldCheck, TrendingUp, X } from 'lucide-react';
import { generatedCases } from '../studio/explore';
import { TeachBack, Evolution } from './PracticeCoach';
import ReplayLab from './ReplayLab';
import TestChallenge from './TestChallenge';
import './practiceLab.css';

const tools = [
  ['debug', History, 'Time-travel debugger'],
  ['rules', ShieldCheck, 'Invariant checker'],
  ['teach', MessagesSquare, 'Teach-back'],
  ['evolve', TrendingUp, 'AI solution evolution'],
  ['tests', ListChecks, 'Test case challenge'],
];

export default function PracticeLab({ open, close, problem, attempt, changed, apply }) {
  const [full, setFull] = useState(false);
  const key = notebookKey(problem.slug, attempt.language, attempt.code);
  const dialog = useRef(null);
  const panel = useRef(null);
  const [cases] = useState(() => generatedCases(problem.slug, () => 0.42));
  const [mode, setMode] = useNote(
    key + ':tool',
    ['Accepted', 'Compile Error'].includes(attempt.status) ? 'evolve' : 'debug',
  );
  const [example, setExample] = useState(null);
  const debugging = mode === 'debug' || mode === 'rules';

  useEffect(() => {
    const node = dialog.current;
    if (open) node.showModal();
    return () => node.close();
  }, [open]);
  useEffect(() => {
    panel.current.scrollTop = 0;
  }, [mode]);

  return (
    <dialog className="studio practice-lab" ref={dialog} aria-labelledby="lab-heading" onCancel={close}>
      <header>
        <div>
          <h2 id="lab-heading">
            <FlaskConical size={20} /> Practice lab
          </h2>
          <p className="muted">
            {problem.title} · {attempt.language} · {attempt.kind === 'submission' ? 'Last submission' : 'Last run'}
          </p>
        </div>
        <button aria-label="Close practice lab" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <div className="lab-layout">
        <nav aria-label="Practice tools">
          {tools.map(([value, Icon, title]) => (
            <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
              <Icon size={17} />
              {title}
            </button>
          ))}
          <p className="muted">Experiment on a copy. Your grade stays the same.</p>
          <select
            className="field"
            aria-label="Practice tool"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            {tools.map(([value, , title]) => (
              <option key={value} value={value}>
                {title}
              </option>
            ))}
          </select>
        </nav>
        <Notebook.Provider key={key} value={{ key, onFull: () => setFull(true) }}>
          <div ref={panel} className="lab-panel">
            {full && <p role="alert">Storage full. Some changes could not be saved.</p>}
            {changed && (
              <p className="mb-3 text-sm text-amber-200">
                Your draft has changed. Run it again to use the new version here.
              </p>
            )}
            <div hidden={!debugging}>
              <ReplayLab
                key={example?.version || 0}
                problem={problem}
                attempt={attempt}
                cases={cases}
                rules={mode === 'rules'}
                example={example}
                toggle={() => setMode(mode === 'rules' ? 'debug' : 'rules')}
              />
            </div>
            <div hidden={mode !== 'teach'}>
              <TeachBack problem={problem} attempt={attempt} cases={cases} />
            </div>
            <div hidden={mode !== 'evolve'}>
              <Evolution problem={problem} attempt={attempt} cases={cases} changed={changed} apply={apply} />
            </div>
            <div hidden={mode !== 'tests'}>
              <TestChallenge
                problem={problem}
                attempt={attempt}
                replay={(test) => {
                  setExample((current) => ({ ...test, version: (current?.version || 0) + 1 }));
                  setMode('debug');
                }}
              />
            </div>
          </div>
        </Notebook.Provider>
      </div>
    </dialog>
  );
}
