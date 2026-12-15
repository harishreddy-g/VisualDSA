import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, UserPlus, LogOut, Loader2, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { API_BASE, updateSession } from '../config/api';

const fieldLabel = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400';
const fieldInput = 'w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none focus:border-cyan-500/50 sm:text-sm';

export default function AuthPage({ reason, onAuthenticated }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const embedded = Boolean(onAuthenticated);
  const prefix = embedded ? 'dialog-' : '';
  const resetToken = embedded ? '' : searchParams.get('token') || '';
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const [mode, setMode] = useState(resetToken ? 'reset' : !embedded && searchParams.get('mode') === 'forgot' ? 'forgot' : 'login');
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState({ text: '', error: false });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setMessage({ text: '', error: false });
    const invalid = mode === 'verify'
      ? !verificationEmail || !/^\d{6}$/.test(verificationCode)
      : mode === 'forgot'
      ? !form.email
      : mode === 'reset'
        ? !form.password || !resetToken
        : !form.email || !form.password || (mode === 'signup' && !form.name);
    if (invalid) {
      setMessage({ text: 'Please fill in all required fields.', error: true });
      return;
    }

    if (loading) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : mode === 'signup' ? '/auth/register' : mode === 'verify' ? '/auth/verify-signup' : mode === 'forgot' ? '/auth/forgot-password' : '/auth/reset-password';
      const body = mode === 'reset'
        ? { token: resetToken, password: form.password }
        : mode === 'verify'
          ? { email: verificationEmail, code: verificationCode }
          : form;
      const response = await fetch(`${API_BASE}${endpoint}`, {
        signal: controller.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(data.message || 'Authentication failed.');

      if (mode === 'signup') {
        setVerificationEmail(data.email || form.email);
        setVerificationCode('');
        setMessage({ text: data.message, error: false });
        setMode('verify');
      } else if (mode === 'forgot') {
        setMessage({ text: data.message, error: false });
      } else if (mode === 'reset') {
        setMessage({ text: 'Password reset successful. You can sign in now.', error: false });
        setMode('login');
      } else {
        if (!data.token || !data.user) throw new Error('Could not start your session. Please try again.');
        updateSession(data);
        if (embedded) onAuthenticated();
        else navigate('/dashboard');
      }
    } catch (error) {
      setMessage({ text: error.message || 'Authentication failed.', error: true });
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
  };

  if (token && !embedded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm rounded-lg border border-slate-800 bg-slate-900/80 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-400 text-2xl font-black text-slate-950">{user.name?.[0]?.toUpperCase() || 'U'}</div>
          <h2 className="text-2xl font-bold text-white">You're signed in</h2>
          <p className="mt-1 text-slate-400">{user.email}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Link to="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-slate-950"><CheckCircle2 size={16} /> Go to Dashboard</Link>
            <button onClick={logout} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"><LogOut size={15} /> Sign Out</button>
          </div>
        </motion.div>
      </div>
    );
  }

  const title = mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create account' : mode === 'verify' ? 'Verify your email' : mode === 'forgot' ? 'Reset your password' : 'Choose a new password';
  const description = mode === 'login' ? 'Sign in to track your progress and submit solutions.' : mode === 'signup' ? 'Join VisualDSA to submit solutions, play visualizers, and get AI help.' : mode === 'verify' ? `Enter the 6-digit code sent to ${verificationEmail}.` : mode === 'forgot' ? 'Enter your email and we will send a secure reset link.' : 'Your reset link is ready. Choose a password with at least 8 characters.';

  return (
    <div className={embedded ? 'access-form' : 'flex min-h-[70vh] items-center justify-center'}>
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className={embedded ? 'px-8 pb-5 pt-8 text-center' : 'mb-8 text-center'}>
          <h1 id={embedded ? 'access-title' : undefined} className="text-3xl font-black text-white">{embedded && mode === 'login' ? 'Please sign in' : title}</h1>
          <p id={embedded ? 'access-description' : undefined} className="mt-2 text-slate-400">{embedded && ['login', 'signup'].includes(mode) ? reason : description}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/80 shadow-2xl shadow-black/40">
          <div className="grid grid-cols-2 border-b border-slate-800">
            {[["login", "Sign in", LogIn], ["signup", "Create account", UserPlus]].map(([item, label, Icon]) => (
              <button key={item} disabled={loading} aria-pressed={mode === item} onClick={() => { setMode(item); setMessage({ text: '', error: false }); }} className={`flex items-center justify-center gap-2 py-4 text-sm font-semibold transition ${mode === item ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}><Icon size={15} /> {label}</button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-4 p-5 sm:p-7">
            {mode === 'signup' && <div>
              <label htmlFor={prefix + 'auth-name'} className={fieldLabel}>Full Name</label>
              <input id={prefix + 'auth-name'} type="text" autoComplete="name" value={form.name} onChange={update('name')} placeholder="Jane Doe" className={fieldInput} />
            </div>}
            {mode === 'verify' && <>
              <div>
                <label htmlFor={prefix + 'verification-email'} className={fieldLabel}>Email</label>
                <input id={prefix + 'verification-email'} type="email" autoComplete="email" value={verificationEmail} onChange={(event) => setVerificationEmail(event.target.value)} placeholder="you@example.com" className={fieldInput} />
              </div>
              <div>
                <label htmlFor={prefix + 'verification-code'} className={fieldLabel}>Verification Code</label>
                <input id={prefix + 'verification-code'} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, ''))} placeholder="123456" className={fieldInput + ' tracking-[0.35em]'} />
              </div>
            </>}
            {mode !== 'reset' && mode !== 'verify' && <div>
              <label htmlFor={prefix + 'auth-email'} className={fieldLabel}>Email</label>
              <input id={prefix + 'auth-email'} type="email" autoComplete={mode === 'login' ? 'username' : 'email'} value={form.email} onChange={update('email')} placeholder="you@example.com" className={fieldInput} />
            </div>}
            {mode !== 'forgot' && mode !== 'verify' && <div>
              <label htmlFor={prefix + 'auth-password'} className={fieldLabel}>Password</label>
              {mode === 'signup' && <p className="mb-2 text-xs text-slate-400">Use at least 8 characters.</p>}
              <div className="relative">
                <input id={prefix + 'auth-password'} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={update('password')} className={fieldInput + ' pr-12'} />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls={prefix + 'auth-password'} onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-slate-400 hover:text-slate-100 focus-visible:outline focus-visible:outline-cyan-400">
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>}
            {message.text && <motion.p role={message.error ? "alert" : "status"} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={`rounded-lg px-4 py-3 text-sm ${message.error ? 'border border-rose-500/30 bg-rose-500/5 text-rose-300' : 'border border-emerald-500/30 bg-emerald-500/5 text-emerald-300'}`}>{message.text}</motion.p>}
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-cyan-400 py-3.5 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60">{loading ? <span className="flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> Please wait...</span> : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : mode === 'verify' ? 'Verify Email' : mode === 'forgot' ? 'Email Reset Link' : 'Reset Password'}</button>
            {mode === 'signup' && <p className="text-center text-xs leading-5 text-slate-400">
              Read our <Link to="/terms" target="_blank" rel="noopener" className="text-cyan-300 underline">Terms of use</Link> and{' '}
              <Link to="/privacy" target="_blank" rel="noopener" className="text-cyan-300 underline">Privacy policy</Link>.
            </p>}
          </form>
          <div className="border-t border-slate-800 px-7 py-4 text-center text-xs text-slate-500">
            {mode === 'login' && <><span>New here? </span><button disabled={loading} onClick={() => { setMessage({ text: '', error: false }); setMode('signup'); }} className="text-cyan-400 hover:underline">Create an account</button><button disabled={loading} onClick={() => { setMessage({ text: '', error: false }); setMode('forgot'); }} className="ml-3 text-cyan-400 hover:underline">Forgot password?</button></>}
            {mode === 'signup' && <><span>Already have an account? </span><button disabled={loading} onClick={() => { setMessage({ text: '', error: false }); setMode('login'); }} className="text-cyan-400 hover:underline">Sign in</button></>}
            {mode === 'verify' && <><button type="button" onClick={async () => { try { const response = await fetch(`${API_BASE}/auth/resend-verification`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: verificationEmail }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Could not resend verification code.'); setMessage({ text: data.message || 'A new verification code was sent.', error: false }); } catch (error) { setMessage({ text: error.message, error: true }); } }} className="text-cyan-400 hover:underline">Resend code</button><button type="button" onClick={() => setMode('login')} className="ml-3 text-cyan-400 hover:underline">Back to sign in</button></>}
            {(mode === 'forgot' || mode === 'reset') && <button disabled={loading} onClick={() => { setMessage({ text: '', error: false }); setMode('login'); }} className="text-cyan-400 hover:underline">Back to sign in</button>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
