import { useState } from 'react';
import { ROLES, type Me, type RoleId } from '../model';
import { useStore } from '../store';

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
      <a className="back" href="#/home">
        ← Back to the overview
      </a>
      <section className="card">
        <span className="badge-dark">Step 1 of the prototype</span>
        <h1 className="page-title">Who are you?</h1>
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
