import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, Search } from 'lucide-react';
import { apiFetch } from '../config/api';
import { getAllTags, getAllTracks, getStoredSlugs, mergeProblemLists, problemBank, setStoredSlugs } from '../data/problemBank';
import { getLearnerSolvedSlugs } from '../utils/learningProgress';

const difficultyStyles = {
  Easy: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30',
  Medium: 'text-amber-300 bg-amber-400/10 border-amber-400/30',
  Hard: 'text-rose-300 bg-rose-400/10 border-rose-400/30',
};
const desktopGrid = 'lg:grid-cols-[64px_minmax(0,1fr)_100px_150px_150px_50px] lg:gap-3 lg:px-4';

export default function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [problems, setProblems] = useState(problemBank);
  const [count,setCount]=useState(40);
  const [bookmarks, setBookmarks] = useState(() => getStoredSlugs('bookmarks'));
  const solvedSet = new Set(getLearnerSolvedSlugs());
  const bookmarkSet = new Set(bookmarks);
  const filters = [
    { key: 'difficulty', label: 'Difficulty', empty: 'All difficulties', options: ['Easy', 'Medium', 'Hard'] },
    { key: 'status', label: 'Status', empty: 'All statuses', options: ['Todo', 'Solved', 'Bookmarked'] },
    { key: 'track', label: 'Track', empty: 'All tracks', options: getAllTracks(problems) },
    { key:'type', label:'Practice type', empty:'All exercises', options:['Core','Applied'] },
    { key: 'tag', label: 'Tag', empty: 'All tags', options: getAllTags(problems) },
  ];

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/problems?compact=1', { signal: controller.signal })
      .then((remote) => { if (Array.isArray(remote)) setProblems(mergeProblemLists(remote)); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function changeFilter(key, value) {
    setCount(40);
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function toggleBookmark(slug) {
    const next = bookmarks.includes(slug) ? bookmarks.filter((item) => item !== slug) : [...bookmarks, slug];
    setStoredSlugs('bookmarks', next);
    setBookmarks(next);
  }

  const search = searchParams.get('q') || '';
  const query = search.trim().toLowerCase();
  const difficulty = searchParams.get('difficulty');
  const tag = searchParams.get('tag');
  const requestedTrack = searchParams.get('track');
  const track = requestedTrack === 'Binary Search' ? 'Searching' : requestedTrack;
  const status = searchParams.get('status');
  const filtered = problems.filter((problem) => {
    const matchesSearch = !query || [problem.title, problem.pattern, problem.track, ...(problem.tags || [])]
      .some((entry) => entry?.toLowerCase().includes(query));
    const solved = solvedSet.has(problem.slug);
    const matchesStatus = !status || (status === 'Solved' && solved) || (status === 'Todo' && !solved) || (status === 'Bookmarked' && bookmarkSet.has(problem.slug));
    const applied=problem.applied&&problem.baseSlug!==problem.slug;
    if(searchParams.get('type') && searchParams.get('type')!==(applied?'Applied':'Core')) return false;
    return matchesSearch && matchesStatus && (!difficulty || problem.difficulty === difficulty)
      && (!track || problem.track === track) && (!tag || problem.tags?.includes(tag));
  });

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Practice problems</h1>
          <p className="mt-2 text-sm text-slate-300">Write a solution and submit it for feedback. <Link className="text-cyan-200" to="/problems?tag=Real-world+practice">Try real-world problems →</Link></p>
        </div>
        <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200">{problems.filter(({ slug }) => solvedSet.has(slug)).length} of {problems.length} solved</span>
      </header>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-950/80 p-3 sm:p-4">
          <div className="relative w-full lg:min-w-52 lg:flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => changeFilter('q', event.target.value)} aria-label="Search problems" placeholder="Search title, pattern, or tag" className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 text-base text-slate-100 sm:text-sm" />
          </div>
          {filters.map(({ key, label, empty, options }) => (
            <select key={key} aria-label={label} value={(key === 'track' ? track : searchParams.get(key)) || ''} onChange={(event) => changeFilter(key, event.target.value)} className="h-10 max-w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-sm text-slate-200">
              <option value="">{empty}</option>
              {options.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          ))}
          {searchParams.size > 0 && <button onClick={() => setSearchParams({}, { replace: true })} className="min-h-10 px-2 text-sm font-medium text-cyan-200 hover:text-white">Clear filters</button>}
        </div>

        <div aria-hidden="true" className={`hidden border-b border-slate-800 bg-slate-950 py-3 text-xs font-medium text-slate-300 lg:grid ${desktopGrid}`}>
          {['Status', 'Title', 'Difficulty', 'Pattern', 'Track', 'Save'].map((label) => <span key={label}>{label}</span>)}
        </div>
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-slate-300">No problems match these filters.</p>}
        <ul aria-label="Problems">
          {filtered.slice(0,count).map((problem) => {
            const solved = solvedSet.has(problem.slug);
            const bookmarked = bookmarkSet.has(problem.slug);
            return (
              <li key={problem.slug} className={`grid grid-cols-[20px_minmax(0,1fr)_minmax(0,4rem)_40px] items-center gap-2 border-b border-slate-800 px-3 py-2.5 text-sm last:border-b-0 hover:bg-slate-800/40 ${desktopGrid}`}>
                <span><span className="sr-only">{solved ? 'Solved' : 'To do'}</span>{solved ? <CheckCircle2 size={16} className="text-emerald-300" /> : <Circle size={15} className="text-slate-500" />}</span>
                <div className="min-w-0">
                  <Link to={`/problems/${problem.slug}`} className="break-words font-semibold text-slate-100 hover:text-cyan-200">{problem.title}</Link>
                  <p className="mt-0.5 truncate text-xs text-slate-400 lg:hidden">{problem.track || problem.tags?.join(' · ')}</p>
                  <p className="mt-0.5 hidden text-xs text-slate-400 lg:block">{problem.tags?.join(' · ')}</p>
                </div>
                <span className={`w-fit rounded-md border px-1.5 py-1 text-xs font-bold sm:px-2 ${difficultyStyles[problem.difficulty]}`}>{problem.difficulty}</span>
                <span className="hidden truncate text-slate-300 lg:block">{problem.pattern || '—'}</span>
                <span className="hidden truncate text-slate-400 lg:block">{problem.track || '—'}</span>
                <button onClick={() => toggleBookmark(problem.slug)} aria-label={`Bookmark ${problem.title}`} aria-pressed={bookmarked} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-700 text-slate-400 hover:border-amber-400/50 hover:text-amber-200">
                  {bookmarked ? <BookmarkCheck size={16} className="text-amber-300" /> : <Bookmark size={16} />}
                </button>
              </li>
            );
          })}
        </ul>
        {count<filtered.length && <button className="min-h-12 w-full bg-violet-950/50 text-sm text-violet-100" onClick={()=>setCount(count+40)}>Show more · {count} of {filtered.length}</button>}
      </div>
    </section>
  );
}
