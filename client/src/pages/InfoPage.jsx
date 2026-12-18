import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bug, Code2, Route, Target } from 'lucide-react';
import { problemBank, allTracks as roadmapTracks } from '../data/problemBank';
import { getProblemLesson } from '../data/guidedLessons';
import { languages } from '../../../shared/practice/signatures.mjs';
import ContactForm from './ContactForm';
import HelpCenter from './HelpCenter';
import './info.css';

function About() {
  return (
    <>
      <div className="about-intro">
        <header>
          <p className="info-kicker">About VisualDSA</p>
          <h1>See how an <span>algorithm works.</span></h1>
          <p className="info-lead">VisualDSA helps students learn data structures and algorithms by following each step, writing code, and exploring why a solution fails.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/roadmap" className="info-action">Start learning <ArrowRight size={17} /></Link>
            <Link to="/problems" className="info-link">Browse problems</Link>
          </div>
        </header>
        <figure className="search-example">
          <figcaption><span>Binary search</span><span><Target size={16} /> Find 13</span></figcaption>
          <div className="search-steps" aria-hidden="true">
            {[3, 5, 6].map((mid, step) => (
              <div key={mid}>
                {[1, 3, 5, 7, 9, 11, 13].map((n, i) => (
                  <span key={n} className={i === mid ? 'probe' : i < [0, 4, 6][step] ? 'discard' : ''}>{n}</span>
                ))}
              </div>
            ))}
          </div>
          <p className="sr-only">In the sorted list 1, 3, 5, 7, 9, 11, 13, first check 7, then 11. Both are smaller than 13, so keep looking to the right.</p>
          <div className="example-note"><span>Found in 3 checks</span>
            <Link className="info-link" to={getProblemLesson('binary-search').path}>Open lesson <ArrowRight size={15} /></Link>
          </div>
        </figure>
      </div>
      <section className="about-steps" aria-label="Learning with VisualDSA">
        <div><Route /><h2>Follow a pattern</h2>
          <p>Choose from {roadmapTracks.length} roadmap tracks. Watch how a pointer moves or a stack changes before you try it yourself.</p></div>
        <div><Code2 /><h2>Write your solution</h2>
          <p>Explore {problemBank.length} problems in {languages.length} languages. Run a small example and change the input to test your idea.</p></div>
        <div><Bug /><h2>Learn from a mistake</h2>
          <p>After submitting, replay a failing case or find a smaller example that breaks your logic. Then try the fix.</p></div>
      </section>
      <p className="mt-10 text-center text-sm">Something you wish you could learn here? <Link className="info-link" to="/contact?topic=feedback">Share an idea <ArrowRight size={15} /></Link></p>
    </>
  );
}

const guides = {
  '/privacy': {
    intro: 'Here’s what VisualDSA uses when you practice, sign in, and ask for help.',
    sections: [
      ['On this device', 'Your browser can keep code drafts, bookmarks, lesson progress and practice history. It also stores your profile and session token when you sign in. Signing out clears the session and profile. Drafts and practice history may remain on the device. Clearing site data removes local copies, including work that has never synced.'],
      ['Your account and work', 'Account records include your name, email, a hashed password and verification or reset information. We use these to sign you in and help you recover access. Signed-in activity can include saved progress, submissions, code, results and practice history. Other learners can see what you post in discussions.'],
      ['Practice notes', 'Signed-in practice can remember replays, test cases, AI feedback, custom input and interview responses in this browser. Notes are scoped to the account. You can pause saving or clear notes in Interview prep under My plan. Shared devices may retain local data until you clear it.'],
      ['Interviews and collaboration', 'Answering an AI mock interview question sends the question, your response and current code to Gemini when available. Pair rooms store published code for two hours. Anyone signed in with the invite can read and edit it. Joining a weekly contest shares a random alias and score with signed-in participants. You can leave to remove your entry.'],
      ['Optional usability study', 'If you choose to submit a response, the service keeps your account ID, completed tasks, elapsed time, difficulty area and rating for 30 days. You can delete your response from the study page. Admins see aggregate results once five students have responded.'],
      ['Services used during practice', 'Online execution sends code and test inputs to the configured Piston runner. Live AI requests use Google Gemini. A question can include recent chat, problem details, language and results. Attaching code or requesting a code review shares that code with the AI service. In the Practice lab, requesting AI feedback sends your explanation or revision along with your code, language, problem and result. Keep secrets out of code and chat.'],
      ['Email and site delivery', 'The configured email service handles verification and password resets. Your browser may request fonts and editor resources from external providers. Like the web server, these providers receive connection details such as your IP address.'],
      ['Contact messages', 'We store your reply email, topic, message, reference number, dates and request status so admins can review and respond. Marking a message resolved keeps it in the inbox.'],
      ['Your choices', 'You can practice as a guest, skip AI features, or sign out on shared devices. To ask about access, correction or deletion of stored information, contact us using the email associated with your account. Never include a password or verification code.'],
    ],
    link: 'Ask about your data', to: '/contact?topic=privacy',
  },
  '/terms': {
    intro: 'These guidelines explain how to use VisualDSA for learning and practice.',
    sections: [
      ['Your account', 'Use an email you control. Keep your sign-in details private and sign out on shared devices. Let us know if you think someone else is using your account.'],
      ['Practice responsibly', 'Use the code runner for the exercises. Don’t try to access other people’s data, bypass limits, disrupt the service or run unrelated workloads. Follow your course or interview rules when using solutions and AI tools.'],
      ['Code and discussions', 'Share only material you have permission to use. VisualDSA processes your submissions to run tests and provide feedback. Keep discussions respectful, give credit for others’ work and leave private information out of public posts.'],
      ['Check the results', 'Passing tests can miss edge cases. AI suggestions may be wrong, and cost simulations depend on the inputs and runtime. Check your reasoning and measurements before relying on them.'],
      ['Availability and drafts', 'Online execution, email and AI depend on connected services. Keep a separate copy of important work. Browser drafts can be lost when you clear site data or switch devices.'],
    ],
    link: 'Ask about the guidelines', to: '/contact',
  },
  '/accessibility': {
    intro: 'Choose a pace and a way of navigating that works for you.',
    sections: [
      ['Navigate with a keyboard', 'Use Tab and Shift + Tab to move between controls. Use the skip link at the start of the page to jump to the main content. Press Enter to follow a link and Space to toggle a focused help question. Escape closes the sign-in dialog.'],
      ['Take one step at a time', 'When a lesson offers step controls, pause playback and move through the example at your own pace. Sign in to use the playback controls. Read the problem statement and examples alongside the visual explanation.'],
      ['Adjust the display', 'Use browser zoom to make text larger. The site reduces many interface animations when your device requests reduced motion. Some visualizations still rely on movement, color and spatial layout.'],
      ['Report an obstacle', 'Tell us which page or exercise you were using, what you tried and where you got stuck. If helpful, include your browser or assistive technology. You can send feedback without signing in.'],
    ],
    link: 'Report an accessibility issue', to: '/contact?topic=accessibility',
  },
};

function Guide({ title, guide }) {
  return (
    <article className="info-narrow">
      <header>
        <p className="info-kicker">VisualDSA</p>
        <h1>{title}</h1>
        <p className="info-lead">{guide.intro}</p>
      </header>
      {guide.sections.map(([heading, text]) => (
        <section className="info-section" key={heading}><h2>{heading}</h2><p>{text}</p></section>
      ))}
      <Link className="info-secondary mt-4" to={guide.to}>{guide.link} <ArrowRight size={16} /></Link>
    </article>
  );
}

export default function InfoPage({ path, title }) {
  const container = useRef(null);
  useEffect(() => {
    const previous = document.title;
    document.title = title + ' | VisualDSA';
    container.current.focus({ preventScroll: true });
    return () => { document.title = previous; };
  }, [title]);

  return (
    <div className="info-page" ref={container} tabIndex={-1}>
      {path === '/about' && <About />}
      {path === '/help' && <HelpCenter />}
      {path === '/contact' && <ContactForm />}
      {guides[path] && <Guide title={title} guide={guides[path]} />}
    </div>
  );
}
