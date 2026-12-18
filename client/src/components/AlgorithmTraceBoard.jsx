import { ArrowRight } from 'lucide-react';
import LessonDiagram from './LessonDiagram';

const colors = {
  cyan: 'border-cyan-400/60 bg-cyan-400/15 text-cyan-100',
  amber: 'border-amber-400/60 bg-amber-400/15 text-amber-100',
  violet: 'border-violet-400/60 bg-violet-400/15 text-violet-100',
};

function TraceValues({ list }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-slate-200">{list.label}</h3>
      {list.values.length === 0 ? <p className="text-sm text-slate-400">Empty</p> : (
        <ol aria-label={list.label} className="flex flex-wrap items-end gap-1.5">
          {list.values.map((value, index) => {
            const active = list.markers.filter((entry) => entry.index === index);
            const removed = list.low !== undefined && (index < list.low || index > list.high);
            let color = removed ? 'border-slate-800 text-slate-500' : 'border-slate-700 text-slate-100';
            if (active.length && !removed) color = colors[active[0].color];
            return (
              <li key={index} className="flex min-w-0 items-end gap-1.5">
                <div className="min-w-8 max-w-full break-all text-center font-mono">
                  <div className="flex min-h-4 flex-wrap justify-center gap-0.5">
                    {active.map(({ label, color }) => <span key={label} className={`rounded border px-0.5 text-[10px] font-bold leading-3 ${colors[color]}`}>{label}</span>)}
                  </div>
                  <span className={`mt-1 block rounded-md border px-2 py-1 text-sm font-semibold transition-colors motion-reduce:transition-none ${color}`}>{String(value)}</span>
                  {list.indexed && <span className="text-[10px] text-slate-400">{index}</span>}
                </div>
                {list.links && index < list.values.length - 1 && <ArrowRight size={13} aria-hidden="true" className="mb-1.5 shrink-0 text-slate-500" />}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function AlgorithmTraceBoard({ frame, children }) {
  return (
    <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
      {frame.stats && <dl className="flex flex-wrap gap-2">
        {frame.stats.map(([label, value]) => (
          <div key={label} className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-300">
            <dt>{label}</dt><dd className="font-mono font-semibold text-white">{value}</dd>
          </div>
        ))}
      </dl>}
      {frame.grid && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-slate-200">Land, water, and visited cells</h3>
          <div className="grid max-w-80 gap-1.5" style={{ gridTemplateColumns: `repeat(${frame.grid.input[0].length}, minmax(0, 1fr))` }}>
            {frame.grid.input.map((values, r) => values.map((value, c) => {
              const current = frame.grid.active?.[0] === r && frame.grid.active?.[1] === c;
              const visited = frame.grid.visited[r][c];
              let style = value === '1' ? 'border-slate-500 bg-slate-800 text-white' : 'border-slate-800 text-slate-500';
              if (visited) style = 'border-emerald-400/50 bg-emerald-400/10 text-emerald-100';
              if (current) style = 'border-cyan-300 bg-cyan-300 text-slate-950';
              return <span key={`${r}-${c}`} aria-label={`Row ${r}, column ${c}: ${value === '0' ? 'water' : 'land'}${visited ? ', visited' : ''}${current ? ', current cell' : ''}`} className={`grid aspect-square place-items-center rounded-md border font-mono text-sm ${style}`}>{value}{visited && <span aria-hidden="true" className="text-[10px]">✓</span>}</span>;
            }))}
          </div>
        </div>
      )}
      {frame.links && (
        <table className="w-full text-left text-sm text-slate-200">
          <caption className="mb-2 text-left font-medium">Child links</caption>
          <thead className="text-xs text-slate-400"><tr><th scope="col" className="px-2 py-1">Node</th><th scope="col" className="px-2 py-1">Left child</th><th scope="col" className="px-2 py-1">Right child</th></tr></thead>
          <tbody>
            {frame.links.map(({ id, value, left, right }) => (
              <tr key={id} className={`border-t border-slate-800 ${id === frame.active ? 'bg-cyan-400/10 text-cyan-100' : ''}`}>
                <th scope="row" className="px-2 py-1.5 font-mono">{value} <span className="text-xs font-normal text-slate-400">#{id}</span></th>
                <td className="px-2 py-1.5 font-mono">{left}</td><td className="px-2 py-1.5 font-mono">{right}</td>
              </tr>
            ))}
            {frame.links.length === 0 && <tr><td colSpan={3} className="px-2 py-2 text-slate-400">Empty tree</td></tr>}
          </tbody>
        </table>
      )}
      {frame.trie && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-slate-200">Trie prefixes</h3>
          <ol className="space-y-1">
            {frame.trie.map(({ prefix, word }) => (
              <li key={prefix} style={{ paddingInlineStart: Math.min(prefix.length, 8) * 9 }} className="min-w-0">
                <span className={`inline-flex max-w-full flex-wrap gap-x-2 rounded-md border px-2 py-1 text-sm ${prefix === frame.active ? colors.cyan : 'border-slate-800 text-slate-300'}`}>
                  <span className="break-all font-mono">{prefix ? `↳ ${prefix}` : 'Root'}</span>{word && <span className="text-xs text-emerald-300">Complete word</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {frame.scene && <LessonDiagram scene={frame.scene}/>}
      {frame.lists?.map((list) => <TraceValues key={list.label} list={list} />)}
      <div aria-live="polite" className="min-h-[4rem] border-t border-slate-800 pt-3">
        <p className="font-semibold text-white">{frame.title}</p>
        {frame.detail && <p className="mt-1 text-sm leading-6 text-slate-300">{frame.detail}</p>}
      </div>
      {children}
    </div>
  );
}
