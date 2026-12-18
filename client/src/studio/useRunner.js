import { useEffect, useRef, useState } from 'react';

export function useRunner() {
  const current = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => current.current?.abort(), []);
  async function run(work) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    try {
      await work(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || 'Unable to run this example.');
    } finally {
      current.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return { busy, run, error, clearError: () => setError('') };
}
