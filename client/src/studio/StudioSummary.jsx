import { Link } from 'react-router-dom';
import { ArrowRight, Brain, GraduationCap, ScanSearch } from 'lucide-react';
import { progressRows, reviewQueue } from './progress';

export default function StudioSummary() {
  const due = reviewQueue().filter(entry => entry.dueNow);
  const rows = progressRows();
  const ready = rows.find(row => row.ready);
  const mastered = rows.filter(row => row.record.mastered).length;
  return <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-white">Practice studio</h2>
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-200" to="/studio">All tools <ArrowRight size={15} /></Link>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      {[
        ['Understand', Brain, 'Explore 10 real-world simulations', '/studio/lab', 'text-cyan-300'],
        ['Diagnose', ScanSearch, due.length ? due.length + ' due for review today' : 'Trace your code and uncover mistakes', due.length ? '/studio/review/' + due[0].slug : '/studio/diagnose', 'text-amber-300'],
        ['Master', GraduationCap, ready ? ready.problemTitle + ' check is ready' : mastered + ' of ' + rows.length + ' guided problems mastered', ready ? '/studio/change/' + ready.slug : '/studio/master', 'text-violet-300'],
      ].map(([label, Icon, copy, path, color]) => <Link key={label} to={path} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-4 hover:border-slate-600">
        <Icon className={color + ' shrink-0'} size={22} /><div><p className="font-semibold text-white">{label}</p><p className="mt-1 text-sm text-slate-400">{copy}</p></div>
      </Link>)}
    </div>
  </section>;
}
