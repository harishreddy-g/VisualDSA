import { learningPlan } from '../studio/plan';
import { progressRows, reviewQueue } from '../studio/progress';
import { Link } from 'react-router-dom';
import { ArrowDownWideNarrow, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Layers, MoveHorizontal, Search } from 'lucide-react';
import { problemBank, allTracks as roadmapTracks } from '../data/problemBank';
import { guidedLessons } from '../data/guidedLessons';
import { getLearnerSolvedSlugs, hasTracedLesson, readLessonProgress, recentSolves } from '../utils/learningProgress';
import './today.css';

const patternIcons = [Layers, MoveHorizontal, Search, ArrowDownWideNarrow];

// The two illuminated branches trace a search for 1 in a binary search tree.
function SearchTree() {
  return (
    <div className="search-tree" aria-hidden="true">
      <div className="tree-floor" />
      <svg viewBox="0 0 100 60" fill="none" className="tree-branches">
        <path d="M50 10 C50 22 73 15 73 30 M27 30 C27 40 37 38 37 50 M73 30 C73 40 63 38 63 50 M73 30 C73 41 89 38 89 50" />
        <path className="lit-branch" d="M50 10 C50 22 27 15 27 30 C27 41 11 38 11 50" />
      </svg>
      {[[8], [3, 10], [1, 6, 9, 14]].map((row, depth) => (
        <div className="tree-level" key={depth} data-depth={depth}>
          {row.map(value => <span className="glass-block" key={value}><b>{value}</b></span>)}
        </div>
      ))}
    </div>
  );
}

function ArrayTiles() {
  return (
    <div aria-hidden="true" className="array-tiles">
      {[2, 7, 11, 15, 0, 1, 2, 3].map((number, index) => (
        <span className="glass-block" key={index}><b>{number}</b></span>
      ))}
    </div>
  );
}

function LinkedBlocks() {
  return (
    <div className="linked-blocks" aria-hidden="true">
      <span className="glass-block" /><span className="glass-block" /><span className="glass-block" />
    </div>
  );
}

export default function HomePage() {
  const solved = new Set(getLearnerSolvedSlugs());
  const due = reviewQueue().filter(item => item.dueNow);
  const dailyProblem = problemBank[Math.floor(Date.now() / 86400000) % problemBank.length];
  const nextProblem = problemBank.find(({ slug }) => !solved.has(slug));
  const available = guidedLessons.filter(({ problemSlug }) => !solved.has(problemSlug));
  const lesson = available.find(({ id }) => readLessonProgress(id).started) || available[0];
  let next = { label: 'Review your progress', path: '/dashboard' };
  if (lesson && hasTracedLesson(lesson.id)) next = { label: `Practice ${lesson.problemTitle}`, path: `/problems/${lesson.problemSlug}` };
  else if (lesson) next = { label: readLessonProgress(lesson.id).started ? 'Resume lesson' : 'Start your first lesson', path: lesson.path };
  else if (nextProblem) next = { label: `Practice ${nextProblem.title}`, path: `/problems/${nextProblem.slug}` };
  const recommendation=learningPlan(progressRows()).queue[0];
  const suggested = recommendation && recommendation.label !== 'Learn & visualize' ? recommendation : null;
  if (suggested) next = { label:suggested.label, path:suggested.url };
  const solvedCount = problemBank.filter(({ slug }) => solved.has(slug)).length;
  const activity = recentSolves(problemBank).slice(0, 3);

  return (
    <section className="today">
      <header className="practice-hero">
        <div className="hero-copy">
          <h1>Practice <span>algorithms</span></h1>
          <p>Learn a pattern visually. Practice it in code. Improve with feedback on your solution.</p>
          <div className="hero-actions">
            <Link to="/problems" className="browse-button">Browse problems <ArrowRight /></Link>
            <Link to="/dashboard" className="solve-count">
              <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" strokeWidth="6">
                <circle cx="20" cy="20" r="16" stroke="var(--track)" />
                {solvedCount > 0 && (
                  <circle cx="20" cy="20" r="16" stroke="currentColor" strokeLinecap="round"
                    pathLength="100" strokeDasharray={`${100 * solvedCount / problemBank.length} 100`} transform="rotate(-90 20 20)" />
                )}
              </svg>
              {solvedCount} of {problemBank.length} problems solved
            </Link>
          </div>
          {due.length > 0 && suggested?.label !== 'Review' && <Link className="review-link" to={'/studio/review/' + due[0].slug}>{due.length} due for review →</Link>}
        </div>
        <SearchTree />
      </header>

      <div className="today-grid featured">
        <article className="today-card lesson-card">
          <div className="card-copy">
            <p className="card-label"><BookOpen /> Your next step</p>
            <h2>{problemBank.find(p => p.slug === suggested?.slug)?.title || lesson?.title || nextProblem?.title || 'Practice complete'}</h2>
            <p>{suggested?.reason || lesson?.description || 'Build on what you’ve learned with another practice problem.'}</p>
            <Link to={next.path} className="card-action">{next.label} <ArrowRight /></Link>
          </div>
          <ArrayTiles />
        </article>

        <article className="today-card challenge-card">
          <div className="card-copy">
            <p className="card-label"><CalendarDays /> Daily challenge</p>
            <h2>{dailyProblem.title}</h2>
            <p className="challenge-meta">{dailyProblem.track}
              <span className={'level level-' + dailyProblem.difficulty.toLowerCase()}>{dailyProblem.difficulty}</span>
            </p>
            <Link to={`/problems/${dailyProblem.slug}`} className="card-action">
              {solved.has(dailyProblem.slug) ? 'Revisit challenge' : 'Open challenge'} <ArrowRight />
            </Link>
          </div>
        </article>
      </div>

      <div className="today-grid practice-links">
        <article className="today-card patterns">
          <div className="patterns-heading">
            <h2>Explore patterns</h2>
            <Link to="/roadmap" className="card-action">Open roadmap <ArrowRight /></Link>
          </div>
          <ul>
            {roadmapTracks.slice(0, 4).map((track, index) => {
              const Icon = patternIcons[index];
              const completed = track.problemSlugs.filter(slug => solved.has(slug)).length;
              const total = track.problemSlugs.length;
              return (
                <li key={track.id}>
                  <Link to={track.lesson || `/problems?track=${encodeURIComponent(track.title)}`}>
                    <Icon />
                    <span>{track.title}</span>
                    <span className="pattern-meter" aria-hidden="true"><span style={{ width: `${completed / total * 100}%` }} /></span>
                    <span className="pattern-count">{completed} / {total}<span className="sr-only"> solved</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </article>
        <div className="practice-aside">
          <Link to="/visualizers" className="today-card lab-link">
            <Layers /> Visualizer lab <LinkedBlocks /><ArrowRight />
          </Link>
          <article className="today-card recent">
            <h2>Recently solved</h2>
            {activity.length ? (
              <ul>
                {activity.map(({ slug, title }) => (
                  <li key={slug}><Link to={`/problems/${slug}`}><CheckCircle2 />{title}</Link></li>
                ))}
              </ul>
            ) : <p>Your first solve will appear here.</p>}
          </article>
        </div>
      </div>
    </section>
  );
}
