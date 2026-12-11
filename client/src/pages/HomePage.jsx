import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { problemBank, roadmapTracks } from '../data/problemBank';
import { guidedLessons } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, hasTracedLesson, readLessonProgress, recentSolves } from '../utils/learningProgress';

export default function HomePage() {
  const solved = new Set(getLearnerSolvedSlugs());
  const dailyProblem = problemBank[Math.floor(Date.now() / 86400000) % problemBank.length];
  const nextProblem = problemBank.find(({ slug }) => !solved.has(slug));
  const available = guidedLessons.filter(({ problemSlug }) => !solved.has(problemSlug));
  const lesson = available.find(({ id }) => readLessonProgress(id).started) || available[0];
  let next = { label: 'Review your progress', path: '/dashboard' };
  if (lesson && hasTracedLesson(lesson.id)) next = { label: `Practice ${lesson.problemTitle}`, path: `/problems/${lesson.problemSlug}` };
  else if (lesson) next = { label: readLessonProgress(lesson.id).started ? 'Resume lesson' : 'Start your first lesson', path: lesson.path };
  else if (nextProblem) next = { label: `Practice ${nextProblem.title}`, path: `/problems/${nextProblem.slug}` };
  const solvedCount = problemBank.filter(({ slug }) => solved.has(slug)).length;
  const activity = recentSolves(problemBank).slice(0, 3);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Today</h1>
          <p className="mt-2 text-sm text-slate-300">Learn a pattern, trace an example, and solve a problem.</p>
        </div>
        <Link to="/dashboard" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-cyan-200 hover:text-white"><CheckCircle2 size={16} /> {solvedCount} of {problemBank.length} problems solved</Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <article className="rounded-xl border border-cyan-500/30 bg-cyan-400/5 p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-medium text-cyan-200"><BookOpen size={16} /> {lesson ? 'Guided lesson' : 'Continue learning'}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">{lesson?.title || nextProblem?.track || 'Practice complete'}</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{lesson?.description || 'Build on what you’ve learned with another practice problem.'}</p>
          <Link to={next.path} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{next.label} <ArrowRight size={16} /></Link>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
          <p className="text-sm font-medium text-slate-300">Daily challenge</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{dailyProblem.title}</h2>
          <p className="mt-2 text-sm text-slate-300">{dailyProblem.track} · {dailyProblem.difficulty}</p>
          <Link to={`/problems/${dailyProblem.slug}`} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-4 text-sm font-semibold text-slate-100 hover:bg-slate-800">{solved.has(dailyProblem.slug) ? 'Revisit challenge' : 'Open challenge'} <ArrowRight size={16} /></Link>
        </article>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-white">Explore patterns</h2>
            <Link to="/roadmap" className="text-sm font-medium text-cyan-200 hover:text-white">Open roadmap</Link>
          </div>
          <ul className="divide-y divide-slate-800">
            {roadmapTracks.slice(0, 4).map((track) => (
              <li key={track.id}>
                <Link to={track.lesson || `/problems?track=${encodeURIComponent(track.title)}`} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm text-slate-200 hover:text-white">
                  <span>{track.title}</span><span className="text-slate-400">{track.problemSlugs.filter((slug) => solved.has(slug)).length}/{track.problemSlugs.length} solved</span>
                </Link>
              </li>
            ))}
          </ul>
        </article>

        <div className="space-y-4">
          <Link to="/visualizers" className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-5 font-medium text-slate-100 hover:border-cyan-500/50"><Layers size={18} className="text-cyan-300" /> Visualizer lab <ArrowRight size={16} className="ml-auto" /></Link>
          {activity.length > 0 && <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="font-semibold text-white">Recently solved</h2>
            <ul className="mt-2 space-y-2">
              {activity.map(({ slug, title }) => <li key={slug}><Link to={`/problems/${slug}`} className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-cyan-200"><CheckCircle2 size={15} className="text-emerald-300" /> {title}</Link></li>)}
            </ul>
          </article>}
        </div>
      </div>
    </section>
  );
}
