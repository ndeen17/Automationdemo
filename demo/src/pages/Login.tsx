import { useState, type FormEvent } from 'react';
import logo from '../assets/ndlea-logo.png';
import { ROLES, staffId, type Me, type RoleId } from '../model';
import { useStore } from '../store';
import { ArrowLeft, Eye, EyeOff, IdCard, Info, KeyRound, LogIn, ROLE_ICONS } from '../icons';

/**
 * Prototype sign-in for one role. Nothing is checked or stored: the staff ID and password are examples,
 * and any password is accepted. The page exists so the showcase feels like a real system.
 */
export default function Login({ role }: { role: RoleId }) {
  const { settings, setMe } = useStore();
  const def = ROLES.find((r) => r.id === role);
  const [unit, setUnit] = useState(settings.units[0]);
  const [team, setTeam] = useState(settings.teams[0]);
  const [approver, setApprover] = useState(1);
  const [password, setPassword] = useState('demo-password');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!def) {
    location.hash = '/signin';
    return null;
  }
  const me: Me = { role, ...(role === 'requester' && { unit }), ...(role === 'team' && { team }), ...(role === 'approver' && { approver }) };
  const Icon = ROLE_ICONS[role];

  function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    // A short pause so it feels like signing in; nothing is sent anywhere.
    setTimeout(() => {
      setMe(me);
      location.hash = '/tasks';
    }, 650);
  }

  return (
    <div className="login">
      <a className="back" href="#/signin">
        <ArrowLeft /> Choose a different role
      </a>
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <img src={logo} alt="NDLEA logo" />
          <div>
            <b>NDLEA</b>
            <span>Integrity Testing</span>
          </div>
        </div>

        <div className="login-role">
          <span className="role-icon">
            <Icon />
          </span>
          <div>
            <span className="badge-dark">Sign in as</span>
            <h1>{def.name}</h1>
            <p>{def.does}</p>
          </div>
        </div>

        {role === 'requester' && (
          <label className="field">
            Your unit
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {settings.units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
        )}
        {role === 'team' && (
          <label className="field">
            Your team
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              {settings.teams.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        )}
        {role === 'approver' && (
          <label className="field">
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

        <label className="field">
          Staff ID
          <span className="input-icon">
            <IdCard />
            <input value={staffId(me)} readOnly autoComplete="off" />
          </span>
        </label>
        <label className="field">
          Password
          <span className="input-icon">
            <KeyRound />
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
            />
            <button type="button" className="reveal" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}>
              {show ? <EyeOff /> : <Eye />}
            </button>
          </span>
        </label>

        <button className="big login-submit" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : (
            <>
              <LogIn /> Sign in
            </>
          )}
        </button>

        <p className="login-note">
          <Info /> Prototype sign-in. The details are examples and any password works. Please don’t use a real password.
        </p>
      </form>
    </div>
  );
}
