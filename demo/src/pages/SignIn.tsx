import { useState } from 'react';
import { ROLES, STAGES, type Me, type RoleId } from '../model';
import { useStore } from '../store';

const BLURBS = [
  'Someone asks for a test using an online form.',
  'The system finds the right people, equipment and time.',
  'The team does the test. Results are saved straight from the equipment.',
  'The system checks the results against the rules.',
  'Normal results are approved automatically. Anything unusual goes to people.',
  'A report is created and shared, and the request is closed.',
];

export default function SignIn() {
  const { settings, setMe } = useStore();
  const [role, setRole] = useState<RoleId>('requester');
  const [unit, setUnit] = useState(settings.units[0]);
  const [team, setTeam] = useState(settings.teams[0]);
  const [approver, setApprover] = useState(1);

  function enter() {
    const me: Me = { role };
    if (role === 'requester') me.unit = unit;
    if (role === 'team') me.team = team;
    if (role === 'approver') me.approver = approver;
    setMe(me);
    location.hash = '/';
  }

  return (
    <div className="narrow">
      <section className="card start">
        <h1>Integrity testing, made automatic</h1>
        <p className="lead">
          Today, each test is passed from person to person by hand. Work waits in inboxes, and it’s hard to know where
          anything is.
        </p>
        <p className="lead">
          This prototype moves each test from start to finish on one system. People are brought in only when they’re
          needed, and every step is recorded.
        </p>
        <ol className="journey">
          {STAGES.map((s, i) => (
            <li key={s}>
              <span className="num">{i + 1}</span>
              <span>
                <b>{s}</b>
                {BLURBS[i]}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>Who are you?</h2>
        <p className="sub">
          Pick a role to see what that person sees. Switch roles at any time to follow a request from one person to the
          next. To begin, a Requester sends a request.
        </p>
        <div className="roles">
          {ROLES.map((r) => (
            <label key={r.id} className={`role ${role === r.id ? 'sel' : ''}`}>
              <input type="radio" name="role" checked={role === r.id} onChange={() => setRole(r.id)} />
              <span>
                <b>{r.name}</b>
                {r.does}
              </span>
            </label>
          ))}
        </div>

        {role === 'requester' && (
          <label className="field inline">
            Your unit
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {settings.units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
        )}
        {role === 'team' && (
          <label className="field inline">
            Your team
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              {settings.teams.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        )}
        {role === 'approver' && (
          <label className="field inline">
            Which approver
            <select value={approver} onChange={(e) => setApprover(Number(e.target.value))}>
              {Array.from({ length: Math.max(3, settings.approversNeeded) }, (_, i) => (
                <option key={i} value={i + 1}>
                  Approver {i + 1}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="actions">
          <button className="big" onClick={enter}>
            Continue →
          </button>
        </div>
        <p className="note small">This is a prototype. All names and numbers are examples. Please don’t enter real case details.</p>
      </section>
    </div>
  );
}
