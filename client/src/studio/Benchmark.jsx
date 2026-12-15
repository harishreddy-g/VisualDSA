import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { generatedCases } from './explore';
import { runChecks } from './runner';
import { useAccess } from '../context/AccessContext';

const fmt = (n) => n.toLocaleString('en-US', { maximumSignificantDigits: 4 });
export default function Benchmark({ problem, attempt, settings }) {
  const { requireAccess } = useAccess();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function measure() {
    const control = new AbortController();
    controller.current = control;
    setBusy(true);
    setError('');
    setReport(null);
    try {
      const tests = generatedCases(problem.slug, () => 0.42);
      const run = await runChecks(problem, attempt, tests, control.signal, 'benchmark');
      if (control.signal.aborted) return;
      const timed = run.results.filter((r) => Number.isFinite(r.durationMs));
      if (!timed.length)
        throw Error(
          run.diagnostic || 'No timings available. Make sure the code compiles and finishes on the sample inputs.',
        );
      const mean = timed.reduce((sum, t) => sum + t.durationMs, 0) / timed.length;
      setReport({
        timed, mean, memoryBytes: run.memoryBytes, memoryLabel: run.memoryLabel,
        cpu: run.runtimeMs, local: run.source === 'local',
      });
    } catch (e) {
      if (!control.signal.aborted) setError(e.message);
    } finally {
      if (!control.signal.aborted) setBusy(false);
    }
  }
  const cores = (report?.mean / 1000) * settings.users * settings.rate;
  return (
    <section className="space-y-3 rounded-xl border border-violet-400/30 bg-violet-400/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3>Measure your {attempt.language} solution</h3>
        <button className="primary" disabled={busy} onClick={() => requireAccess('visualizer', measure)}>
          {busy ? 'Measuring…' : report ? 'Measure again' : 'Run benchmark'}
        </button>
      </div>
      {!report && (
        <p className="muted">Time real calls on small examples, excluding compilation and network time.</p>
      )}
      {error && (
        <p role="alert" className="break-all text-rose-300">
          {error}
        </p>
      )}
      {report && (
        <>
          <div role="status" className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="muted">Mean time / call</p>
              <strong>{report.mean > 0 ? fmt(report.mean) + ' ms' : 'Below timer resolution'}</strong>
            </div>
            <div>
              <p className="muted">Cases passed</p>
              <strong>
                {report.timed.filter((t) => t.passed).length} / {report.timed.length}
              </strong>
            </div>
            <div>
              <p className="muted">Projected CPU / day</p>
              <strong>{cores > 0 ? '$' + fmt(cores * 24 * settings.price) : 'Insufficient timing data'}</strong>
            </div>
          </div>
          {Number.isFinite(report.cpu) && <p>Judge CPU for the full process · {fmt(report.cpu)} ms</p>}
          {Number.isFinite(report.memoryBytes) && (
            <p>{report.memoryLabel} · {fmt(report.memoryBytes / 1048576)} MiB</p>
          )}
          <p className="muted">
            These samples use a {report.local ? 'browser worker' : 'sandboxed runner'}.
            Timings vary. {report.memoryBytes ? 'Memory includes runtime overhead. ' : ''}The projection assumes one busy core during each call and{' '}
            {fmt(settings.users * settings.rate)} calls per second at ${settings.price} per core-hour. Only traffic
            and price affect this projection.
          </p>
          <details>
            <summary>See measured inputs</summary>
            {report.timed.map((t) => (
              <div
                key={t.case}
                className="flex flex-wrap justify-between gap-2 border-t border-slate-800 py-2 text-sm"
              >
                <code className="break-all">{JSON.stringify(t.input)}</code>
                <span>
                  {t.passed ? 'Passed' : 'Failed'} ·{' '}
                  {t.durationMs > 0 ? fmt(t.durationMs) + ' ms' : 'Below resolution'}{' '}
                  {t.runs > 1 ? '· ' + t.runs + ' calls' : ''}
                </span>
              </div>
            ))}
          </details>
        </>
      )}
    </section>
  );
}

export function BenchmarkLink() {
  return (
    <p className="muted">
      For real timings,{' '}
      <Link className="link" to="/problems">
        submit a solution
      </Link>{' '}
      and choose Simulate cost → Run benchmark.
    </p>
  );
}
