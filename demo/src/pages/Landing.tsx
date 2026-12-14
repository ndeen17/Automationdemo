import { useState } from 'react';
import logo from '../assets/ndlea-logo.png';
import { ROLES, type RoleId } from '../model';
import { useStore } from '../store';
import { ArrowRight, Check, ChevronDown, Menu, ROLE_ICONS, STAGE_ICONS, X } from '../icons';

const go = (to: string) => (location.hash = to);
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

// From the proposal: current state (slide 3) against target state (slides 4 to 6), stage by stage.
const COMPARE = [
  { stage: 'Request', today: 'Email and spreadsheet forms, often incomplete', next: 'An online form that checks itself before it’s accepted' },
  { stage: 'Scheduling', today: 'People, equipment and times arranged by phone and email', next: 'Matched and booked automatically, with invites sent' },
  { stage: 'Testing', today: 'Results written on paper or captured ad hoc', next: 'A guided checklist, with results saved from the equipment' },
  { stage: 'Checking', today: 'Results typed in again and worked out by hand', next: 'Results compared with the rules automatically' },
  { stage: 'Approval', today: 'Sign-offs queue up one after another', next: 'Routine results approved automatically; others decided in parallel' },
  { stage: 'Report', today: 'Reports built by hand, and status chased', next: 'Report created from a template, with a live overview' },
];

const STEPS = [
  { t: 'Request', d: 'Someone asks for a test using an online form. It’s checked before it’s accepted.', who: 'Person, then automatic' },
  { t: 'Scheduling', d: 'The system finds the right team, equipment and time, then books it.', who: 'Automatic' },
  { t: 'Testing', d: 'The team follows a checklist. Results are saved straight from the equipment.', who: 'Person' },
  { t: 'Checking', d: 'Results are compared with the rules. Anything that fails goes to an engineer.', who: 'Automatic' },
  { t: 'Approval', d: 'Routine passes are approved automatically. Unusual results go to two approvers.', who: 'Automatic or people' },
  { t: 'Report', d: 'A report is created and sent. The requester can ask a question before it closes.', who: 'Automatic' },
];

const GROUPS: { title: string; note: string; roles: RoleId[] }[] = [
  { title: 'Doing the work', note: 'Each gets a list of tasks waiting for them.', roles: ['requester', 'scheduler', 'team', 'engineer'] },
  { title: 'Making decisions', note: 'Brought in only when judgement is needed.', roles: ['approver', 'manager', 'intake'] },
  { title: 'Overseeing', note: 'See every request and set the rules.', roles: ['ops', 'owner', 'compliance', 'admin'] },
];

const FAQS = [
  ['What is this?', 'A working prototype of how integrity testing could run on one system, from the first request to the final report. It is for discussion and is not a live system.'],
  ['Does it replace people’s judgement?', 'No. The system takes care of routine steps and hand-offs. Any result that isn’t routine goes to people, who decide within a set deadline.'],
  ['What happens when something goes wrong?', 'Each problem has a set route. Incomplete requests are sent back, missing results are repeated, failed results go to an engineer, and late approvals get a reminder before going to a manager.'],
  ['Who decides what counts as routine?', 'The process owner sets the rules, and the real approval policy would be agreed with compliance. In the prototype you can change the rules and see the system follow them.'],
  ['Is the data real?', 'No. All names and numbers are examples. Anything you do in the prototype is saved only in your own browser.'],
  ['What would come next?', 'A first phase to map how testing works today, measure it, and agree targets, led by a named business owner.'],
];

function Preview() {
  return (
    <figure className="l-preview" aria-label="Example of a request in the prototype">
      <div className="l-pv-bar">
        <span>IT-0042 · Test type 1</span>
        <span className="l-pv-pill">Waiting for approval</span>
      </div>
      <ol className="l-pv-steps">
        {STEPS.map((s, i) => (
          <li key={s.t} className={i < 4 ? 'done' : i === 4 ? 'now' : ''}>
            <span>{i < 4 ? <Check /> : i + 1}</span>
            {s.t}
          </li>
        ))}
      </ol>
      <ul className="l-pv-log">
        <li>
          <i className="auto" />
          <span>
            <b>System</b> saved results from Equipment 07
          </span>
          <time>10:42</time>
        </li>
        <li>
          <i className="flag" />
          <span>
            <b>System</b> found Reading B over the limit
          </span>
          <time>10:42</time>
        </li>
        <li>
          <i className="person" />
          <span>
            <b>Engineer</b> recorded the cause
          </span>
          <time>11:15</time>
        </li>
        <li>
          <i className="person" />
          <span>
            <b>Approver 1</b> approved
          </span>
          <time>13:02</time>
        </li>
      </ul>
      <figcaption>Waiting on Approver 2 · due tomorrow, 11:16</figcaption>
    </figure>
  );
}

export function Brand({ small, light }: { small?: boolean; light?: boolean }) {
  return (
    <span className={`brand-lockup ${small ? 'small' : ''} ${light ? 'light' : ''}`}>
      <img src={logo} alt="NDLEA logo" />
      <span>
        <b>NDLEA</b>
        <small>Integrity Testing</small>
      </span>
    </span>
  );
}

export default function Landing() {
  const { me } = useStore();
  const [menu, setMenu] = useState(false);
  const open = () => go(me ? '/tasks' : '/signin');
  const openLabel = me ? 'Back to my tasks' : 'Open the prototype';
  const jump = (id: string) => {
    setMenu(false);
    scrollTo(id);
  };

  return (
    <div className="landing">
      <div className="masthead">
        <div className="l-inner masthead-inner">
          <span>National Drug Law Enforcement Agency</span>
          <span className="masthead-note">Prototype for internal review</span>
        </div>
      </div>

      <header className="l-nav">
        <div className="l-inner l-nav-inner">
          <a href="#/home" aria-label="NDLEA Integrity Testing, top of page">
            <Brand />
          </a>
          <nav className={`l-links ${menu ? 'open' : ''}`} aria-label="Sections">
            <button onClick={() => jump('compare')}>Why change</button>
            <button onClick={() => jump('how')}>How it works</button>
            <button onClick={() => jump('roles')}>Roles</button>
            <button onClick={() => jump('faq')}>Questions</button>
          </nav>
          <button className="l-btn l-btn-primary l-nav-cta" onClick={open}>
            {openLabel}
          </button>
          <button className="l-menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-inner l-hero-grid">
          <div>
            <p className="l-eyebrow">Integrity testing · end-to-end automation</p>
            <h1>From request to report, on one system.</h1>
            <p className="l-hero-lead">
              Today, each test is passed from person to person by hand. Work waits, effort is repeated, and nobody can see where
              things are. This prototype shows the same six steps running on one system that moves each test along by itself
              and brings people in only when they’re needed.
            </p>
            <div className="l-hero-cta">
              <button className="l-btn l-btn-white" onClick={open}>
                {openLabel} <ArrowRight />
              </button>
              <button className="l-btn l-btn-ghost" onClick={() => scrollTo('how')}>
                How it works
              </button>
            </div>
          </div>
          <Preview />
        </div>
      </section>

      <section className="l-section l-paper" id="compare">
        <div className="l-inner">
          <div className="l-head">
            <span className="l-label">Why change</span>
            <h2>The same six steps, without the hand-offs</h2>
            <p>Today, work stalls wherever it waits for someone to pass it on. The biggest delays are at scheduling, checking and approval.</p>
          </div>
          <div className="l-compare" role="table" aria-label="Today compared with one system">
            <div className="l-compare-row l-compare-head" role="row">
              <span role="columnheader">Step</span>
              <span role="columnheader">Today</span>
              <span role="columnheader">With one system</span>
            </div>
            {COMPARE.map((c, i) => {
              const Icon = STAGE_ICONS[i];
              return (
                <div className="l-compare-row" role="row" key={c.stage}>
                  <span role="cell" className="l-compare-stage">
                    <Icon /> {c.stage}
                  </span>
                  <span role="cell" className="l-compare-today">
                    {c.today}
                  </span>
                  <span role="cell" className="l-compare-next">
                    <Check /> {c.next}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="l-section l-green" id="how">
        <div className="l-inner">
          <div className="l-head">
            <span className="l-label l-label-light">How it works</span>
            <h2>Six steps. People only where judgement is needed.</h2>
          </div>
          <ol className="l-steps">
            {STEPS.map((s, i) => {
              const Icon = STAGE_ICONS[i];
              return (
                <li key={s.t} className="l-step">
                  <div className="l-step-top">
                    <span className="l-ring" aria-hidden="true">
                      <span>{i + 1}</span>
                    </span>
                    <Icon className="l-step-icon" />
                  </div>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                  <span className="l-step-who">{s.who}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="l-section l-white" id="roles">
        <div className="l-inner">
          <div className="l-head">
            <span className="l-label">Roles</span>
            <h2>Everyone sees what they need, and nothing more</h2>
            <p>Eleven roles, each with their own view. In the prototype you can switch between them to follow one request.</p>
          </div>
          <div className="l-groups">
            {GROUPS.map((g) => (
              <div className="l-group" key={g.title}>
                <h3>{g.title}</h3>
                <p>{g.note}</p>
                <ul>
                  {g.roles.map((id) => {
                    const r = ROLES.find((x) => x.id === id)!;
                    const Icon = ROLE_ICONS[id];
                    return (
                      <li key={id}>
                        <span className="l-role-icon">
                          <Icon />
                        </span>
                        <span>
                          <b>{r.name}</b>
                          {r.does}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section l-paper" id="faq">
        <div className="l-inner l-faq-wrap">
          <div className="l-head">
            <span className="l-label">Questions</span>
            <h2>Common questions</h2>
          </div>
          <div className="l-faqs">
            {FAQS.map(([q, a]) => (
              <details key={q} className="l-faq">
                <summary>
                  {q}
                  <ChevronDown className="l-faq-icon" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="l-footer">
        <div className="l-inner l-footer-cta">
          <div>
            <h2>Follow one request from start to finish</h2>
            <p>Choose a role, send a request, then switch roles to move it along. It takes about five minutes.</p>
          </div>
          <button className="l-btn l-btn-white" onClick={open}>
            {openLabel} <ArrowRight />
          </button>
        </div>
        <div className="l-inner l-footer-base">
          <Brand small light />
          <span className="l-motto">Professionalism, Dedication and Integrity</span>
          <span className="l-footer-note">Prototype for internal review. All names and numbers are examples.</span>
        </div>
      </footer>
    </div>
  );
}
