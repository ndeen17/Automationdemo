import { useEffect, useRef, useState } from 'react';
import { ago, isMine, isMyTask, meLabel, type Me } from './model';
import { StoreProvider, useRoute, useStore } from './store';
import SignIn from './pages/SignIn';
import Home from './pages/Home';
import NewRequest from './pages/NewRequest';
import RequestPage from './pages/RequestPage';
import Landing from './pages/Landing';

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

  if (route === '/home' || (!me && route === '/')) return <Landing />;

  let page;
  if (!me || route === '/signin') page = <SignIn />;
  else if (route === '/new' && me.role === 'requester') page = <NewRequest />;
  else if (route.startsWith('/r/')) page = <RequestPage id={decodeURIComponent(route.slice(3))} />;
  else page = <Home />;

  return (
    <>
      <header className="top">
        <a className="brand" href="#/home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16">
              <path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3z" fill="currentColor" />
              <path d="M8.5 12.2l2.3 2.3 4.7-4.9" stroke="#0b0f0d" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          Integrity Testing
        </a>
        {me && route !== '/signin' && (
          <nav className="top-nav">
            <a href="#/" className={route === '/' ? 'on' : ''}>
              My tasks
            </a>
            {me.role === 'requester' && (
              <a href="#/new" className={route === '/new' ? 'on' : ''}>
                Ask for a test
              </a>
            )}
          </nav>
        )}
        {me && route !== '/signin' && (
          <div className="top-right">
            <Bell me={me} />
            <span className="viewing">
              Signed in as <b>{meLabel(me)}</b>
            </span>
            <button
              className="ghost"
              onClick={() => {
                setMe(null);
                location.hash = '/signin';
              }}
            >
              Switch role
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
      <button className="ghost" aria-label={`Updates, ${tasks} tasks waiting`} onClick={() => setOpen((o) => !o)}>
        🔔{tasks > 0 && <span className="badge">{tasks}</span>}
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
                    <span className="when">
                      {u.id} · {ago(u.at, now)}
                    </span>
                    <span>
                      <b>{u.actor}:</b> {u.text}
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
