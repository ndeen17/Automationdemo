import { useEffect, useRef, useState } from 'react';
import { ago, isMine, isMyTask, meLabel, type Me, type RoleId } from './model';
import { StoreProvider, useRoute, useStore } from './store';
import SignIn from './pages/SignIn';
import Home from './pages/Home';
import NewRequest from './pages/NewRequest';
import RequestPage from './pages/RequestPage';
import Login from './pages/Login';
import Landing, { Brand } from './pages/Landing';
import { ActorIcon } from './ui';
import { Bell as BellIcon, ListTodo, LogOut, Plus, ROLE_ICONS, ShieldCheck } from './icons';

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

function Shell() {
  const { me, setMe, error } = useStore();
  const [route] = useRoute();

  if (route === '/' || route === '/home') return <Landing />;

  const RoleIcon = me ? ROLE_ICONS[me.role] : ShieldCheck;
  let page;
  const loginRole = route.startsWith('/login/') ? (route.slice(7) as RoleId) : null;
  if (loginRole) page = <Login role={loginRole} />;
  else if (!me || route === '/signin') page = <SignIn />;
  else if (route === '/new' && me.role === 'requester') page = <NewRequest />;
  else if (route.startsWith('/r/')) page = <RequestPage id={decodeURIComponent(route.slice(3))} />;
  else page = <Home />;

  return (
    <>
      <div className="masthead">
        <div className="masthead-inner masthead-app">
          <span>National Drug Law Enforcement Agency</span>
          <span className="masthead-note">Integrity Testing · prototype for internal review</span>
        </div>
      </div>
      <header className="top">
        <a className="brand" href="#/home" aria-label="NDLEA Integrity Testing, overview">
          <Brand small />
        </a>
        {me && route !== '/signin' && !loginRole && (
          <nav className="top-nav">
            <a href="#/tasks" className={route === '/tasks' ? 'on' : ''}>
              <ListTodo /> My tasks
            </a>
            {me.role === 'requester' && (
              <a href="#/new" className={route === '/new' ? 'on' : ''}>
                <Plus /> Ask for a test
              </a>
            )}
          </nav>
        )}
        {me && route !== '/signin' && !loginRole && (
          <div className="top-right">
            <Bell me={me} />
            <span className="viewing">
              <RoleIcon /> <b>{meLabel(me)}</b>
            </span>
            <button
              className="ghost"
              onClick={() => {
                setMe(null);
                location.hash = '/signin';
              }}
            >
              <LogOut /> Sign out
            </button>
          </div>
        )}
      </header>
      {error && <div className="modebar err">Problem saving: {error}</div>}
      <main className="page">{page}</main>
    </>
  );
}

function Bell({ me }: { me: Me }) {
  const { requests, now } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const tasks = requests.filter((r) => isMyTask(r, me)).length;
  const updates = requests
    .filter((r) => isMine(r, me))
    .flatMap((r) => r.history.map((e) => ({ ...e, id: r.id })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8);

  return (
    <div className="bell" ref={ref}>
      <button
        className="ghost icon-only"
        aria-label={`Updates, ${tasks} task${tasks === 1 ? '' : 's'} waiting`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <BellIcon />
        {tasks > 0 && <span className="badge">{tasks}</span>}
      </button>
      {open && (
        <div className="bell-menu">
          <p className="bell-title">
            {tasks ? `${tasks} task${tasks > 1 ? 's' : ''} waiting for you` : 'Nothing waiting for you'}
          </p>
          {updates.length ? (
            <ul>
              {updates.map((u, i) => (
                <li key={i}>
                  <a
                    href={`#/r/${u.id}`}
                    onClick={() => setOpen(false)}
                    className={u.flag ? 'exc' : ''}
                  >
                    <ActorIcon actor={u.actor} flag={u.flag} />
                    <span className="bell-text">
                      <span className="when">
                        {u.id} · {ago(u.at, now)}
                      </span>
                      <span>
                        <b>{u.actor}:</b> {u.text}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="note">No updates yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
