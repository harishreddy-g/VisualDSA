import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';

const control = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40';

export default function TraceControls({ stepIndex, lastIndex, playing, seek, togglePlayback }) {
  const finished = stepIndex === lastIndex;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={control} disabled={stepIndex === 0} onClick={() => seek(stepIndex - 1)}><ChevronLeft size={16} /> Previous</button>
      <button type="button" className={control} disabled={finished} onClick={() => seek(stepIndex + 1)}>Next <ChevronRight size={16} /></button>
      <button type="button" className={control} onClick={togglePlayback}>
        {playing && !finished ? <><Pause size={15} /> Pause</> : <><Play size={15} /> {finished ? 'Replay' : 'Play'}</>}
      </button>
      <button type="button" className={control} onClick={() => seek(0)} aria-label="Reset trace"><RotateCcw size={15} /></button>
      <span className="text-sm tabular-nums text-slate-400">Step {stepIndex} of {lastIndex}</span>
    </div>
  );
}
