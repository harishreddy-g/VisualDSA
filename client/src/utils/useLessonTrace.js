import { useEffect, useState } from 'react';
import { hasTracedLesson, saveLessonProgress, syncLessonCompletion } from './learningProgress';

export function useLessonTrace(lessonId, input, steps, savedIndex, interval = 800) {
  const lastIndex = steps.length - 1;
  const [stepIndex, setStepIndex] = useState(() => Math.min(Math.max(0, Number.isInteger(savedIndex) ? savedIndex : 0), lastIndex));
  const [playing, setPlaying] = useState(false);
  const finished = stepIndex === lastIndex;

  useEffect(() => {
    saveLessonProgress(lessonId, { input, step: stepIndex, started: true });
  }, [lessonId, input, stepIndex]);

  useEffect(() => {
    if (!finished) return;
    saveLessonProgress(lessonId, { traced: true });
    syncLessonCompletion(lessonId).catch(() => {});
  }, [lessonId, finished]);

  useEffect(() => {
    if (!playing || finished) return undefined;
    const timer = setTimeout(() => setStepIndex((current) => current + 1), interval);
    return () => clearTimeout(timer);
  }, [playing, finished, stepIndex, interval]);

  function seek(index) {
    setPlaying(false);
    setStepIndex(index);
  }

  function togglePlayback() {
    if (finished) setStepIndex(0);
    setPlaying(finished || !playing);
  }

  return { step: steps[stepIndex], stepIndex, lastIndex, playing, seek, togglePlayback, traced: finished || hasTracedLesson(lessonId) };
}
