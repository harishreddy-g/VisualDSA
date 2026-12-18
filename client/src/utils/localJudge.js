import workerSource from './localJudgeWorker.js?raw';

const timeoutMs = 2500;
const frameHtml = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'">
<script>
  addEventListener('message', (event) => {
    if (event.source !== parent || !event.ports[0]) return;
    const port = event.ports[0];
    const source = ${JSON.stringify(workerSource).replace(/</g, '\\u003c')};
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    try {
      const worker = new Worker(url);
      const finish = (result) => {
        clearTimeout(timer);
        worker.terminate();
        port.postMessage(result);
      };
      const timer = setTimeout(() => finish({ status: 'Time Limit Exceeded', message: 'Execution exceeded the time limit.', results: [] }), ${timeoutMs});
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ status: 'Runner Unavailable', message: 'The browser could not start the JavaScript runner.', results: [] });
      worker.postMessage(event.data);
    } catch {
      port.postMessage({ status: 'Runner Unavailable', message: 'The browser could not start the JavaScript runner.', results: [] });
    } finally {
      URL.revokeObjectURL(url);
    }
  }, { once: true });
</script>`;

export async function runJavaScriptLocally(code, functionName, testCases, { compare, signal, trace = false, measure = false, edit } = {}) {
  const unavailable = { status: 'Runner Unavailable', message: 'The local JavaScript runner is unavailable for this problem.', results: [], source: 'local' };
  if (!/^[\p{ID_Start}_$][\p{ID_Continue}$]*$/u.test(functionName || '') || !testCases.length || signal?.aborted) return unavailable;

  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Local JavaScript runner';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.srcdoc = frameHtml;
    const channel = new MessageChannel();
    let timer;

    function finish(result) {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      channel.port1.close();
      channel.port2.close();
      frame.remove();
      resolve({ ...result, source: 'local' });
    }

    function abort() { finish(unavailable); }

    signal?.addEventListener('abort', abort, { once: true });
    channel.port1.onmessage = ({ data }) => finish(data);
    frame.onload = () => frame.contentWindow.postMessage({ code, functionName, testCases, compare, trace, measure, edit }, '*', [channel.port2]);
    timer = setTimeout(() => finish(unavailable), timeoutMs + 3000);
    document.body.append(frame);
  });
}

export function createLocalAnalysis(problem) {
  const approach = problem?.approach;
  if (!approach) {
    return {
      timeComplexity: 'O(?)',
      spaceComplexity: 'O(?)',
      explanation: problem?.hints?.join(' ') || 'Trace the operations on a small input and compare how many times each value is visited as the input grows.',
      approaches: [],
      codeReview: 'Run the smallest legal case first. Compare it with a larger case in the cost simulator. Two timings alone cannot establish Big O.',
      source: 'local',
    };
  }

  return {
    timeComplexity: approach.timeComplexity,
    spaceComplexity: approach.spaceComplexity,
    explanation: approach.explanation,
    approaches: [
      {
        name: approach.title,
        complexity: `${approach.timeComplexity} time, ${approach.spaceComplexity} space`,
        description: approach.explanation,
      },
    ],
    codeReview: `Target pattern: ${problem.pattern || problem.track || 'DSA pattern'}. Make sure the implementation matches the expected return shape.`,
    source: 'local',
  };
}
