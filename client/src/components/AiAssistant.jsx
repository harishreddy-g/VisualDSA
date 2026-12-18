import { useNote, sharedNote } from '../studio/notebook';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAccess } from '../context/AccessContext';
import { AnimatePresence, motion } from 'framer-motion';
import { BrainCircuit, ChevronDown, Loader2, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../config/api';
import { tutorFallback } from '../utils/attempt';

const starterMessage = {
  role: 'assistant',
  content: 'Hi! I am your DSA study partner. Ask me about a pattern, a visualizer, or a bug in your solution.',
};

export default function AiAssistant({ problem, attempt, language, draft, request }) {
  const home = useLocation().pathname === '/';
  const { token, requireAccess } = useAccess();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useNote(problem ? sharedNote(problem.slug,'chat-'+language) : 'chat',[starterMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const [attach, setAttach] = useState(false);
  const [source, setSource] = useState('');
  const controller = useRef(null);
  const askAboutCode = attempt?.code || draft;
  useEffect(() => {
    if (!request) return;
    requireAccess('assistant', () => {
      setInput(request.text);
      setAttach(false);
      setOpen(true);
    });
  }, [request, requireAccess]);
  useEffect(() => {
    if (!home && !token) {
      controller.current?.abort();
      setOpen(false);
      setAttach(false);
      setMessages([starterMessage]);
      setSource('');
    }
  }, [home, token]);
  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const toggleChat = () => {
    if (open || home) setOpen(!open);
    else requireAccess('assistant', () => setOpen(true));
  };

  const sendMessage = (event) => {
    event?.preventDefault();
    const content = input.trim();
    if (!content || loading) return;
    if (home) return ask(content);
    return requireAccess('assistant', () => ask(content));
  };

  const ask = async (content) => {
    const nextMessages = [starterMessage,...messages.slice(1).slice(-12), { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    setOpen(true);
    setLoading(true);
    controller.current = new AbortController();
    const timer = setTimeout(() => controller.current.abort(), 22000);
    const context = [
      'VisualDSA. Students run examples and submit in Problems. Diagnosis and Break my algorithm appear on failed submissions. Simulate cost follows submission. Lessons and prepared exercises are in Explore.',
      problem && [problem.title, language, problem.description?.slice(0, 1200)].join(' · '),
      problem && JSON.stringify({constraints:problem.constraints,examples:problem.examples?.slice(0,2)}).slice(0,800),
      attempt && 'Latest result ' + attempt.status,
      attach && askAboutCode && 'Code in ' + language + '\n' + askAboutCode.slice(0,12000),
      attach && attempt?.diagnostic,
      attach && attempt?.failure && JSON.stringify(attempt.failure).slice(0, 800),
    ].filter(Boolean).join('\n');
    try {
      const guestHome = home && !localStorage.getItem('token');
      const result = await apiFetch(guestHome ? '/ai/home' : '/ai/chat', {
        method: 'POST',
        signal: controller.current.signal,
        body: JSON.stringify({ messages: nextMessages.slice(1).slice(-7), context: guestHome ? undefined : context }),
      });
      if (result.source !== 'gemini' || typeof result.reply!=='string'||!result.reply.trim()||result.reply.length>12000) throw new Error('Unavailable');
      setSource('Gemini');
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }]);
    } catch (error) {
      if (!home && error.status === 401) {
        setInput(content);
        return requireAccess('assistant', () => setOpen(true));
      }
      if (!home && !localStorage.getItem('token')) return;
      setSource('Local tips · live AI unavailable');
      setMessages((current) => [...current, { role: 'assistant', content: tutorFallback(content, { problem, attempt }) }]);
    } finally {
      clearTimeout(timer);
      setAttach(false);
      setLoading(false);
    }
  };

  return (
    <div className="ai-assistant pointer-events-none fixed bottom-3 right-3 z-40 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            aria-label="AI assistant" role="dialog"
            className="pointer-events-auto flex h-[min(620px,calc(100dvh-6rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-cyan-400/20 bg-slate-950 shadow-2xl shadow-black/50"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400 text-slate-950"><BrainCircuit size={18} /></div>
                <div><h2 className="text-sm font-bold text-white">VisualDSA AI assistant</h2><p className="text-xs text-slate-300">{source || problem?.title || 'Ask about algorithms or practice'}</p></div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close AI tutor" className="p-1.5 text-slate-500 hover:text-white"><X size={17} /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto break-words p-3">
              {messages.map((message, index) => (
                <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[88%] whitespace-pre-wrap rounded-lg px-3 py-2.5 text-sm leading-6 ${message.role === 'user' ? 'bg-cyan-400 text-slate-950' : 'border border-slate-800 bg-slate-900 text-slate-300'}`}>
                    {message.content}
                  </div>
                </div>
              ))}
              {loading && <div className="flex items-center gap-2 text-xs text-slate-500"><Loader2 size={14} className="animate-spin" /> Thinking through it...</div>}
              <div ref={endRef} />
            </div>
            <form onSubmit={sendMessage} className="border-t border-slate-800 p-3">
              <div className="mb-2 flex flex-wrap gap-2">{(problem ? [attempt ? 'Explain this result' : 'Give me a hint', 'Explain time complexity'] : ['Where do I start?', 'Explain binary search']).map(text =>
                <button type="button" key={text} onClick={() => setInput(text)} className="rounded-md border border-slate-700 px-2 py-1 text-xs text-cyan-200">{text}</button>)}</div>
              {askAboutCode && <label className="mb-2 flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={attach} onChange={e => setAttach(e.target.checked)} />Include {attempt?.code ? 'submitted code' : 'current draft'} in this message</label>}
              <div className="flex items-end gap-2 rounded-lg border border-slate-700 bg-slate-900 p-2 focus-within:border-cyan-500/60">
                <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(event); } }} rows={2} placeholder="Ask about a DSA concept..." className="min-h-10 flex-1 resize-none bg-transparent px-1 py-1 text-sm text-slate-100 outline-none placeholder:text-slate-600" />
                <button type="submit" disabled={!input.trim() || loading} aria-label="Send message" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-cyan-400 text-slate-950 disabled:opacity-40"><Send size={15} /></button>
              </div>
              <p className="mt-2 text-center text-[11px] text-slate-400">Questions and exercise context go to Gemini when available.</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button onClick={toggleChat} aria-label={open ? 'Minimize AI assistant' : 'Open AI assistant'} className={'pointer-events-auto h-11 items-center gap-2 rounded-full border border-cyan-500/40 bg-slate-900 px-3 text-sm font-semibold text-cyan-200 shadow-lg hover:bg-slate-800 ' + (attempt && !open ? 'flex lg:hidden' : 'flex')}>
        {open ? <ChevronDown size={18} /> : <><Sparkles size={17} /><span className="hidden sm:inline">Ask AI</span></>}
      </button>
    </div>
  );
}
