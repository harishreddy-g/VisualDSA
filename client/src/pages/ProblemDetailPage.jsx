import { completeStudyTask } from '../studio/study';
import { useSearchParams } from 'react-router-dom';
import { draftKey, useNote, sharedNote, owner } from '../studio/notebook';
import MockInterview from '../components/MockInterview';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BarChart2,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  Code2,
  Lightbulb,
  Loader2,
  Play,
  Send,
  Sparkles,
  Timer,
  TimerOff,
  XCircle,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../config/api';
import CodeEditor from '../components/CodeEditor';
import AiAssistant from '../components/AiAssistant';
import { editorOptions, submissionRoute, compilerGuidance } from '../utils/attempt';
import { recordEvent } from '../studio/progress';
import TwoSumInputs from '../components/TwoSumInputs';
import { useToast } from '../context/ToastContext';
import { useAccess } from '../context/AccessContext';
import { arraysLesson, getProblemLesson, stackLesson, twoPointersLesson } from '../data/guidedLessons';
import { getLocalProblem, getStoredSlugs, mergeProblemData, setStoredSlugs } from '../data/problemBank';
import { createLocalAnalysis, runJavaScriptLocally } from '../utils/localJudge';
import { activityKey, getLearnerSolvedSlugs, mergeSubmissionHistory, readSubmissions, saveOnlineSolve, saveSubmission } from '../utils/learningProgress';
import { evaluateBrackets, isValidBracketInput } from '../utils/brackets';
import { evaluatePalindrome, isValidPalindromeInput } from '../utils/palindromeTrace';
import { buildTwoSumCase } from '../utils/twoSumTrace';
import { binarySearch, parseSearchInput } from '../utils/searchTrace';
import { palindromeMaxLength } from '../../../shared/validPalindrome.mjs';

const PracticeLab = lazy(() => import('../components/PracticeLab'));
const SubmissionHelp = lazy(() => import('../components/SubmissionHelp'));

const difficultyStyles = {
  Easy: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30',
  Medium: 'text-amber-300 bg-amber-400/10 border-amber-400/30',
  Hard: 'text-rose-300 bg-rose-400/10 border-rose-400/30',
};

const statusStyles = {
  Accepted: 'text-emerald-300',
  'Wrong Answer': 'text-rose-300',
  'Runtime Error': 'text-rose-300',
  'Compile Error': 'text-rose-300',
  'Time Limit Exceeded': 'text-amber-300',
  'Runner Unavailable': 'text-amber-300',
};

const stringCustomTests = {
  [stackLesson.problemSlug]: {
    label: 'Custom bracket string',
    initialValue: '({[]})',
    maxLength: 10_000,
    isValid: isValidBracketInput,
    evaluate: evaluateBrackets,
    error: 'Enter a bracket string containing 1–10,000 characters.',
    hint: 'Try an unmatched opening, a close with an empty stack, or a mismatched pair.',
  },
  [twoPointersLesson.problemSlug]: {
    label: 'Custom string',
    initialValue: 'A,b!b,a',
    maxLength: palindromeMaxLength,
    isValid: isValidPalindromeInput,
    evaluate: evaluatePalindrome,
    error: 'Enter 1–200,000 printable ASCII characters. Spaces are allowed.',
    hint: 'Try mixed case, digits, and a string containing only spaces or punctuation.',
  },
};

function complexityClass(value = '') {
  const normalized = value.replace(/\s/g, '').toLowerCase();
  if (normalized === 'o(1)' || normalized === 'o(logn)') return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300';
  if (normalized === 'o(n)') return 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300';
  if (normalized.includes('nlogn')) return 'border-amber-400/30 bg-amber-400/10 text-amber-300';
  return 'border-violet-400/30 bg-violet-400/10 text-violet-300';
}

function renderDescription(text = '') {
  return text.split('\n').filter(Boolean).map((line, index) => (
    <p key={index} className="mb-3 leading-7 text-slate-300">
      {line.split(/(`[^`]+`)/g).map((part, partIndex) =>
        part.startsWith('`') && part.endsWith('`')
          ? <code key={partIndex} className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-sm text-cyan-200">{part.slice(1, -1)}</code>
          : part
      )}
    </p>
  ));
}

function InterviewTimer({ onExpire }) {
  const [seconds, setSeconds] = useState(30 * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!running) {
      clearInterval(intervalRef.current);
      return undefined;
    }

    intervalRef.current = setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          onExpire();
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [onExpire, running]);

  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const urgent = seconds < 300;

  return (
    <div className={`flex h-9 items-center gap-2 rounded-lg border px-3 font-mono text-sm font-bold ${urgent ? 'border-rose-500/40 bg-rose-500/10 text-rose-300' : 'border-slate-700 bg-slate-900 text-slate-200'}`}>
      <Timer size={14} />
      {minutes}:{secs}
      <button onClick={() => setRunning((value) => !value)} aria-label={running ? 'Pause timer' : 'Start timer'} disabled={seconds === 0} className="text-slate-400 hover:text-white disabled:opacity-50">
        {running ? <TimerOff size={13} /> : <Timer size={13} />}
      </button>
    </div>
  );
}

export default function ProblemDetailPage() {
  const { slug } = useParams();
  const [params,setParams]=useSearchParams();
  const blind=params.has('blind');
  const mock=blind&&params.has('mock');
  const reveal=()=>{setCode(solution);setParams({}, {replace:true});};
  const toast = useToast();
  const { token, requireAccess } = useAccess();
  const [problem, setProblem] = useState(() => getLocalProblem(slug));
  const [loading, setLoading] = useState(!problem);
  const [language, setLanguage] = useState(() => localStorage.getItem('practice-language') || 'JavaScript');
  const [code, setCode] = useState(null);
  const [runners, setRunners] = useState(null);
  const [tutorRequest, setTutorRequest] = useState(null);
  const [activeTab, setActiveTab] = useState('description');
  const [mobilePane, setMobilePane] = useState('problem');
  const [paneWidth, setPaneWidth] = useState(44);
  const splitGrid = useRef(null);
  const execution = useRef(null);
  const [results, setResults] = useState(null);
  const [labOpen, setLabOpen] = useState(false);
  const [labLoaded, setLabLoaded] = useState(false);
  const openLab = () => requireAccess('practice', () => { setLabLoaded(true); setLabOpen(true); });
  useEffect(() => {
    if (!token || !results) {
      setLabOpen(false);
      setLabLoaded(false);
    }
  }, [results, token]);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const previousOwner=useRef(owner());
  useEffect(()=>{
    if(previousOwner.current!==owner()&&previousOwner.current!=='guest'){
      execution.current?.abort();
      setCode(null);
      setAnalysis(null);
      setResults(null);
      setActiveTab('description');
    }
    previousOwner.current=owner();
  },[token]);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [hintCount, setHintCount] = useState(1);
  const [submissions, setSubmissions] = useState(() => readSubmissions(slug));
  const [bookmarks, setBookmarks] = useState(() => getStoredSlugs('bookmarks'));
  const [testMode, setTestMode] = useState('samples');
  const stringTest = stringCustomTests[slug];
  const [customInput, setCustomInput] = useNote(sharedNote(slug,'customInput'), stringTest?.initialValue || '');
  const [customNumbers, setCustomNumbers] = useNote(sharedNote(slug,'customNumbers'), () => ({ numbers: slug === 'binary-search' ? '-1, 0, 3, 5, 9, 12' : '2, 7, 11, 15', target: '9' }));
  const [customJson, setCustomJson] = useNote(sharedNote(slug,'customJson'), () => JSON.stringify(getLocalProblem(slug)?.testCases?.[0]?.input || {}));
  const [inputError, setInputError] = useState('');
  const [browserSubmission, setBrowserSubmission] = useState(false);

  const localTests = problem?.testCases || [];
  const onlineLanguages = runners || problem?.runnerLanguages || [];
  const { choices: languages, starters } = useMemo(() => editorOptions(problem), [problem]);
  const currentLanguage = languages.includes(language) ? language : languages[0] || language;
  const legacyDraft = !token && !blind ? localStorage.getItem('draft:'+slug+':'+currentLanguage) : null;
  const solution = currentLanguage === language && code !== null ? code : localStorage.getItem(draftKey(slug,currentLanguage)+(blind?':blind':'')) ?? legacyDraft ?? starters[currentLanguage] ?? '';
  const busy = running || submitting;
  const lesson = getProblemLesson(slug);
  const isTwoSum = slug === arraysLesson.problemSlug;
  const isBinary = slug === 'binary-search';
  const usesStructuredInput = !isBinary && !isTwoSum && !stringTest && Boolean(getLocalProblem(slug));
  const useBrowserRunner = currentLanguage === 'JavaScript' && localTests.length > 0;
  const canUseCustom = Boolean(isTwoSum || isBinary || stringTest || usesStructuredInput);
  const canChooseSubmissionMode = useBrowserRunner && Boolean(token) && onlineLanguages.includes(currentLanguage);
  const isBookmarked = bookmarks.includes(slug);
  const isSolved = getLearnerSolvedSlugs().includes(slug);

  useEffect(() => {
    const controller = new AbortController();
    function refresh() {
      apiFetch('/practice/languages', { signal: controller.signal }).then(data => {
        if (Array.isArray(data.languages)) setRunners(data.languages);
      }).catch(() => { if (!controller.signal.aborted) setRunners([]); });
    }
    refresh();
    window.addEventListener('online',refresh);
    const timer=setInterval(()=>{if(!document.hidden)refresh();},60000);
    return () => {clearInterval(timer);window.removeEventListener('online',refresh);controller.abort();};
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    let mounted = true;
    apiFetch(`/problems/${slug}`, { signal: controller.signal })
      .then((remoteProblem) => {
        if (mounted && remoteProblem?.slug === slug) setProblem(mergeProblemData(remoteProblem));
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(timeout);
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      controller.abort();
      execution.current?.abort();
    };
  }, [slug]);

  useEffect(() => {
    if (!token || !problem?._id) {
      setSubmissions(readSubmissions(slug));
      return undefined;
    }
    const controller = new AbortController();
    apiFetch(`/problems/${slug}/submissions`, { signal: controller.signal }).then((entries) => {
      if (controller.signal.aborted || token !== localStorage.getItem('token') || !Array.isArray(entries)) return;
      const online = entries.map((entry) => ({ ...entry, source: 'api' }));
      setSubmissions(current=>mergeSubmissionHistory(current.filter(s=>s.source==='api'),online,readSubmissions(slug)));
    }).catch(() => {});
    return () => controller.abort();
  }, [problem?._id, slug, token]);

  function changeCode(value) {
    if (language !== currentLanguage) setLanguage(currentLanguage);
    setCode(value);
    try {localStorage.setItem(draftKey(slug,currentLanguage)+(blind?':blind':''),value);}
    catch {toast.warning('Storage is full. Keep a copy before leaving.');}
  }

  const toggleBookmark = () => {
    setBookmarks((current) => {
      const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug];
      setStoredSlugs('bookmarks', next);
      toast.info(current.includes(slug) ? 'Bookmark removed.' : 'Problem bookmarked.');
      return next;
    });
  };

  const executeCode = (options = {}) => {
    if (options.submit) return requireAccess('submit', () => runCode(options));
    return runCode(options);
  };

  const runCode = async ({ submit = false, practice = browserSubmission } = {}) => {
    if (!problem || execution.current || !solution.trim() || !languages.length) return;
    if (submit && !blind) {
      try { localStorage.setItem(draftKey(slug,currentLanguage),solution); }
      catch { toast.warning('Storage is full. Keep a copy before leaving.'); }
    }
    const custom = !submit && canUseCustom && testMode === 'custom';
    setInputError('');
    const controller = new AbortController();
    execution.current = controller;
    const setBusy = submit ? setSubmitting : setRunning;
    setBusy(true);
    setResults(null);
    setMobilePane('results');
    let canRetryInBrowser = false;

    try {
      let customCase;
      if (custom) {
        let checked;
        if (isTwoSum) checked = buildTwoSumCase(customNumbers.numbers, customNumbers.target);
        else if (isBinary) {
          const parsed = parseSearchInput(customNumbers.numbers, customNumbers.target, 10_000);
          checked = parsed.error ? parsed : { testCase: { input: parsed.input, expected: binarySearch(parsed.input.nums, parsed.input.target) } };
        } else if (usesStructuredInput && !lesson) {
          const { readCase } = await import('../studio/challenges');
          const test = readCase(slug, customJson);
          checked = test.error ? test : { testCase: test };
        } else if (usesStructuredInput) {
          const { buildWalkthroughCase } = await import('../utils/algorithmWalkthroughs');
          checked = buildWalkthroughCase(slug, customJson);
        } else if (stringTest.isValid(customInput)) {
          checked = { testCase: { input: { s: customInput }, expected: stringTest.evaluate(customInput) } };
        } else checked = { error: stringTest.error };
        if (controller.signal.aborted) return;
        if (checked.error) {
          setInputError(checked.error);
          return;
        }
        customCase = checked.testCase;
      }
      const submissionToken = localStorage.getItem('token');
      const signedIn = Boolean(submissionToken);
      const serverSupportsLanguage = onlineLanguages.includes(currentLanguage);
      const route = submissionRoute({ language: currentLanguage, hasBrowserTests: !!localTests.length,
        configured: serverSupportsLanguage, signedIn, browserPractice: practice, submit });
      if (route === 'signin') return requireAccess('submit', () => runCode({ submit, practice }));
      canRetryInBrowser = submit && route === 'account' && useBrowserRunner;
      let data;
      let failure;
      const started = performance.now();
      if (route !== 'browser') {
        const mode = custom ? 'probe' : submit ? 'submit' : 'run';
        const endpoint = route === 'account' ? '/problems/' : '/practice/';
        data = await apiFetch(endpoint + slug + '/' + mode, {
          method: 'POST',
          body: JSON.stringify({ code: solution, language: currentLanguage, cases: custom ? [customCase] : undefined }),
          signal: controller.signal,
        });
        if (!data.status) throw new Error('The compiler service is offline. Start the API and the isolated judge.');
        if (route === 'practice') data.source = 'local';
        if (submit && data.status === 'Compile Error' && !data.diagnostic) {
          const sample = await apiFetch('/practice/' + slug + '/run', {
            method: 'POST', signal: controller.signal, body: JSON.stringify({ code: solution, language: currentLanguage }),
          }).catch(() => null);
          data.diagnostic = sample?.diagnostic;
        }
      } else {
        const testCases = custom ? [customCase]
          : submit ? [...localTests] : localTests.slice(0, problem.sampleCount);
        if (submit) {
          const { generatedCases } = await import('../studio/explore');
          if (getLocalProblem(slug)) {
            for(const test of generatedCases(slug,()=>0.42)){
              if(!testCases.some(item=>JSON.stringify(item.input)===JSON.stringify(test.input)))testCases.push(test);
            }
          }
        }
        data = await runJavaScriptLocally(solution, problem.functionName, testCases, { compare: problem.comparison, signal: controller.signal });
        failure = data.results?.find(item => !item.passed);
        if (submit && data.results.length) {
          const passed = data.results.filter((result) => result.passed).length;
          data.message = `${passed} of ${data.results.length} practice checks passed on this device.`;
          if (data.status === 'Wrong Answer') {
            if (isTwoSum) data.message += ' Check duplicate values, negative numbers, and pairs that include index zero.';
            else if (stringTest) data.message += ` ${stringTest.hint}`;
          }
          data.results = [];
        }
      }

      if (controller.signal.aborted || submissionToken !== localStorage.getItem('token')) return;
      if (!submit && !custom && data.status!=='Runner Unavailable') completeStudyTask('run');
      const kind = submit ? 'submission' : custom ? 'custom' : 'samples';
      setResults({ ...data, kind, code: solution, language: currentLanguage, elapsed: Math.round(performance.now() - started),
        failure: failure || data.results?.find(item => !item.passed), canRetryInBrowser: canRetryInBrowser && data.status === 'Runner Unavailable' });
      if (submit && data.status !== 'Runner Unavailable') {
        const entry = {
          id: data.submission?._id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`),
          status: data.status,
          language: currentLanguage,
          createdAt: data.submission?.createdAt || new Date().toISOString(),
          source: data.source || 'api',
        };
        if (entry.source === 'local') saveSubmission(slug, entry);
        if (entry.status === 'Accepted') {
          if (entry.source === 'local') setStoredSlugs(activityKey('solvedProblems'), [...getStoredSlugs(activityKey('solvedProblems')), slug]);
          else saveOnlineSolve(slug, entry.createdAt);
        }
        setSubmissions((current) => mergeSubmissionHistory([entry], current));
      }
      if (getLocalProblem(slug) && (['Wrong Answer', 'Runtime Error', 'Compile Error', 'Time Limit Exceeded'].includes(data.status) || (submit && data.status === 'Accepted'))) {
        recordEvent(slug, kind, data.status === 'Accepted', currentLanguage + ' · ' + data.status);
      }

      if (submit && data.status === 'Accepted') {
        toast.success('Accepted. Progress saved.');
      }
    } catch (error) {
      if (submit && error.status === 401 && !controller.signal.aborted) {
        return requireAccess('submit', () => runCode({ submit, practice }));
      }
      const message = ['Failed to fetch', 'Request failed'].includes(error.message)
        ? 'Could not reach the compiler. Check the API connection or try JavaScript browser practice.' : error.message;
      if (!controller.signal.aborted) setResults({ status: 'Runner Unavailable', message, language: currentLanguage, code: solution, kind: submit ? 'submission' : 'samples', results: [], canRetryInBrowser });
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      execution.current = null;
    }
  };

  const analyzeCode = async () => {
    if (!problem) return;
    setActiveTab('approach');
    setAnalysisLoading(true);
    try {
      const remote = await apiFetch(`/problems/${slug}/analyze`, {
        method: 'POST',
        body: JSON.stringify({ code: solution, language: currentLanguage }),
      });
      setAnalysis(remote?.source==='gemini'?remote:createLocalAnalysis(problem));
    } catch (error) {
      if (error.status === 401) return requireAccess('assistant', analyzeCode);
      setAnalysis(createLocalAnalysis(problem));
    } finally {
      setAnalysisLoading(false);
    }
  };

  const revealHint = async () => {
    setActiveTab('hints');
    setHintCount((current) => Math.min(current + 1, problem?.hints?.length || 1));
  };

  const onTimerExpire = useCallback(() => {
    toast.warning('Time is up. Your draft is saved.');
  }, [toast]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 size={34} className="mx-auto animate-spin text-cyan-300" />
          <p className="mt-3 text-sm text-slate-500">Loading problem</p>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-8 text-center">
        <XCircle size={36} className="mx-auto mb-3 text-rose-300" />
        <h1 className="text-xl font-bold text-white">Problem not found</h1>
        <Link to="/problems" className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:text-white">
          <ArrowLeft size={14} />
          Back to problems
        </Link>
      </div>
    );
  }

  const passedCount = results?.results?.filter((result) => result.passed).length ?? 0;
  const totalCount = results?.results?.length ?? 0;
  const visibleHints = (problem.hints || []).slice(0, hintCount);
  const resultLabel = results?.status === 'Accepted' && results.kind !== 'submission' ? 'Tests passed' : results?.status;
  const tabs = [
    { id: 'description', label: 'Description' },
    { id: 'approach', label: 'Approach' },
    { id: 'hints', label: 'Hints' },
    { id: 'submissions', label: 'Submissions' },
  ];

  return (
    <>
    {mock&&<div className="mb-4">{token?<MockInterview key={currentLanguage} problem={problem} language={currentLanguage} code={solution} attempt={results} finish={reveal}/>:
      <button className="career-action" onClick={()=>requireAccess('career',()=>{})}>Sign in for the mock interview</button>}</div>}
    {params.has('contest')&&<Link className="mb-3 block text-cyan-200" to="/career/contest">← Weekly contest · Only online submissions count</Link>}
    <section className="min-h-[calc(100vh-6rem)] overflow-clip rounded-lg border border-slate-800 bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/problems" aria-label="Back to problems" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:text-white">
            <ArrowLeft size={15} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold text-white">{blind?'Blind practice':problem.title}</h1>
              {!blind && isSolved && <span className="flex items-center gap-1 text-xs text-emerald-300"><CheckCircle2 size={15} /> Solved</span>}
              <button onClick={toggleBookmark} aria-label="Bookmark problem" aria-pressed={isBookmarked} className="grid h-8 w-8 shrink-0 place-items-center rounded text-slate-400 hover:text-amber-300">
                {isBookmarked ? <BookmarkCheck size={15} className="text-amber-300" /> : <Bookmark size={15} />}
              </button>
            </div>
            {!blind&&<div className="mt-1 flex flex-wrap items-center gap-2">
              <span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${difficultyStyles[problem.difficulty]}`}>{problem.difficulty}</span>
              <span className="text-xs text-slate-500">{problem.track || problem.pattern}</span>
            </div>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {blind?<button className="min-h-10 text-cyan-200" onClick={reveal}>Reveal & end blind mode</button>:<>
          {!lesson && getLocalProblem(slug) && <Link className="text-sm text-cyan-200" to={'/studio/learn/'+slug}>Step through an example →</Link>}
          {lesson && <Link to={lesson.path} className="min-h-9 rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-cyan-200 hover:bg-slate-900">{lesson.label}</Link>}
          <div className="hidden sm:block"><InterviewTimer onExpire={onTimerExpire} /></div>
          <button onClick={() => { setMobilePane('problem'); setActiveTab('hints'); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 text-sm font-semibold text-cyan-200">
            <Sparkles size={14} />
            Hint
          </button></>}
        </div>
      </div>

      <nav aria-label="Workspace panels" className="sticky top-[57px] z-20 grid grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950 p-2 lg:hidden">
        {Object.entries({ problem: 'Problem', code: 'Code', results: 'Results' }).map(([pane, label]) => (
          <button type="button" key={pane} aria-pressed={mobilePane === pane} aria-controls={`workspace-${pane}`} onClick={() => setMobilePane(pane)} className="min-h-10 rounded-md px-2 text-sm font-semibold text-slate-300 aria-pressed:bg-slate-800 aria-pressed:text-white">{label}</button>
        ))}
      </nav>

      <div ref={splitGrid} style={{ '--problem-pane-width': `${paneWidth}%` }} className="grid lg:grid-cols-[minmax(0,var(--problem-pane-width))_8px_minmax(0,1fr)]">
        <div id="workspace-problem" className={`${mobilePane === 'problem' ? 'block' : 'hidden'} min-w-0 border-b border-slate-800 bg-slate-900/50 lg:block lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:border-b-0`}>
          <div className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 p-2 backdrop-blur">
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
              {tabs.filter(tab=>!blind||tab.id==='description').map((tab) => (
                <button
                  key={tab.id}
                  aria-pressed={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-9 flex-1 rounded-md px-2 py-2 text-xs font-bold transition ${
                    activeTab === tab.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <AnimatePresence mode="wait">
              {activeTab === 'description' && (
                <motion.div key="description" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {!blind&&(problem.tags || []).map((tag) => (
                      <Link key={tag} to={`/problems?tag=${encodeURIComponent(tag)}`} className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:text-cyan-200">
                        {tag}
                      </Link>
                    ))}
                  </div>
                  {!blind && problem.baseSlug && problem.baseSlug!==slug &&
                    <Link to={'/problems/'+problem.baseSlug} className="mb-4 block text-sm text-cyan-200">Learn the base problem first · {getLocalProblem(problem.baseSlug)?.title} →</Link>}
                  {renderDescription(problem.description)}
                  {(problem.examples || []).map((example, index) => (
                    <div key={index} className="mb-4 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                      <div className="border-b border-slate-800 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-500">Example {index + 1}</div>
                      <div className="space-y-2 break-words p-4 font-mono text-sm">
                        <p><span className="text-slate-500">Input: </span><span className="text-slate-200">{example.input}</span></p>
                        <p><span className="text-slate-500">Output: </span><span className="text-emerald-300">{example.output}</span></p>
                        {!blind && example.explanation && <p className="text-xs leading-5 text-slate-500">Explanation: {example.explanation}</p>}
                      </div>
                    </div>
                  ))}
                  {(problem.constraints || []).length > 0 && (
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Constraints</p>
                      <ul className="space-y-1.5">
                        {problem.constraints.map((constraint) => (
                          <li key={constraint} className="text-sm text-slate-300">- {constraint}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'approach' && (
                <motion.div key="approach" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                  {analysisLoading ? (
                    <div className="flex flex-col items-center py-12 text-slate-400">
                      <Loader2 size={28} className="mb-3 animate-spin text-violet-300" />
                      Analyzing code
                    </div>
                  ) : (
                    <>
                      {analysis&&<p className="text-sm text-violet-200">{analysis.source==='gemini'?'AI estimate · verify the assumptions':'Offline study guide · live code review unavailable'}</p>}
                      <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                          <Lightbulb size={15} className="text-amber-300" />
                          {problem.approach?.title || analysis?.approaches?.[0]?.name || 'Recommended approach'}
                        </div>
                        <p className="text-sm leading-6 text-slate-300">{analysis?.explanation || problem.approach?.explanation || problem.hints?.join(' ') || 'Use the problem pattern to choose the right data structure.'}</p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[
                          ['Time', analysis?.timeComplexity || problem.approach?.timeComplexity],
                          ['Space', analysis?.spaceComplexity || problem.approach?.spaceComplexity],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                            <span className={`rounded-md border px-3 py-1.5 font-mono text-lg font-black ${complexityClass(value)}`}>{!value || value==='O(?)' ? 'Unverified' : value}</span>
                          </div>
                        ))}
                      </div>
                      {analysis?.codeReview && (
                        <div className="rounded-lg border border-violet-400/20 bg-violet-400/5 p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-violet-200">
                            <BarChart2 size={14} />
                          {analysis.source === 'local' ? 'What to check' : 'Code review'}
                          </div>
                          <p className="text-sm leading-6 text-slate-300">{analysis.codeReview}</p>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}

              {activeTab === 'hints' && (
                <motion.div key="hints" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                  {(problem.hints || []).length > 0 ? visibleHints.map((hint, index) => (
                    <div key={hint} className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Hint {index + 1}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{hint}</p>
                    </div>
                  )) : (
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-4 text-sm text-slate-400">No curated hints for this problem yet.</div>
                  )}
                  {hintCount < (problem.hints || []).length && (
                    <button onClick={revealHint} className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:border-slate-600">
                      Reveal next hint
                    </button>
                  )}
                </motion.div>
              )}

              {activeTab === 'submissions' && (
                <motion.div key="submissions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                  {submissions.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">No submissions yet.</div>
                  ) : submissions.map((submission) => (
                    <div key={submission.id || submission._id} className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className={`flex items-center gap-1.5 text-sm font-bold ${statusStyles[submission.status] || 'text-slate-300'}`}>
                          {submission.status === 'Accepted' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                          {submission.status}
                        </span>
                        <span className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-400">{submission.language}</span>
                      </div>
                      <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                        <Clock size={11} />
                        {new Date(submission.createdAt).toLocaleString()} · {submission.source === 'api' ? 'Online judge' : 'This device'}
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div
          role="separator"
          aria-label="Resize problem and code panes"
          aria-orientation="vertical"
          aria-valuemin={30}
          aria-valuemax={65}
          aria-valuenow={paneWidth}
          tabIndex={0}
          className="hidden cursor-col-resize touch-none border-x border-slate-800 bg-slate-900 hover:bg-cyan-500/50 focus:bg-cyan-500/50 lg:block"
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const rect = splitGrid.current.getBoundingClientRect();
            setPaneWidth(Math.round(Math.max(30, Math.min(65, (event.clientX - rect.left) / rect.width * 100))));
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            setPaneWidth((width) => Math.max(30, Math.min(65, width + (event.key === 'ArrowLeft' ? -2 : 2))));
          }}
        />

        <div className={`${mobilePane === 'problem' ? 'hidden' : 'flex'} min-w-0 flex-col bg-[#100d1c] lg:flex`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5 sm:px-4">
            <div className="relative">
              <select aria-label="Language" disabled={busy || !languages.length} value={currentLanguage} onChange={(event) => {
                localStorage.setItem('practice-language', event.target.value);
                setLanguage(event.target.value); setCode(null); setResults(null); setAnalysis(null); setTestMode('samples'); setInputError(''); setTutorRequest(null);
              }} className="h-10 appearance-none rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-3 pr-8 text-sm font-semibold text-slate-100">
                {!languages.length && <option value={currentLanguage}>No runner available</option>}
                {languages.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => executeCode()} disabled={busy || !languages.length || !solution.trim()} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-sm font-semibold text-slate-100 hover:bg-slate-900 disabled:opacity-50">
                {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                Run
              </button>
              <button onClick={() => executeCode({ submit: true })} disabled={busy || !languages.length || !solution.trim()} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-300 px-3 text-sm font-bold text-slate-950 disabled:opacity-50">
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Submit
              </button>
            </div>
          </div>
          {canChooseSubmissionMode && <label className="flex items-center gap-2 border-b border-slate-800 px-4 py-2 text-sm text-slate-300">
            <input type="checkbox" checked={browserSubmission} disabled={busy} onChange={(event) => setBrowserSubmission(event.target.checked)} className="h-4 w-4 accent-cyan-300" /> Use browser practice for submissions
          </label>}

          <div id="workspace-code" className={`${mobilePane === 'code' ? 'block' : 'hidden'} lg:block`}>
            {languages.length > 0 ? <CodeEditor key={currentLanguage} value={solution} onChange={changeCode} language={currentLanguage} height="clamp(260px, 42vh, 480px)" />
              : <p className="p-4 text-sm text-slate-300">This problem needs an online runner. Check back when it is available.</p>}
            {languages.length > 0 && <p className="border-t border-slate-800 px-4 py-2 text-xs text-slate-400">
              {useBrowserRunner ? 'Run examples in your browser.' : onlineLanguages.includes(currentLanguage) ? currentLanguage + ' compiler ready.' :
                runners === null ? 'Checking compiler…' : currentLanguage + ' needs the API and its Piston runtime. You can still edit your draft.'}
              {' '}Drafts save on this device.
            </p>}
          </div>

          <div id="workspace-results" className={`${mobilePane === 'results' ? 'block' : 'hidden'} border-t border-slate-800 bg-slate-950 lg:block`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5" aria-live="polite">
              <h2 className="text-sm font-bold text-white">{results?.kind === 'submission' || submitting ? 'Submission result' : 'Test results'}</h2>
              {!blind && results?.code && results.kind !== 'submission' && getLocalProblem(slug) && (
                <button className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-400/20"
                  aria-haspopup="dialog" title="Debug, check invariants, explain your approach, improve code or design tests"
                  onClick={openLab}>
                  <FlaskConical size={16} /> Practice lab
                </button>
              )}
              {results?.status && (
                <span className={`flex items-center gap-1.5 text-sm font-bold ${statusStyles[results.status] || 'text-slate-300'}`}>
                  {results.status === 'Accepted' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {resultLabel}
                  {totalCount > 0 && <span className="text-xs text-slate-400">({passedCount}/{totalCount})</span>}
                </span>
              )}
            </div>
            {labLoaded && token && results?.code && <Suspense fallback={<p role="status" className="p-3">Opening practice lab...</p>}>
              <PracticeLab open={labOpen} close={() => setLabOpen(false)} problem={getLocalProblem(slug)}
                attempt={results} changed={solution !== results.code} apply={next => {
                  if (solution !== results.code || currentLanguage !== results.language) return;
                  changeCode(next);
                  setLabOpen(false);
                  setMobilePane('code');
                  requestAnimationFrame(() => document.getElementById('workspace-code')?.scrollIntoView({ block: 'center' }));
                }} />
            </Suspense>}
            {blind&&results?.kind==='submission'&&<button className="p-3 text-cyan-200" onClick={reveal}>Finish and see feedback →</button>}
            {!blind&&results?.kind === 'submission' && results.status !== 'Runner Unavailable' && (
              <Suspense fallback={<p className="p-3">Preparing feedback…</p>}>
                <SubmissionHelp problem={problem} attempt={results} changed={solution !== results.code}
                  openLab={getLocalProblem(slug) ? openLab : null}
                  ask={text => setTutorRequest({ text })} edit={() => {
                    setMobilePane('code');
                    requestAnimationFrame(() => document.getElementById('workspace-code')?.scrollIntoView({ block: 'center' }));
                  }}
                  analyze={() => requireAccess('assistant', () => {
                    setMobilePane('problem');
                    analyzeCode();
                    requestAnimationFrame(() => document.getElementById('workspace-problem')?.scrollIntoView({ block: 'center' }));
                  })} />
              </Suspense>
            )}
            {canUseCustom && (
              <div className="space-y-2 border-b border-slate-800 p-3">
                <label className="flex flex-wrap items-center gap-2 text-sm text-slate-300">Run against
                  <select value={testMode} disabled={busy} onChange={(event) => { setTestMode(event.target.value); setInputError(''); }} className="min-h-9 rounded-lg border border-slate-700 bg-slate-900 px-2 text-slate-100">
                    <option value="samples">Sample tests</option>
                    <option value="custom">Custom input</option>
                  </select>
                </label>
                {testMode === 'custom' && (isTwoSum || isBinary) && <>
                  <TwoSumInputs values={customNumbers} onChange={(values) => { setCustomNumbers(values); setInputError(''); }} invalid={Boolean(inputError)} />
                  <p className="text-xs text-slate-400">{isBinary ? 'Enter distinct comma-separated integers in ascending order.' : 'Enter comma-separated integers and a target with exactly one matching pair.'}</p>
                </>}
                {testMode === 'custom' && stringTest && <label className="block text-sm text-slate-300">{stringTest.label}
                  <input value={customInput} onChange={(event) => { setCustomInput(event.target.value); setInputError(''); }} maxLength={stringTest.maxLength} autoCapitalize="off" autoComplete="off" spellCheck={false} aria-invalid={Boolean(inputError)} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 font-mono text-base text-white" />
                </label>}
                {testMode === 'custom' && usesStructuredInput && <label className="block text-sm text-slate-300">Custom input JSON
                  {(problem.applied || problem.scenario) && <span className="block text-xs text-slate-400">Use up to {problem.applied ? 12 : 24} items here. Submit online to check full-size inputs.</span>}
                  <textarea value={customJson} onChange={(event) => { setCustomJson(event.target.value); setInputError(''); }} rows={2} maxLength={500_000} spellCheck={false} autoCapitalize="off" aria-invalid={Boolean(inputError)} className="mt-1 block w-full resize-y rounded-lg border border-slate-700 bg-slate-900 p-2 font-mono text-base text-white" />
                </label>}
                {inputError && <p role="alert" className="text-sm text-rose-300">{inputError}</p>}
              </div>
            )}
            <div className="p-3 lg:max-h-64 lg:overflow-y-auto" aria-live="polite" aria-busy={busy}>
              {busy && <p className="text-sm text-slate-300">{submitting ? 'Checking your submission…' : 'Running tests…'}</p>}
              {!results && !busy && <p className="text-sm text-slate-400">Run examples first. Submit for feedback on bugs and performance.</p>}
              {results?.message && (results.kind !== 'submission' || results.status === 'Runner Unavailable') && <p className="mb-3 text-sm text-slate-300">{results.message}</p>}
              {results?.status==='Compile Error'&&<p className="mb-2 text-sm text-amber-200">{compilerGuidance(results.language,results.diagnostic,problem.functionName)}</p>}
              {results?.diagnostic && (blind || results.kind !== 'submission') && <pre className="whitespace-pre-wrap break-all text-xs text-rose-300">{results.diagnostic}</pre>}
              {results?.canRetryInBrowser && (
                <button type="button" onClick={() => executeCode({ submit: true, practice: true })} disabled={busy || !useBrowserRunner || !solution.trim()} className="min-h-10 rounded-lg border border-slate-700 px-3 text-sm font-semibold text-cyan-200 hover:bg-slate-900 disabled:opacity-50">
                  Submit on this device
                </button>
              )}
              {(results?.results || []).map((item) => (
                <div key={item.case} className={`mb-2 rounded-lg border px-3 py-2.5 text-sm ${item.passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}`}>
                  <div className="flex items-center gap-1.5 font-bold">
                    {item.passed ? <CheckCircle2 size={13} className="text-emerald-400" /> : <XCircle size={13} className="text-rose-400" />}
                    <span className={item.passed ? 'text-emerald-300' : 'text-rose-300'}>Case {item.case}: {item.passed ? 'Passed' : 'Failed'}</span>
                  </div>
                  {(!item.passed || results.kind === 'custom') && (
                    <div className="mt-2 space-y-1 break-all font-mono text-xs text-slate-300">
                      <p>Input: {JSON.stringify(item.input)?.slice(0, 350)}</p>
                      <p>Expected: <span className="text-emerald-300">{JSON.stringify(item.expected)}</span></p>
                      <p>Got: <span className={item.passed ? 'text-emerald-300' : 'text-rose-300'}>{item.error || JSON.stringify(item.actual) || 'undefined'}</span></p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {!blind&&<AiAssistant key={currentLanguage} request={tutorRequest} problem={problem} language={currentLanguage} draft={solution}
        attempt={results?.kind === 'submission' && results.code ? results : null} />}
    </section>
    </>
  );
}
