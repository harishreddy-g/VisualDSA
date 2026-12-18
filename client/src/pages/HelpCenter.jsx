import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { languages } from '../../../shared/practice/signatures.mjs';

const groups = [
  {
    title: 'Getting started',
    questions: [
      ['What should I practice next?', 'My plan prioritizes delayed challenges and reviews, then recommends practice in topics you have missed. Interview prep also offers timed mock interviews, blind problems, an invitation-only editor and a weekly challenge.', '/career', 'See my plan'],
      ['Where should I start?', 'Open the roadmap and choose a track. Arrays & Hashing is a good first stop. Walk through the example, then try the linked problem. Study plans can help you choose what to practice next.', '/roadmap', 'Open roadmap'],
      ['What can I do without signing in?', 'Guests can read lessons, browse problems, edit code, run examples and custom tests, and ask the AI assistant on Today. Sign in to submit code, play or step through visualizations, or use AI on other pages.', '/auth', 'Sign in or create an account'],
      ['Which programming languages can I use?', 'Choose ' + languages.join(', ') + ' in the editor. Each language has a separate draft. JavaScript can run on this device. Online runs require the configured code runner.', '/problems', 'Find a problem'],
    ],
  },
  {
    title: 'Solving problems',
    questions: [
      ['What’s the difference between Run and Submit?', 'Run checks examples or your own input. Submit checks more cases and gives feedback on that version of your code. On mobile, use Results to see the outcome.'],
      ['My solution failed. How do I find the bug?', 'Fix any compiler error first. For a wrong answer, choose Diagnose to inspect a case or Break my algorithm to look for a smaller input that exposes the issue. Compare the expected and actual values, then edit your code and submit again.'],
      ['What can I do in the Practice lab?', 'Run or submit your code, then open Practice lab in Results. Rewind a public example and try a different value in the time-travel debugger. The invariant checker finds the first step where a rule fails. Teach-back reviews your explanation, AI solution evolution helps you test revisions, and the test case challenge lets you design inputs that expose hidden bugs. Sign in to open the lab.', '/problems', 'Choose a problem'],
      ['What does Simulate cost measure?', 'After a successful submission, choose Simulate cost and Run benchmark to measure time and memory for sample inputs. Change the workload to estimate how costs grow. The projection depends on your assumptions.'],
      ['Why is the online runner unavailable?', 'Check your connection and try again. If only one language fails, its runtime may be unavailable. Keep a copy of your work and report the problem title, language and error text.', '/contact?topic=problem', 'Report a problem'],
      ['Can the AI assistant see my code?', 'Ask AI can use details such as your current exercise and result. You choose when to attach your code or request a code review. If live AI is unavailable, the assistant can show local tips.', '/privacy', 'Read the privacy policy'],
    ],
  },
  {
    title: 'Account and progress',
    questions: [
      ['I forgot my password. How do I reset it?', 'Enter your account email to request a password reset link. Check your spam folder if the email doesn’t arrive.', '/auth?mode=forgot', 'Reset password'],
      ['Where is my verification code?', 'Check the inbox and spam folder for the email you used to sign up. On the verification screen, select Resend code and use the latest six-digit code. Never share the code.', '/contact?topic=account', 'Get account help'],
      ['Where is my progress saved?', 'Guest practice and editor drafts stay in your browser. Sign in to sync supported progress and review your dashboard. Copy important drafts before switching devices or clearing site data.', '/dashboard', 'Open dashboard'],
    ],
  },
];

export default function HelpCenter() {
  const [query, setQuery] = useState('');
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = groups.map(({ title, questions }) => ({
    title,
    questions: questions.filter(([q, a]) => {
      const text = (title + ' ' + q + ' ' + a).toLowerCase();
      return terms.every(term => text.includes(term));
    }),
  })).filter(group => group.questions.length);

  const count = matches.reduce((total, group) => total + group.questions.length, 0);
  return (
    <section className="info-narrow">
      <header className="text-center">
        <p className="info-kicker justify-center">Help center</p>
        <h1>What do you need help with?</h1>
        <div role="search" className="info-search">
          <Search size={19} />
          <input type="search" aria-label="Search help" placeholder="Search for a topic, like password or submit"
            value={query} onChange={event => setQuery(event.target.value)} />
          {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={18} /></button>}
        </div>
      </header>
      <p role="status" className={matches.length ? 'sr-only' : 'py-6 text-center'}>
        {count ? count + (count === 1 ? ' question' : ' questions') : 'No matching questions. Try a shorter search or contact us below.'}
      </p>
      {matches.map(group => (
        <section key={group.title} className="faq-group">
          <h2>{group.title}</h2>
          {group.questions.map(([question, answer, to, label]) => (
            <details key={question}>
              <summary>{question}<ChevronDown size={18} /></summary>
              <p>{answer}</p>
              {to && <Link className="info-link" to={to}>{label} <ArrowRight size={14} /></Link>}
            </details>
          ))}
        </section>
      ))}
      <div className="info-panel mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2>Still need help?</h2>
        <Link to="/contact" className="info-action">Contact us <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
