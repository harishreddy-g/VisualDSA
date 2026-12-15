import Benchmark,{BenchmarkLink} from './Benchmark';
import { useState } from 'react';
import { useVisualizerAction } from '../context/AccessContext';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Navigation, MapPin, Clock3, RotateCcw } from 'lucide-react';
import { roads, route, algorithms, estimate, keepCheapest, autocomplete, people, circles, access, overlaps, inWindow } from './models';

const points = [[55, 147], [241, 60], [169, 244], [365, 215], [481, 95], [488, 279], [75, 50]];
const places = ['Kitchen', 'Market', 'Park', 'Campus', 'Home', 'Hostel', 'Library'];
const edgeName = ([a,b]) => places[a] + ' – ' + places[b];

function Delivery() {
  const [edges, setEdges] = useState(roads);
  const [road, setRoad] = useState(0);
  const [destination, setDestination] = useState(4);
  const [weighted, setWeighted] = useState(true);
  const count = Math.max(...edges.flatMap(([a,b]) => [a,b])) + 1;
  const paths = [route(edges, destination, false), route(edges, destination, true)];
  const active = paths[Number(weighted)];
  function edit(time, closed) {
    setEdges(edges.map(([a,b,...rest], i) => i === road ? [a,b,time,closed] : [a,b,...rest]));
  }
  function addLocation() {
    setEdges([...edges, ...[count === 5 ? 3 : 0, count === 5 ? 4 : 1].map(start => [start, count, 5])]);
    setRoad(edges.length);
    setDestination(count);
  }
  return <div className="grid items-start gap-5 lg:grid-cols-[1.8fr_1fr]">
    <div className="min-w-0 space-y-3">
      <svg viewBox="0 0 550 333" role="img" aria-label="Delivery map with road times in minutes" className="w-full rounded-xl border border-slate-700 bg-slate-950">
        <defs><pattern id="streets" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><rect width="28" height="28" stroke="#221c36" strokeWidth="3" fill="var(--ink)" /></pattern></defs>
        <rect width="550" height="333" fill="url(#streets)" rx="12" />
        <path d="M-10 290 Q160 120 290 165 T560 25" fill="none" stroke="#352558" strokeWidth="23" />
        {edges.map(([a,b,t,closed],i) => {
          const [x,y] = points[a], [u,v] = points[b];
          const onPath = active?.path.some((n,j,path) => (n === a && path[j+1] === b) || (n === b && path[j+1] === a));
          return <g key={i} className="cursor-pointer" onClick={() => setRoad(i)}>
            <line x1={x} y1={y} x2={u} y2={v} stroke={closed ? '#fb7185' : onPath ? 'var(--accent)' : '#645679'} strokeWidth={onPath ? 7 : 4} strokeDasharray={closed ? '6 6' : undefined} />
            <circle cx={(x+u)/2} cy={(y+v)/2} r="15" fill="var(--surface)" stroke={road === i ? '#fbbf24' : '#837899'} strokeWidth="2" />
            <text x={(x+u)/2} y={(y+v)/2 + 5} textAnchor="middle" fill="white" fontSize="14">{closed ? '×' : t}</text>
          </g>;
        })}
        {points.slice(0,count).map(([x,y],i) => <g key={i} transform={'translate(' + x + ',' + y + ')'}>
          <circle r="10" stroke="var(--surface)" strokeWidth="3" fill={i === destination ? '#fbbf24' : active?.path.includes(i) ? 'var(--accent)' : 'var(--muted)'} />
          <text y="29" fontWeight="bold" fontSize="15" textAnchor="middle" fill="white" stroke="var(--ink)" paintOrder="stroke" strokeWidth="5">{places[i]}</text>
        </g>)}
      </svg>
      <div className="grid gap-2 sm:grid-cols-2">{paths.map((p,i) =>
        <button key={i} aria-pressed={weighted === !!i} className="!block text-left" onClick={() => setWeighted(!!i)}>
          <span className="block">{i ? 'Dijkstra · fastest' : 'BFS · fewest roads'}</span>
          <strong className="block py-1 text-xl">{p ? p.minutes + ' min' : 'No route'}</strong>
          <span className="text-xs">{p?.path.map(j => places[j]).join(' → ')}</span>
        </button>)}</div>
      <p className="muted">Visited in order · {active?.visited.map(i => places[i]).join(' → ') || 'Destination unreachable'}</p>
    </div>
    <div className="space-y-4">
      <h3><Navigation size={17} /> Dispatch from Kitchen</h3>
      <label className="block">Destination<select className="field" value={destination} onChange={e => setDestination(+e.target.value)}>{places.slice(1,count).map((p,i) => <option value={i + 1} key={p}>{p}</option>)}</select></label>
      {count < places.length && <button onClick={addLocation}><MapPin size={15} /> Add {places[count]}</button>}
      <label className="block">Edit a road<select className="field" value={road} onChange={e => setRoad(+e.target.value)}>{edges.map((e,i) => <option key={i} value={i}>{edgeName(e)}</option>)}</select></label>
      <Range label="Traffic" unit=" min" value={edges[road][2]} min={1} max={30} set={v => edit(v, edges[road][3])} />
      <label className="flex items-center gap-2"><input type="checkbox" checked={!!edges[road][3]} onChange={e => edit(edges[road][2], e.target.checked)} /> Road closed</label>
      <p className="rounded-lg bg-cyan-300/5 p-4 leading-6 text-cyan-100">{active ? 'BFS counts roads. Dijkstra adds minutes. Choosing the fastest route saves ' + (paths[0].minutes - paths[1].minutes) + ' minutes here.' : 'Reopen a road to reconnect the destination.'}</p>
    </div>
  </div>;
}

function Strip({ title, values, active = -1, arrows = false }) {
  return <div className="space-y-2"><p className="muted">{title}</p>
    <div className="flex flex-wrap items-center gap-2">{values.length ? values.map((v, i) => <div key={i} className="flex min-w-0 items-center gap-2">
      {i > 0 && arrows && <span>⇄</span>}
      <span className={'break-all rounded-lg border px-3 py-3 font-mono ' + (i === active ? 'border-cyan-300 bg-cyan-300/15 text-cyan-100' : 'border-slate-700 bg-slate-950')}>{v}</span></div>) : <span className="text-slate-500">Empty</span>}</div>
  </div>;
}

function Entry({ label, submit, numeric = false }) {
  const [value, setValue] = useState('');
  return <form className="flex flex-wrap gap-2" onSubmit={e => {
    e.preventDefault();
    if (value.trim()) { submit(numeric ? Number(value) : value.trim()); setValue(''); }
  }}>
    <input required className="field !w-44" type={numeric ? 'number' : 'text'} min={1} max={99999} maxLength={20} aria-label={label} placeholder={numeric ? 'Price' : 'Enter a name'} value={value} onChange={e => setValue(e.target.value)} />
    <button>{label}</button>
  </form>;
}

function Sequence({ music = false }) {
  const [items, setItems] = useState(music ? ['Dawn', 'Rain', 'Night drive'] : ['Home', 'Learn', 'Graphs']);
  const [pos, setPos] = useState(music ? 1 : 2);
  return <>
    {music ? <Strip title="Previous and next links" values={items} arrows active={pos} /> :
      <><Strip title="Back stack · top on right" values={items.slice(0,pos)} /><Strip title="Current page" values={[items[pos]]} active={0} /><Strip title="Forward stack · top on right" values={items.slice(pos+1).reverse()} /></>}
    <div className="flex flex-wrap gap-2"><button disabled={pos === 0} onClick={() => setPos(pos-1)}>{music ? 'Previous song' : 'Back'}</button><button disabled={pos === items.length-1} onClick={() => setPos(pos+1)}>{music ? 'Next song' : 'Forward'}</button></div>
    <Entry label={music ? 'Insert next' : 'Visit page'} submit={v => {
      setItems([...items.slice(0,pos+1), v, ...(music ? items.slice(pos+1) : [])]);
      if (!music) setPos(pos+1);
    }} />
    <p className="muted">{music ? 'Insert a song between the current track and its successor. Check both links by navigating back.' : 'Go back, then visit a new page. The forward stack clears when history branches.'}</p>
  </>;
}

function Support() {
  const [tickets, setTickets] = useState(['Login', 'Delivery', 'Refund']);
  const [done, setDone] = useState([]);
  return <><Strip title="Waiting · oldest first" values={tickets} active={0} /><Strip title="Resolved" values={done} />
    <Entry label="Join queue" submit={v => setTickets([...tickets, v])} />
    <button disabled={!tickets.length} onClick={() => { setDone([...done, tickets[0]]); setTickets(tickets.slice(1)); }}>Resolve oldest ticket</button></>;
}
function Search() {
  const [words, setWords] = useState(['camera', 'case', 'cable', 'car', 'card', 'clock']);
  const [prefix, setPrefix] = useState('ca');
  return <><label className="block">Search products<input className="field" maxLength={20} value={prefix} onChange={e => setPrefix(e.target.value.toLowerCase())} /></label>
    <Strip title="Trie path requested" values={['Root', ...prefix]} active={[...prefix].length} />
    <Strip title="Suggestions under this prefix" values={autocomplete(words, prefix)} />
    <Entry label="Insert product" submit={v => setWords([...new Set([...words, v.toLowerCase()])])} /></>;
}
function Social() {
  const [start, setStart] = useState(0);
  return <><div className="flex flex-wrap gap-2">{people.map((p,i) => <button key={p} aria-pressed={i === start} onClick={() => setStart(i)}>{p}</button>)}</div>
    {circles(start).map((level,i) => <Strip key={i} title={['You', 'Friends', 'Friends of friends'][i] || i + ' hops away'} values={level.map(x => people[x])} />)}
    <p className="muted">Breadth-first search discovers everyone at one distance before going further. Each person appears once.</p></>;
}
function Shopping() {
  const [prices, setPrices] = useState([10, 12, 8, 99, 32, 6, 20, 18, 23, 5, 2, 42]);
  const [k, setK] = useState(5);
  const heap = keepCheapest(prices, k);
  return <><Range label="Products to keep" min={1} max={10} value={k} set={setK} />
    <Strip title="Prices received" values={prices} />
    <Strip title="Max heap · largest retained price first" values={heap} active={0} />
    <Strip title="Cheapest products" values={[...heap].sort((a,b) => a-b)} />
    <Entry label="Add price" numeric submit={v => setPrices([...prices,v])} /></>;
}
function Cache() {
  const play = useVisualizerAction();
  const [cache, setCache] = useState(['C', 'B', 'A']);
  const [status, setStatus] = useState('Play a segment to move it to the front. Three slots are available.');
  return <><Strip title="Most recent → least recent" values={cache} active={0} />
    <div className="flex flex-wrap gap-2">{['A','B','C','D','E'].map(v => <button key={v} onClick={play(() => {
      setStatus(cache.includes(v) ? 'Hit · reuse segment ' + v : 'Miss · load ' + v + ' and evict ' + cache.at(-1));
      setCache(access(cache,v,3));
    })}>Play {v}</button>)}</div><p role="status">{status}</p></>;
}
function Window() {
  const [minute, setMinute] = useState(10);
  const [events, setEvents] = useState([0, 2, 5, 7, 7, 9]);
  const recent = inWindow(events, minute);
  return <><h3><Clock3 size={17} /> Minute {minute} · {recent.length} orders in the last 10 minutes</h3>
    <Strip title="Order timestamps in the current window" values={recent} />
    <p className="muted">Discarded {events.length - recent.length} arrivals at or before minute {minute - 10}.</p>
    <div className="flex flex-wrap gap-2"><button onClick={() => setEvents([...events,minute])}>Place order</button><button onClick={() => setMinute(minute+1)}>Advance 1 minute</button><button onClick={() => setMinute(minute+10)}>Advance 10 minutes</button></div></>;
}
function Calendar() {
  const [events, setEvents] = useState([[9,10],[12,14],[16,17]]);
  const [start, setStart] = useState(11);
  const [length, setLength] = useState(2);
  const slot = [start, start + length];
  const hits = events.filter(e => overlaps(e,slot));
  return <><Strip title="Booked hours" values={events.map(([a,b]) => a + '–' + b)} active={events.indexOf(hits[0])} />
    <Range label="Start hour" min={8} max={18} value={start} set={setStart} /><Range label="Duration" min={1} max={4} unit=" h" value={length} set={setLength} />
    <p>{hits.length ? 'Conflicts with ' + hits.map(e => e.join('–')).join(', ') : 'Available. Touching endpoints are allowed.'}</p>
    <button disabled={!!hits.length} onClick={() => setEvents([...events, slot].sort((a,b) => a[0]-b[0]))}>Book {slot.join('–')}</button></>;
}

const labs = [
  ['Delivery routes', 'Weighted graphs', Delivery, '/visualizers/graphs'],
  ['Music playlist', 'Doubly linked lists', Sequence, '/visualizers/linked-list'],
  ['Browser history', 'Stacks', Sequence, '/learn/stack/stack-commands'],
  ['Support tickets', 'Queues', Support, '/learn/queue'],
  ['Autocomplete', 'Tries', Search, '/learn/tries'],
  ['Social circles', 'Breadth-first search', Social, '/learn/graphs'],
  ['Shopping', 'Max heap', Shopping, '/learn/sorting'],
  ['Video streaming', 'LRU cache', Cache, '/learn/arrays-hashing'],
  ['Order volume', 'Sliding window', Window, '/problems?track=Sliding%20Window'],
  ['Appointments', 'Intervals', Calendar, '/learn/sorting'],
];

export function RealLab() {
  const [params,setParams] = useSearchParams();
  const selected = Math.max(0, labs.findIndex(([title]) => title === params.get('lab')));
  const [title, topic, Lab, path] = labs[selected];
  const [reset, setReset] = useState(0);
  return <section className="panel space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="eyebrow">Real-world DSA lab</p><h2>{title} · {topic}</h2></div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Simulation" className="field !w-auto" value={title} onChange={e => setParams({ lab: e.target.value })}>{labs.map(([name]) => <option key={name}>{name}</option>)}</select>
        <button onClick={() => setReset(reset+1)}><RotateCcw size={15} /> Reset</button>
      </div>
    </div>
    <div className="space-y-4" key={title + reset}><Lab music={selected === 1} /></div>
    <Link className="link" to={path}>Practice the underlying concept <ArrowRight size={15} /></Link>
  </section>;
}

function Range({ label, value, unit = '', min, max, step = 1, set }) {
  return <label className="block text-sm"><span className="flex justify-between gap-3">{label}<strong className="text-cyan-200">{value.toLocaleString()}{unit}</strong></span>
    <input type="range" className="mt-2 w-full" value={value} min={min} max={max} step={step} onChange={e => set(+e.target.value)} /></label>;
}

const controls = [
  ['n','Items',10,1000000,10], ['users','Active users',1,1000], ['rate','Requests per user / s',1,20],
  ['memory','Memory per request',1,64,1,' MiB'], ['speed','Million operations / s',10,500,10], ['price','USD per core-hour',0.01,0.5,0.01],
];
const defaults = { n: 10000, users: 20, rate: 2, memory: 8, speed: 100, price: 0.05 };
const fmt = n => n.toLocaleString('en-US', { maximumSignificantDigits: 4 });
export function CostLab({ initialPair = ['Merge sort', 'Nested loops'], embedded = false, problem, attempt }) {
  const [settings, setSettings] = useState(defaults);
  const [pair, setPair] = useState(initialPair);
  const results = pair.map(name => estimate(name, settings));
  const ranges = controls.map(([key,label,min,limit,step,unit]) => <Range key={key} label={label} min={min} max={limit} step={step} unit={unit} value={settings[key]} set={v => setSettings({ ...settings, [key]: v })} />);
  const max = Math.max(...results.map(r => r.ops));
  return <article className="panel space-y-5">
    {problem && attempt ? <Benchmark problem={problem} attempt={attempt} settings={settings}/> : <BenchmarkLink/>}
    <div className="flex flex-wrap items-center justify-between gap-2"><h2>{embedded ? 'Compare growth as input increases' : 'Algorithm cost simulator'}</h2><button onClick={() => { setSettings(defaults); setPair(initialPair); }}>Reset assumptions</button></div>
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
      <div className="space-y-4">{embedded ? <>
        {ranges[0]}
        <p className="text-sm text-slate-300">Doubling the input changes the first model from <strong>{fmt(results[0].ops)}</strong> to <strong>{fmt(estimate(pair[0], { ...settings, n: settings.n * 2 }).ops)}</strong> operations.</p>
        <details className="space-y-4"><summary className="cursor-pointer text-cyan-200">Traffic, memory and pricing</summary>{ranges.slice(1)}</details>
      </> : ranges}</div>
      <div className="grid gap-4 sm:grid-cols-2">{results.map((r,i) => <div key={i} className="min-w-0 space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
        {embedded && <p className="text-sm text-slate-300">{i ? 'Compare with' : 'Estimated growth model'}</p>}
        <select className="field" aria-label={'Algorithm ' + (i+1)} value={pair[i]} onChange={e => setPair(pair.map((p,j) => i === j ? e.target.value : p))}>{Object.keys(algorithms).map(name => <option key={name}>{name}</option>)}</select>
        <h3>{r.order}</h3><p>{fmt(r.ops)} operations</p>
        <div className="h-2 rounded-full bg-slate-800"><div className={'h-full min-w-px rounded-full ' + (i ? 'bg-violet-400' : 'bg-cyan-300')} style={{ width: r.ops / max * 100 + '%' }} /></div>
        <dl className="space-y-3">{[['CPU time / request', fmt(r.seconds * 1000) + ' ms'], ['Peak memory', fmt(r.mb) + ' MiB'], ['Cores at steady load', fmt(r.cores)], ['Estimated CPU / day', '$' + fmt(r.cost)]].map(([label,value]) => <div key={label}><dt className="muted">{label}</dt><dd className="break-words text-lg font-bold">{value}</dd></div>)}</dl>
        <p className={r.fits ? 'text-emerald-300' : 'text-rose-300'}>{r.fits ? 'Within memory limit' : 'Over memory limit'}</p>
      </div>)}</div>
    </div>
    <p className="muted">Illustrative estimates. Each model uses its leading operation count, 8 bytes per item and one extra slot for constant space. Merge sort adds n slots and the hash table adds 3n. CPU cost assumes steady traffic for 24 hours and fractional cores. Excludes storage, network and runtime overhead. Binary search assumes sorted input. Compare growth rates across different tasks with care.</p>
  </article>;
}
