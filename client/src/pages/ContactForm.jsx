import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Mail, Send } from 'lucide-react';
import { contactTopics, messageLimit, messageMinimum, validateContact } from '../../../shared/contact.mjs';
import { apiFetch } from '../config/api';

const prompts = {
  problem: 'Include the problem title, language, input and expected result.',
  bug: 'Which page were you on? What happened and what did you expect?',
  accessibility: 'Which page or control was difficult to use? What would help?',
  account: 'Which step are you stuck on? Leave out passwords and verification codes.',
  privacy: 'Describe the data you want to ask about. Leave out sensitive details.',
};

export default function ContactForm() {
  const [params] = useSearchParams();
  const initial = params.get('topic');
  const [topic, setTopic] = useState(Object.hasOwn(contactTopics, initial) ? initial : 'general');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = { email: email.trim(), topic, message: message.trim() };
    const validation = validateContact(fields);
    if (validation) return setError(validation);
    setError('');
    setBusy(true);
    try {
      const result = await apiFetch('/contact', { method: 'POST', body: JSON.stringify(fields) });
      if (!result.reference) throw new Error();
      setReference(result.reference);
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err.status && err.status < 500 ? err.message : 'Could not confirm delivery. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="info-contact">
      <header>
        <p className="info-kicker"><Mail size={16} /> Contact us</p>
        <h1>How can we help?</h1>
        <p className="info-lead">Report a tricky test case, ask about your account, or tell us what would make learning easier.</p>
        <Link className="info-link" to="/help">Browse the help center <ArrowRight size={16} /></Link>
      </header>
      {reference ? (
        <div className="info-panel space-y-4" role="status">
          <CheckCircle2 className="text-emerald-300" size={34} />
          <h2>Message received</h2>
          <p>Save your reference <strong className="font-mono text-white">{reference}</strong> for follow-up questions. Any reply will go to the email you provided.</p>
          <button className="info-action" onClick={() => setReference('')}>Send another message</button>
        </div>
      ) : (
        <form className="info-panel space-y-5" onSubmit={submit} aria-label="Contact us">
          <label>What is this about?
            <select value={topic} onChange={event => setTopic(event.target.value)} disabled={busy}>
              {Object.entries(contactTopics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Reply email
            <input type="email" autoComplete="email" name="email" maxLength={254} required
              placeholder="you@example.com" disabled={busy} value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <div>
            <label htmlFor="support-message">Message</label>
            <textarea id="support-message" rows={6} required minLength={messageMinimum} maxLength={messageLimit}
              aria-describedby="support-note" disabled={busy} value={message} onChange={event => setMessage(event.target.value)}
              placeholder={prompts[topic] || 'Tell us a little more…'} />
            <div className="mt-2 flex justify-between gap-4 text-xs text-slate-400">
              <span id="support-note">Use at least {messageMinimum} characters. Leave out passwords, keys and codes.</span>
              <span>{message.length}/{messageLimit}</span>
            </div>
          </div>
          {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs leading-5 text-slate-400">Goes to VisualDSA admins.<br /><Link className="underline" target="_blank" rel="noopener" to="/privacy">Privacy policy</Link></span>
            <button type="submit" className="info-action" disabled={busy}>
              <Send size={16} /> {busy ? 'Sending…' : 'Send message'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
