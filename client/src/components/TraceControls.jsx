import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

const control = 'inline-flex min-h-11 max-w-full break-all items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40';

export default function TraceControls({ stepIndex, lastIndex, playing, seek, togglePlayback, slug, predicting, togglePrediction, question, answer, guess, continuePrediction }) {
  const finished = stepIndex === lastIndex;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={control} disabled={stepIndex === 0} onClick={() => seek(stepIndex - 1)}><ChevronLeft size={16} /> Previous</button>
      {!predicting && <button type="button" className={control} disabled={finished} onClick={() => seek(stepIndex + 1)}>Next <ChevronRight size={16} /></button>}
      {!predicting && <button type="button" className={control} onClick={togglePlayback}>
        {playing && !finished ? <><Pause size={15} /> Pause</> : <><Play size={15} /> {finished ? 'Replay' : 'Play'}</>}
      </button>}
      <button type="button" className={control} onClick={() => seek(0)} aria-label="Reset trace"><RotateCcw size={15} /></button>
      <span role="status" className="text-sm tabular-nums text-slate-400">Step {stepIndex} of {lastIndex}</span>
      {!predicting && lastIndex>1 && <input type="range" aria-label="Visualization step" className="h-11 w-full accent-violet-400 sm:hidden" min={0} max={lastIndex}
        value={stepIndex} onChange={e=>seek(Number(e.target.value))} />}
      {slug && <div className="w-full space-y-3 border-t border-slate-800 pt-3 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" aria-pressed={predicting} onClick={togglePrediction} className={control + ' aria-pressed:border-cyan-400 aria-pressed:text-cyan-200'}>{predicting ? 'Exit prediction mode' : 'Predict before playing'}</button>
        </div>
        {question && <fieldset>
          <legend className="mb-2 font-semibold text-white">{question.prompt}</legend>
          <div className="flex flex-wrap gap-2">{question.choices.map(value => <button key={value} type="button" className={control} onClick={() => guess(value)}>{value}</button>)}</div>
        </fieldset>}
        {answer && <div className="space-y-2" role="status">
          <p className={answer.passed ? 'text-emerald-300' : 'text-amber-300'}>{answer.passed ? 'Correct' : 'You chose ' + answer.value + ' · Actual step'} · {answer.answer}</p>
          {!answer.passed && slug === 'binary-search' && ['Raise low', 'Lower high'].includes(answer.value) && answer.before.stats[2][1] !== '—' &&
            <div><p>Your choice would keep the highlighted values</p><div className="flex flex-wrap gap-1">{answer.before.lists[0].values.map((n, i) => {
              const { low, high } = answer.before.lists[0];
              const keep = i >= low && i <= high && (answer.value === 'Raise low' ? i > answer.before.stats[2][1] : i < answer.before.stats[2][1]);
              return <span key={i} className={'rounded p-2 ' + (keep ? 'bg-amber-400/20 text-amber-200' : 'text-slate-500 line-through')}>{n}</span>;
            })}</div></div>}
          <p className="text-slate-300">{answer.reason}</p>
          {finished ? <Link className="inline-block text-cyan-300" to={'/problems/' + slug}>Practice this problem →</Link> : <button type="button" className={control} onClick={continuePrediction}>Predict next step</button>}
        </div>}
      </div>}
    </div>
  );
}
