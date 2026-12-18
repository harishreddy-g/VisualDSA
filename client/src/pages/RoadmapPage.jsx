import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { problemBank, allTracks as roadmapTracks } from '../data/problemBank';
import { trackExamples } from '../data/patternLessons';
import { arraysLesson, getProblemLesson, twoPointersLesson } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, hasTracedLesson, readLessonProgress } from '../utils/learningProgress';

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem('roadmapProgress') || '{}');
  } catch {
    return {};
  }
}

export default function RoadmapPage() {
  const [progress, setProgress] = useState(readProgress);
  const solvedSlugs = getLearnerSolvedSlugs();
  const solvedSet = useMemo(() => new Set(solvedSlugs), [solvedSlugs]);
  const problemBySlug = useMemo(() => new Map(problemBank.map((problem) => [problem.slug, problem])), []);
  const solvedInRoadmap = problemBank.filter((problem) => solvedSet.has(problem.slug)).length;

  const toggleTrack = (trackId) => {
    setProgress((current) => {
      const next = { ...current, [trackId]: !current[trackId] };
      localStorage.setItem('roadmapProgress', JSON.stringify(next));
      return next;
    });
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Learning roadmap</h1>
          <p className="mt-2 text-sm text-slate-300">{roadmapTracks.length} tracks · {solvedInRoadmap} of {problemBank.length} problems solved</p>
        </div>
        <Link to="/problems" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-4 text-sm font-semibold text-slate-200 hover:bg-slate-900">Browse problems <ArrowRight size={15} /></Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[getProblemLesson('binary-search'), arraysLesson, twoPointersLesson].map((lesson) => {
          const traced = hasTracedLesson(lesson.id);
          const action = traced ? 'Revisit' : readLessonProgress(lesson.id).started ? 'Resume' : 'Start';
          return (
            <article key={lesson.id} className="rounded-xl border border-cyan-500/30 bg-cyan-400/5 p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-white"><BookOpen size={19} className="shrink-0 text-cyan-300" /> {lesson.title}</h2>
              <p className="mt-1 text-sm text-slate-300">{traced ? 'Example traced' : 'Interactive lesson'} · {solvedSet.has(lesson.problemSlug) ? `${lesson.problemTitle} solved` : `Practice ${lesson.problemTitle}`}</p>
              <Link to={lesson.path} aria-label={`${action} ${lesson.label.toLowerCase()}`} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200">{action} lesson <ArrowRight size={15} /></Link>
            </article>
          );
        })}
      </div>

      <div className="space-y-3">
        {roadmapTracks.map((track, index) => {
          const trackProblems = track.problemSlugs.map((slug) => problemBySlug.get(slug)).filter(Boolean);
          const example = trackExamples[track.title];
          const solvedCount = trackProblems.filter((problem) => solvedSet.has(problem.slug)).length;
          const percent = trackProblems.length ? Math.round((solvedCount / trackProblems.length) * 100) : 0;

          return (
            <motion.article
              key={track.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="rounded-lg border border-slate-800 bg-slate-900/70"
            >
              <div className="grid gap-4 p-5 lg:grid-cols-[240px_1fr_150px] lg:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 text-xs font-bold text-slate-400">
                      {index + 1}
                    </span>
                    <h2 className="font-bold text-white">{track.title}</h2>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{track.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {track.tags.map((tag) => (
                      <Link
                        key={tag}
                        to={`/problems?tag=${encodeURIComponent(tag)}`}
                        className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {trackProblems.length>15&&<Link className="text-sm text-cyan-200" to={'/problems?track='+encodeURIComponent(track.title)}>All {trackProblems.length} exercises →</Link>}
                    {trackProblems.slice(0,15).map((problem) => {
                      const solved = solvedSet.has(problem.slug);
                      return (
                        <Link
                          key={problem.slug}
                          to={`/problems/${problem.slug}`}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm transition hover:border-slate-700"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <CheckCircle2 size={14} className={solved ? 'shrink-0 text-emerald-400' : 'shrink-0 text-slate-700'} />
                            <span className="truncate text-slate-200">{problem.title}</span>
                          </span>
                          <span
                            className={`ml-2 shrink-0 text-xs font-semibold ${
                              problem.difficulty === 'Easy' ? 'text-emerald-300' : problem.difficulty === 'Medium' ? 'text-amber-300' : 'text-rose-300'
                            }`}
                          >
                            {problem.difficulty}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{solvedCount}/{trackProblems.length} solved</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${percent}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {example && <Link className="inline-flex min-h-9 items-center gap-2 text-sm text-cyan-200" to={'/studio/learn/' + example}><BookOpen size={14}/> Visual lesson</Link>}
                    {(track.lesson || track.visualizer) && <Link to={track.lesson || track.visualizer} className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50">
                      {track.lesson ? <BookOpen size={13} /> : <Layers size={13} />}
                      {track.lesson ? 'Lesson' : 'Visualize'}
                    </Link>}
                    {track.lesson ? <span className="flex min-h-9 items-center text-xs font-medium text-slate-300">{hasTracedLesson(track.id) ? 'Example traced' : 'Trace an example'}</span> : <button
                      onClick={() => toggleTrack(track.id)}
                      aria-label={`Mark ${track.title} reviewed`}
                      aria-pressed={Boolean(progress[track.id])}
                      className={`min-h-9 rounded-lg px-2 text-xs font-bold ${
                        progress[track.id] ? 'bg-emerald-400 text-slate-950' : 'border border-slate-700 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {progress[track.id] ? 'Reviewed' : 'Mark reviewed'}
                    </button>}
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
