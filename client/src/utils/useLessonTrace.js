import { useEffect, useState } from 'react';
import { useAccess, useVisualizerAction } from '../context/AccessContext';
import { hasTracedLesson, saveLessonProgress, syncLessonCompletion } from './learningProgress';
import { lessons, recordEvent } from '../studio/progress';
import { prediction } from '../studio/predict';

export function useLessonTrace(lessonId, input, steps, savedIndex, interval = 800) {
  const { token } = useAccess();
  const play = useVisualizerAction();
  const lastIndex = steps.length - 1;
  const [stepIndex, setStepIndex] = useState(() => Math.min(Math.max(0, Number.isInteger(savedIndex) ? savedIndex : 0), lastIndex));
  const [playing, setPlaying] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [answer, setAnswer] = useState(null);
  const slug = lessons.find(lesson => lesson.id === lessonId)?.problemSlug;
  const question = predicting && !answer && prediction(slug, steps, stepIndex);
  const finished = stepIndex === lastIndex;

  useEffect(() => {
    saveLessonProgress(lessonId, { input, step: stepIndex, started: true });
  }, [lessonId, input, stepIndex]);

  useEffect(() => {
    if (!finished || !token) return;
    saveLessonProgress(lessonId, { traced: true });
    if (slug) recordEvent(slug, 'trace', true);
    syncLessonCompletion(lessonId).catch(() => {});
  }, [lessonId, finished, slug, token]);

  useEffect(() => {
    if (!token) {
      setPlaying(false);
      setPredicting(false);
      return;
    }
    if (!playing || finished || predicting) return undefined;
    const timer = setTimeout(() => setStepIndex((current) => current + 1), interval);
    return () => clearTimeout(timer);
  }, [playing, finished, stepIndex, interval, predicting, token]);

  function seek(index) {
    setPlaying(false);
    setAnswer(null);
    setStepIndex(index);
  }

  function togglePlayback() {
    if (finished) setStepIndex(0);
    setPlaying(finished || !playing);
  }

  function guess(value) {
    const passed = question.answer === value;
    recordEvent(slug, 'predict', passed, question.prompt + ' · ' + value + ' → ' + question.answer);
    setAnswer({ ...question, value, passed, before: steps[stepIndex] });
    setStepIndex(stepIndex + 1);
  }

  function togglePrediction() {
    seek(finished && !predicting ? 0 : stepIndex);
    setPredicting(!predicting);
  }

  return {
    step: steps[stepIndex], stepIndex, lastIndex, playing, traced: finished || hasTracedLesson(lessonId),
    // Switching a preset resets the preview without starting playback.
    withPlaybackAccess: play,
    seek: index => index === 0 ? seek(0) : play(seek)(index),
    togglePlayback: play(togglePlayback), slug, predicting, togglePrediction: play(togglePrediction),
    question, answer, guess: play(guess), continuePrediction: play(() => setAnswer(null)),
  };
}
