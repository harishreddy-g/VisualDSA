import { Fragment, useId } from 'react';
import './lessonDiagram.css';

function Strip({ values, caption, mark, linked }) {
  return <div>
    <p className="ld-caption">{caption}</p>
    <ol aria-label={caption} className="ld-strip">
      {values.map((value,i) => {
        const [tone, label] = mark?.(i) || [];
        return <li className={tone} key={i}>
          <small>{label || (linked ? '' : i)}</small>
          <b>{value ?? '·'}</b>
          {linked && <span>{i+1 === values.length ? '→ ∅' : '→'}</span>}
        </li>;
      })}
      {!values.length && <li>∅</li>}
    </ol>
  </div>;
}

function Window({scene:s}) {
  const mark = i => {
    if (i === s.removed) return ['ld-removed','Skip'];
    if (s.focus === i) return ['ld-source',s.marker || 'Out'];
    if (i < s.left || i > s.right) return ['ld-muted'];
    return ['ld-active', i === s.left && i === s.right ? 'L R' : i === s.left ? 'L' : i === s.right ? 'R' : null];
  };
  return <Strip caption={s.removed === undefined ? 'Active range · indices ' + s.left + ' to ' + s.right : 'Keep all except index ' + s.removed} values={s.values} mark={mark}/>;
}

function Nodes({scene:s}) {
  const marker = useId().replaceAll(':','');
  const heap = s.kind === 'heap';
  const values = heap ? s.values : s.graph.map((_,i) => i);
  const n = values.length;
  if (!n) return <p className="ld-caption">No fees are waived. The heap is empty.</p>;
  const depth = Math.floor(Math.log2(n));
  const width = heap ? Math.max(320,2**depth * 60) : Math.max(310,n*24);
  const height = heap ? depth*71+66 : width*.75;
  const positions = values.map((_,i) => {
    if (heap) {
      const level = Math.floor(Math.log2(i+1));
      return [(i+1.5-2**level)*width/2**level, 33+level*71];
    }
    const a = 2*Math.PI*i/n - Math.PI/2;
    return n === 1 ? [width/2,height/2] : [width/2+(width/2-36)*Math.cos(a),height/2+(height/2-36)*Math.sin(a)];
  });
  const edges = heap ? values.slice(1).map((_,i) => [i>>1,i+1]) :
    s.graph.flatMap((neighbors,i) => neighbors.map(j => [i,j]))
      .sort(([a],[b]) => Number(a === s.current) - Number(b === s.current));
  return <>
    <p className="ld-caption">{heap ? 'Min-heap · root at the top' :
      'Current vertex ' + s.current + ' → ' + (s.graph[s.current].join(', ') || 'no outgoing edges')}</p>
    <div className="ld-canvas">
      <svg role="img" aria-label={heap ? 'Heap levels ' + values.join(', ') : 'Graph with active vertex ' + s.current}
        viewBox={'0 0 ' + width + ' ' + height} style={{width, minWidth:width}}>
        <defs><marker id={marker} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5 Z" fill="#f9c677" />
        </marker></defs>
        {edges.map(([i,j],k) => {
          const [x,y] = positions[i], [u,v] = positions[j];
          const focus = !heap && i === s.current;
          const d = Math.hypot(u-x,v-y);
          const line = d ? 'M'+x+' '+y+' L'+(u-(u-x)*21/d)+' '+(v-(v-y)*21/d) :
            'M'+(x-10)+' '+(y-12)+' c-24 -30 44 -30 21 -2';
          return <path key={k} d={line} fill="none" stroke={focus ? '#f9c677' : '#56486f'}
            strokeWidth={focus ? 3 : 1.6} markerEnd={focus ? 'url(#'+marker+')' : undefined}/>;
        })}
        {positions.map(([x,y],i) => {
          const active = heap ? s.active.includes(i) : i === s.current;
          const next = !heap && s.added.includes(i);
          return <g transform={'translate('+x+' '+y+')'} key={i}>
            <circle r={heap ? 23 : 18} strokeWidth="2" stroke={active ? '#e8cbff' : next ? '#f9c677' : '#786595'}
              fill={active ? '#7946c4' : next ? '#744815' : s.dist?.[i]>=0 ? '#443268' : '#19162b'}/>
            <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="white">{values[i]}</text>
          </g>;
        })}
      </svg>
    </div>
    {s.queue && <p className="ld-caption">Queue · {s.queue.join(' → ') || 'empty'} · Destination {s.end}</p>}
  </>;
}

function Route({scene:{points,start}}) {
  const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
  const unit = 36;
  const x = a => 18+(a-Math.min(...xs))*unit;
  const y = b => 18+(Math.max(...ys)-b)*unit;
  const pos = points.map(([a,b])=>[x(a),y(b)]);
  const [u,v] = pos.at(-1);
  const width = x(Math.max(...xs))+18, height = y(Math.min(...ys))+18;
  return <div>
    <p className="ld-caption">Flight path · amber marks the current position</p>
    <div className="ld-canvas">
      <svg width={width} height={height} style={{minWidth:width}} role="img" aria-label={'Coordinates ' + points.map(p=>p.join(',')).join(' then ')}>
        <polyline points={pos.join(' ')} stroke="#9273ca" strokeWidth="3" fill="none" />
        <polyline points={pos.slice(start).join(' ')} stroke="#70e0b8" strokeWidth="5" fill="none" />
        {pos.map(([a,b],i)=><circle key={i} cx={a} cy={b} r="4" fill="#ddd6fe"/>)}
        <circle cx={u} cy={v} r="8" stroke="#ffdc88" strokeWidth="3" fill="#614420"/>
      </svg>
    </div>
  </div>;
}

function Diagram({scene:s}) {
  switch (s.kind) {
    case 'dp': return <Strip caption={s.caption + ' · use the amber cells to fill the violet cell'} values={s.values}
      mark={i => i === s.focus ? ['ld-active','Write '+i] : s.sources.includes(i) ? ['ld-source','Read '+i] : []}/>;
    case 'window': return <Window scene={s}/>;
    case 'links': return <>
      <Strip caption="Reversed chain · previous" values={s.prefix} linked mark={i=>!i && ['ld-active','Head']}/>
      <Strip caption="Remaining chain · saved next" values={s.rest} linked mark={i=>!i && ['ld-source','Next']}/>
    </>;
    case 'heap':
    case 'graph': return <Nodes scene={s}/>;
    case 'route': return <Route scene={s}/>;
    case 'branches': return <>
      <p className="ld-caption">Running totals · add or subtract {s.value}</p>
      <div className="ld-forks">{s.branches.map(([from,a,b])=><div key={from}>
        <b>{from}</b><div>↙　↘</div><span>+ {s.value}　− {s.value}</span>
        <div><b>{a}</b> <b>{b}</b></div>
      </div>)}</div>
      {!!s.more && <p className="ld-caption">{s.more} more parent totals included in the count</p>}
    </>;
    case 'bits': return <div className="ld-bits">
      {['Previous','XOR','Result'].map((label,i)=><Fragment key={label}><span>{label}</span>
        {[16,8,4,2,1].map(bit=><b key={bit} className={bit & s.x ? 'ld-active' : ''}>{Number(Boolean([s.before,s.x,s.mask][i] & bit))}</b>)}
      </Fragment>)}
    </div>;
    default: return null;
  }
}

export default function LessonDiagram({scene}) {
  return <div className="lesson-diagram"><Diagram scene={scene}/></div>;
}
