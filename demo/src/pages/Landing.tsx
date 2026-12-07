import { useStore } from '../store';

const go = (to: string) => (location.hash = to);
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const BENEFITS = [
  { t: 'No more hand-offs by hand', d: 'Each step passes itself on to the next person, so work stops waiting in inboxes.' },
  { t: 'Live status for every test', d: 'Anyone can see where a request is and who it’s waiting on, at any moment.' },
  { t: 'People decide what matters', d: 'Routine results are approved automatically. Anything unusual always goes to people.' },
  { t: 'A full record, every time', d: 'Every step is saved with who did it and when, ready for compliance checks.' },
];

const STEPS = [
  { t: 'Request', d: 'Someone asks for a test using an online form. It’s checked before it’s accepted.' },
  { t: 'Scheduling', d: 'The system finds the right people, equipment and time, and books it.' },
  { t: 'Testing', d: 'The team follows a checklist. Results are saved straight from the equipment.' },
  { t: 'Checking', d: 'The system compares the results with the rules and flags any problem.' },
  { t: 'Approval', d: 'Routine passes are approved automatically. Unusual results go to people.' },
  { t: 'Report', d: 'A report is created and shared, then the request is filed and closed.' },
];

const FACTS: [string, string, string][] = [
  ['6', 'steps from request to report', 'g'],
  ['11', 'roles, each with their own view', 'r'],
  ['1', 'shared record for every request', 'n'],
  ['0', 'forms passed on by hand', 'w'],
];

const FAQS = [
  ['What is this?', 'A working prototype of how integrity testing could run on one system, from the first request to the final report. It is not a live system.'],
  ['Who uses it?', 'Requesters, schedulers, test teams, engineers, approvers and managers, plus operations, the process owner, compliance and administrators. Each sees only what they need.'],
  ['Does it replace people’s judgement?', 'No. The system handles routine steps and hand-offs. Any result that isn’t routine goes to people, who decide within a set deadline.'],
  ['What happens when something goes wrong?', 'Each problem has a set route: incomplete requests are sent back, missing results are repeated, late approvals get a reminder and then go to a manager.'],
  ['Is the data real?', 'No. All names and numbers are examples. Work you do in the prototype is saved only in your own browser.'],
  ['What would come next?', 'A first phase to map how testing works today, measure it, and agree targets, led by a named business owner.'],
];

function Ring({ n }: { n: number }) {
  return (
    <span className="l-ring" aria-hidden="true">
      <span>{n}</span>
    </span>
  );
}

function Preview() {
  return (
    <div className="l-preview" aria-label="Example of a request in the prototype">
      <div className="l-pv-head">
        <div>
          <b>IT-0042</b>
          <span>Test type 1 · Unit A</span>
        </div>
        <span className="l-pv-pill">Waiting for approval</span>
      </div>
      <ol className="l-pv-steps">
        {STEPS.map((s, i) => (
          <li key={s.t} className={i < 4 ? 'done' : i === 4 ? 'now' : ''}>
            <span>{i < 4 ? '✓' : i + 1}</span>
            {s.t}
          </li>
        ))}
      </ol>
      <div className="l-pv-wait">
        Waiting on <b>Approver 2</b> · due in 31 hours
      </div>
      <ul className="l-pv-log">
        <li>
          <i className="ok" />
          <span>
            <b>Team B</b> saved results straight from Equipment 07
          </span>
        </li>
        <li>
          <i className="alert" />
          <span>
            <b>System</b> found Reading B over the limit and alerted an engineer
          </span>
        </li>
        <li>
          <i />
          <span>
            <b>Engineer</b> recorded the cause and sent it for approval
          </span>
        </li>
        <li>
          <i className="ok" />
          <span>
            <b>Approver 1</b> approved
          </span>
        </li>
      </ul>
    </div>
  );
}

export default function Landing() {
  const { me } = useStore();
  const enter = () => go(me ? '/' : '/signin');
  const enterLabel = me ? 'Open my tasks' : 'Try the prototype';

  return (
    <div className="landing">
      <section className="l-dark l-hero-wrap">
        <header className="l-nav">
          <a className="l-brand" href="#/home">
            <span className="l-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3z" fill="currentColor" />
                <path d="M8.5 12.2l2.3 2.3 4.7-4.9" stroke="#0b0f0d" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              Integrity Testing
              <small>Workflow prototype</small>
            </span>
          </a>
          <nav className="l-links">
            <button onClick={() => scrollTo('why')}>Why</button>
            <button onClick={() => scrollTo('how')}>How it works</button>
            <button onClick={() => scrollTo('roles')}>Who it’s for</button>
            <button onClick={() => scrollTo('faq')}>FAQs</button>
          </nav>
          <div className="l-nav-cta">
            <button className="l-btn l-btn-dark" onClick={() => go('/signin')}>
              Choose a role
            </button>
            <button className="l-btn l-btn-light" onClick={enter}>
              {me ? 'My tasks' : 'Start'}
            </button>
          </div>
        </header>

        <div className="l-hero">
          <div className="l-hero-copy">
            <button className="l-chip" onClick={() => scrollTo('how')}>
              <span className="l-chip-new">New</span> One system, request to report <span aria-hidden="true">→</span>
            </button>
            <h1>
              Integrity testing, <em>automated</em> from end to end
            </h1>
            <p>
              Today each test is passed from person to person by hand. Work waits, effort is repeated, and nobody can see where
              things are. This prototype shows how one system could move every test along on its own, and bring people in
              only when they’re needed.
            </p>
            <div className="l-hero-cta">
              <button className="l-btn l-btn-green" onClick={enter}>
                {enterLabel}
              </button>
              <button className="l-btn l-btn-light" onClick={() => scrollTo('how')}>
                See how it works
              </button>
            </div>
          </div>
          <Preview />
        </div>
      </section>

      <div className="l-strip">
        <span>Every step recorded</span>
        <span>Routine work done automatically</span>
        <span>People decide anything unusual</span>
        <span>Clear deadlines and reminders</span>
      </div>

      <section className="l-light" id="why">
        <div className="l-inner l-center">
          <span className="l-badge">Why change</span>
          <h2>
            One system.
            <br />
            <em>No more hand-offs.</em>
          </h2>
        </div>
        <div className="l-inner l-grid2">
          {BENEFITS.map((b, i) => (
            <div className="l-card" key={b.t}>
              <Ring n={i + 1} />
              <div>
                <h3>{b.t}</h3>
                <p>{b.d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="l-inner l-center">
          <button className="l-btn l-btn-green" onClick={enter}>
            {enterLabel} →
          </button>
        </div>
        <div className="l-glow-bottom" aria-hidden="true" />
      </section>

      <section className="l-dark" id="how">
        <div className="l-inner">
          <span className="l-badge l-badge-outline">How it works</span>
          <h2>
            From request to report
            <br />
            in <em>6 clear steps</em>
          </h2>
        </div>
        <div className="l-inner l-grid3">
          {STEPS.map((s, i) => (
            <div className="l-step" key={s.t}>
              <Ring n={i + 1} />
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
        <div className="l-inner l-center">
          <button className="l-btn l-btn-green" onClick={enter}>
            Walk through a request →
          </button>
        </div>
      </section>

      <section className="l-grey" id="roles">
        <div className="l-inner l-split">
          <div>
            <span className="l-badge">Who it’s for</span>
            <h2>Every person, in one place</h2>
            <p className="l-muted">
              Requesters, schedulers, test teams, engineers, approvers and managers each get their own list of tasks.
              Operations, compliance, the process owner and administrators see the whole picture.
            </p>
            <button className="l-arrow" onClick={() => go('/signin')} aria-label="Choose a role">
              →
            </button>
          </div>
          <div className="l-facts">
            {FACTS.map(([n, t, tone]) => (
              <div key={t} className={`l-fact ${tone}`}>
                <b>{n}</b>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-white" id="faq">
        <div className="l-inner l-narrow">
          <span className="l-badge">FAQs</span>
          <h2>Got questions? We’ve got answers</h2>
          <div className="l-faqs">
            {FAQS.map(([q, a]) => (
              <details key={q} className="l-faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="l-dark l-final">
        <div className="l-inner l-center">
          <h2>
            See it work, <em>one step at a time</em>
          </h2>
          <p>Pick a role, send a request, and follow it all the way to the final report.</p>
          <button className="l-btn l-btn-green" onClick={enter}>
            {enterLabel} →
          </button>
        </div>
        <footer className="l-inner l-foot">
          <span>Integrity Testing · Workflow prototype</span>
          <span>All names and numbers are examples. Not a live system.</span>
        </footer>
      </section>
    </div>
  );
}
