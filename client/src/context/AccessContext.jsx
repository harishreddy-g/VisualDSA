import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { apiFetch, updateSession } from '../config/api';
import AuthPage from '../pages/AuthPage';
import { useToast } from './ToastContext';

const AccessContext = createContext(null);
const reasons = {
  career: 'Sign in to practice interviews, join a contest or work with a partner.',
  practice: 'Sign in to explore your code, get feedback and design tests in the practice lab.',
  submit: 'Signing in submits your code. Close this form to keep editing.',
  assistant: 'Sign in to ask the AI assistant on this page.',
  visualizer: 'Sign in to play this visualization and explore each step.',
};

function SignInDialog({ feature, onDismiss, onAuthenticated }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog ref={dialog} className="access-dialog" aria-labelledby="access-title" aria-describedby="access-description"
      onCancel={onDismiss} onClick={event => { if (event.target === dialog.current) onDismiss(); }}>
      <div className="relative">
        <button type="button" aria-label="Close sign-in form" onClick={onDismiss}
          className="absolute right-2 top-2 z-10 grid h-10 w-10 place-items-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white">
          <X size={18} />
        </button>
        <AuthPage reason={reasons[feature]} onAuthenticated={onAuthenticated} />
      </div>
    </dialog>
  );
}

const readToken = () => localStorage.getItem('token');

export function AccessProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [pending, setPending] = useState(null);
  const { key } = useLocation();
  const page = useRef(key);
  const session = useRef(null);
  const toast = useToast();

  useLayoutEffect(() => {
    page.current = key;
    setPending(null);
  }, [key]);

  useEffect(() => {
    const refresh = (event) => {
      if (event.type === 'storage' && event.key !== null && event.key !== 'token') return;
      const current = readToken();
      setToken(current);
      if (current) setPending(null);
    };
    window.addEventListener('storage', refresh);
    window.addEventListener('visualdsa-session', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('visualdsa-session', refresh);
    };
  }, []);

  // Validate restored sessions with the API before allowing browser-only actions.
  // Share one check per token so stepping through a trace stays instant.
  const checkSession = useCallback((current) => {
    if (session.current?.token === current) return session.current.check;
    const check = apiFetch('/auth/session', { signal: AbortSignal.timeout(7000) }).then(({ expiresAt }) => {
      if (!Number.isFinite(expiresAt)) throw new Error('Invalid session response');
      if (session.current?.check === check && current === readToken()) {
        session.current.timer = setTimeout(() => {
          if (readToken() === current) updateSession(null);
        }, Math.max(0, expiresAt - Date.now()));
      }
      return expiresAt;
    }).catch(error => {
      if (session.current?.check === check) session.current = null;
      if (error.status === 401) return 0;
      throw error;
    });
    clearTimeout(session.current?.timer);
    session.current = { token: current, check };
    return check;
  }, []);

  useEffect(() => {
    if (!token) return;
    // Allow a retry on the next action if the initial request is offline.
    checkSession(token).catch(() => {});
    return () => {
      if (session.current?.token !== token) return;
      clearTimeout(session.current.timer);
      session.current = null;
    };
  }, [token, checkSession]);

  const requireAccess = useCallback(async (feature, action) => {
    const current = readToken();
    if (current) {
      let expiresAt;
      try {
        expiresAt = await checkSession(current);
      } catch {
        if (page.current === key) toast.error('Could not check your session. Please reconnect and try again.');
        return;
      }
      const latest = readToken();
      if (page.current !== key || (latest && latest !== current)) return;
      if (latest && expiresAt > Date.now()) return action();
      if (latest) updateSession(null);
    }
    if (page.current === key) setPending({ feature, action, key });
  }, [key, checkSession, toast]);

  const access = useMemo(() => ({ token, requireAccess }), [token, requireAccess]);
  return (
    <AccessContext.Provider value={access}>
      {children}
      {pending && pending.key === key && <SignInDialog feature={pending.feature} onDismiss={() => setPending(null)}
        onAuthenticated={() => {
          setPending(null);
          if (page.current === pending.key) pending.action();
        }} />}
    </AccessContext.Provider>
  );
}

export const useAccess = () => useContext(AccessContext);

export function useVisualizerAction() {
  const { requireAccess } = useAccess();
  return action => (...args) => requireAccess('visualizer', () => action(...args));
}
