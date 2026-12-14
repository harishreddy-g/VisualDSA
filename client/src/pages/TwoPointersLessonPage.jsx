import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, MoveHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import TraceControls from '../components/TraceControls';
import { twoPointersLesson } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, readLessonProgress } from '../utils/learningProgress';
import { isValidPalindromeInput, tracePalindrome } from '../utils/palindromeTrace';
import { useLessonTrace } from '../utils/useLessonTrace';

const traceLimit = 48;
const examples = [
  { label: 'Case and punctuation', input: 'A,b!b,a' },
  { label: 'Mismatch', input: 'ab,ca' },
  { label: 'Digits', input: '1a, A1' },
  { label: 'Only symbols', input: '?! ' },
];
const pseudocode = [
  'left = 0, right = length - 1',
  'while left < right:',
  '  if s[left] is not alphanumeric:',
  '    left++; continue',
  '  if s[right] is not alphanumeric:',
  '    right--; continue',
  '  if lower(s[left]) != lower(s[right]):',
  '    return false',
  '  left++; right--',
  'return true',
];
const phaseLine = { ready: 0, 'skip-left': 3, 'skip-right': 5, match: 6, mismatch: 7, 'move-inward': 8, finished: 9 };
const button = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800';

function describeCharacter(character) {
  return character === ' ' ? 'a space' : `“${character}”`;
}

function stepCopy({ phase, left, right }, input) {
  switch (phase) {
    case 'ready': return ['Start at opposite ends', 'Set the left pointer to the first index and the right pointer to the last.'];
    case 'skip-left': return ['Skip on the left', `Index ${left} is ${describeCharacter(input[left])}. Advance the left pointer to index ${left + 1}.`];
    case 'skip-right': return ['Skip on the right', `Index ${right} is ${describeCharacter(input[right])}. Move the right pointer back to index ${right - 1}.`];
    case 'match': return ['Characters match', `${describeCharacter(input[left])} and ${describeCharacter(input[right])} match after ignoring case.`];
    case 'mismatch': return ['Return false', `${describeCharacter(input[left])} and ${describeCharacter(input[right])} differ after ignoring case.`];
    case 'move-inward': return ['Move both pointers inward', `The left pointer moves to index ${left}. The right pointer moves to index ${right}.`];
    default: return ['Return true', left === right ? 'The pointers met. A middle character needs no partner.' : 'The pointers crossed. No pair remains to compare.'];
  }
}

export default function TwoPointersLessonPage() {
  const [saved] = useState(() => readLessonProgress(twoPointersLesson.id));
  const [input, setInput] = useState(() => isValidPalindromeInput(saved.input, traceLimit) ? saved.input : examples[0].input);
  const [draft, setDraft] = useState(input);
  const [inputError, setInputError] = useState('');
  const steps = useMemo(() => tracePalindrome(input), [input]);
  const trace = useLessonTrace(twoPointersLesson.id, input, steps, saved.step, 1000);
  const { step, seek, traced } = trace;
  const [title, detail] = stepCopy(step, input);
  const solved = getLearnerSolvedSlugs().includes(twoPointersLesson.problemSlug);
  const problemPath = `/problems/${twoPointersLesson.problemSlug}`;

  function load(value) {
    if (!isValidPalindromeInput(value, traceLimit)) {
      setInputError(`Enter 1–${traceLimit} printable ASCII characters. Spaces are allowed.`);
      return;
    }
    setInput(value);
    setDraft(value);
    setInputError('');
    seek(0);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/roadmap" className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"><ArrowLeft size={16} /> Roadmap</Link>
        <span className="flex items-center gap-2 text-sm text-slate-300"><MoveHorizontal size={16} className="text-cyan-300" /> Two Pointers</span>
      </div>

      <header className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{twoPointersLesson.title}</h1>
            <p className="mt-2 leading-7 text-slate-300">A palindrome reads the same in both directions. Keep two indices in the original string so you can compare its ends without building a second string.</p>
          </div>
          <Link to={problemPath} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{solved ? 'Revisit Valid Palindrome' : 'Practice Valid Palindrome'} <ArrowRight size={16} /></Link>
        </div>
        <ol className="mt-5 grid gap-3 border-t border-slate-800 pt-4 text-sm leading-6 text-slate-300 sm:grid-cols-3">
          <li><strong className="text-white">Skip</strong> spaces and symbols. Keep letters and digits.</li>
          <li><strong className="text-white">Compare</strong> both characters after converting letters to lowercase.</li>
          <li><strong className="text-white">Move</strong> both pointers toward the center when they match.</li>
        </ol>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <article className="min-w-0 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Trace the two pointers</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {examples.map((example) => (
                <button key={example.input} type="button" aria-pressed={input === example.input} onClick={() => load(example.input)} className={`${button} aria-pressed:border-cyan-500/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100`}>{example.label}</button>
              ))}
            </div>
          </div>

          <form onSubmit={(event) => { event.preventDefault(); trace.withPlaybackAccess(load)(draft); }}>
            <label htmlFor="palindrome-input" className="text-sm font-medium text-slate-200">String to trace</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input id="palindrome-input" value={draft} onChange={(event) => { setDraft(event.target.value); setInputError(''); }} maxLength={traceLimit} autoCapitalize="off" autoComplete="off" spellCheck={false} aria-invalid={Boolean(inputError)} aria-describedby={inputError ? 'palindrome-input-error' : undefined} className="min-h-10 min-w-[9rem] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-base text-white" />
              <button type="submit" className={button}>Trace input</button>
            </div>
            {inputError && <p id="palindrome-input-error" className="mt-2 text-sm text-rose-300" role="alert">{inputError}</p>}
          </form>

          <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="Pointer positions">
              <span className="rounded-md border border-cyan-400/40 bg-cyan-400/10 px-2 py-1 text-cyan-200">Left at {step.left}</span>
              <span className="rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-amber-200">Right at {step.right}</span>
              {input.includes(' ') && <span className="text-xs font-normal text-slate-400">␠ is a space</span>}
            </div>
            <ol aria-label="Original string by index" className="flex flex-wrap gap-x-1.5 gap-y-2">
              {[...input].map((character, index) => {
                const left = index === step.left;
                const right = index === step.right;
                const marker = left && right ? 'L/R' : left ? 'L' : right ? 'R' : '';
                let tile = 'border-slate-800 text-slate-300';
                if (left && right) tile = 'border-violet-300/80 bg-violet-400/15 text-violet-100';
                else if (left) tile = 'border-cyan-400/80 bg-cyan-400/15 text-cyan-100';
                else if (right) tile = 'border-amber-400/80 bg-amber-400/15 text-amber-100';
                return (
                  <li key={index} className="w-8 text-center font-mono sm:w-9">
                    <span aria-hidden="true" className="block h-4 text-[10px] font-bold leading-4 text-white">{marker}</span>
                    <span className="sr-only">{left && 'Left pointer. '}{right && 'Right pointer. '}Index {index}: {character === ' ' ? 'space' : character}</span>
                    <span aria-hidden="true" className={`grid h-8 place-items-center rounded-md border text-sm font-semibold transition-colors motion-reduce:transition-none ${tile}`}>{character === ' ' ? '␠' : character}</span>
                    <span aria-hidden="true" className="block text-[10px] text-slate-400">{index}</span>
                  </li>
                );
              })}
            </ol>
            <div aria-live="polite" className="min-h-[4.5rem] border-t border-slate-800 pt-3">
              <p className={`font-semibold ${step.phase === 'mismatch' ? 'text-rose-300' : step.phase === 'finished' ? 'text-emerald-300' : 'text-white'}`}>{title}</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">{detail}</p>
            </div>
            <TraceControls {...trace} />
          </div>
        </article>

        <aside className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white">Algorithm</h2>
          <ol className="mt-3 space-y-0.5 rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs sm:text-sm">
            {pseudocode.map((line, index) => (
              <li key={line} aria-current={index === phaseLine[step.phase] ? 'step' : undefined} className={`whitespace-pre-wrap rounded px-2 py-1.5 ${index === phaseLine[step.phase] ? 'bg-cyan-400/15 text-cyan-100' : 'text-slate-300'}`}>{line}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-6 text-slate-300"><strong className="text-white">O(n) time.</strong> Each pointer only moves inward. <strong className="text-white">O(1) extra space.</strong> Keep just the two indices and the current pair of characters.</p>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <h3 className="font-semibold text-white">Your progress</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={traced ? 'text-emerald-300' : 'text-slate-600'} /> {traced ? 'Example traced' : 'Trace an example to the end'}</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className={solved ? 'text-emerald-300' : 'text-slate-600'} /> {solved ? 'Valid Palindrome solved' : 'Solve Valid Palindrome'}</li>
            </ul>
            <Link to={problemPath} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 hover:text-white">Open problem <ArrowRight size={15} /></Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
