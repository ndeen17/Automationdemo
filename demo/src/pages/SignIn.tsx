import { ROLES } from '../model';
import { ArrowLeft, ChevronRight, ROLE_ICONS } from '../icons';

/** Choose a role, then sign in as that role (see Login.tsx). */
export default function SignIn() {
  return (
    <div className="narrow">
      <a className="back" href="#/home">
        <ArrowLeft /> Back to the overview
      </a>
      <section className="card">
        <span className="badge-dark">Step 1 of the prototype</span>
        <h1 className="page-title">Who are you?</h1>
        <p className="sub">
          Choose a role to sign in and see what that person sees. Sign out at any time to follow a request from one person
          to the next. To begin, a Requester sends a request.
        </p>
        <div className="roles">
          {ROLES.map((r) => {
            const Icon = ROLE_ICONS[r.id];
            return (
              <a key={r.id} className="role" href={`#/login/${r.id}`}>
                <span className="role-icon">
                  <Icon />
                </span>
                <span>
                  <b>{r.name}</b>
                  {r.does}
                </span>
                <ChevronRight className="role-go" />
              </a>
            );
          })}
        </div>
        <p className="note small">This is a prototype. All names and numbers are examples. Please don’t enter real case details.</p>
      </section>
    </div>
  );
}
