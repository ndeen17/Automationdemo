import { useState, type ReactNode } from 'react';
import { HOUR, fmt, fmtDay, isMyTask, meLabel, waitingOn, ymd, type Me, type Req, type Settings } from '../model';
import { useStore } from '../store';
import { ActorIcon, Actions, Card, Msg, Progress, Rows, StatusPill } from '../ui';
import { ArrowLeft, BadgeCheck, CalendarCheck, CalendarPlus, Check, CheckCircle2, FastForward, FileText, Gauge, History, Hourglass, ListChecks, ListTodo, MessageSquare, Plus, Reply, RotateCcw, SearchX, Send, Undo2, X } from '../icons';
import * as W from '../workflow';
import type { Ctx } from '../workflow';

function useRun(id: string) {
  const { act } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: (c: Ctx) => void) => {
    setBusy(true);
    setError(null);
    const res = await act(id, fn);
    setBusy(false);
    if (res.error) setError(res.error);
    return !res.error;
  };
  return { busy, error, run };
}

export default function RequestPage({ id }: { id: string }) {
  const { requests, me, settings, now } = useStore();
  const r = requests.find((x) => x.id === id);
  if (!r)
    return (
      <Card title="Request not found" icon={SearchX}>
        <p>There’s no request called {id}. It may have been removed when the data was reset.</p>
        <a className="back" href="#/tasks"><ArrowLeft /> Back to my tasks</a>
      </Card>
    );
  const mine = me ? isMyTask(r, me) : false;

  return (
    <>
      <a className="back" href="#/tasks">
        <ArrowLeft /> Back to my tasks
      </a>
      <Card
        title={
          <>
            {r.id} <span className="muted">· {r.testType}</span>
          </>
        }
        right={<StatusPill r={r} />}
      >
        <Progress r={r} />
        {r.status !== 'closed' && r.status !== 'withdrawn' && (
          <p className="waiting">
            <Hourglass /> Waiting on: <b>{waitingOn(r)}</b>
            {mine && <span className="pill info">That’s you</span>}
          </p>
        )}
        {me && (
          // Re-created whenever the request moves on, so forms start fresh (e.g. a repeat test).
          <ActionPanel key={`${r.status}-${r.attempts.length}-${r.reportVersion ?? 0}`} r={r} me={me} settings={settings} now={now} />
        )}
      </Card>

      <Details r={r} settings={settings} now={now} />
      <Record r={r} />
      <Shortcut r={r} />
    </>
  );
}

// ---------------- Actions ----------------

function ActionPanel({ r, me, settings, now }: { r: Req; me: Me; settings: Settings; now: number }) {
  const { busy, error, run } = useRun(r.id);
  let body: ReactNode = null;

  if (me.role === 'requester' && r.unit === me.unit) body = <RequesterActions r={r} run={run} busy={busy} />;
  if (me.role === 'intake') body = <IntakeActions r={r} run={run} busy={busy} />;
  if (me.role === 'scheduler') body = <SchedulerActions r={r} run={run} busy={busy} settings={settings} now={now} />;
  if (me.role === 'team' && r.booking?.team === me.team) body = <TeamActions r={r} run={run} busy={busy} settings={settings} />;
  if (me.role === 'engineer') body = <EngineerActions r={r} run={run} busy={busy} />;
  if (me.role === 'approver') body = <ApproverActions r={r} run={run} busy={busy} who={`Approver ${me.approver}`} />;
  if (me.role === 'manager') body = <ManagerActions r={r} run={run} busy={busy} />;

  if (!body) return null;
  return (
    <div className="task-box">
      <div className="task-label">
        <ListTodo /> Your task
      </div>
      {body}
      {error && <Msg tone="err">{error}</Msg>}
    </div>
  );
}

type P = { r: Req; run: (fn: (c: Ctx) => void) => Promise<boolean>; busy: boolean };

function RequesterActions({ r, run, busy }: P) {
  const [reason, setReason] = useState(r.reason);
  const [q, setQ] = useState('');
  if (r.status === 'returned' && !r.intakeEscalated)
    return (
      <>
        <h3>Your request was sent back</h3>
        <Msg tone="warn">{r.returnReason}</Msg>
        <label className="field">
          If it’s a separate need, explain why
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <Actions>
          <button disabled={busy || reason.trim() === r.reason} onClick={() => run((c) => W.resend(c, reason))}>
            <Send /> Explain and send again
          </button>
          <button className="alt" disabled={busy} onClick={() => run((c) => W.withdraw(c, 'the requester withdrew it'))}>
            <X /> Withdraw it
          </button>
        </Actions>
      </>
    );
  if (r.status === 'returned') return <Msg tone="info">This wasn’t fixed in time, so the intake owner is deciding on it.</Msg>;
  if (r.status === 'report')
    return (
      <>
        <h3>Your report is ready</h3>
        <p>Read it below. If it’s all clear, close the request. If not, ask a question and the test team will answer.</p>
        <Actions>
          <button disabled={busy} onClick={() => run(W.closeRequest)}>
            <CheckCircle2 /> Looks good: close the request
          </button>
        </Actions>
        <label className="field">
          Or ask a question about the report
          <input value={q} placeholder="For example: which equipment was used?" onChange={(e) => setQ(e.target.value)} />
        </label>
        <Actions>
          <button className="alt" disabled={busy || !q.trim()} onClick={() => run((c) => W.askQuestion(c, q))}>
            <MessageSquare /> Send question
          </button>
        </Actions>
      </>
    );
  if (r.revisedDate && r.status === 'booked')
    return <Msg tone="info">No time was free by your date. The new date is {r.booking && fmtDay(r.booking.start)}.</Msg>;
  return null;
}

function IntakeActions({ r, run, busy }: P) {
  if (r.status !== 'returned') return null;
  return (
    <>
      <h3>{r.intakeEscalated ? 'Needs your decision' : 'Sent back to the requester'}</h3>
      <Msg tone="warn">{r.returnReason}</Msg>
      {r.intakeEscalated ? (
        <Actions>
          <button disabled={busy} onClick={() => run(W.intakeAccept)}>
            <Check /> Accept it anyway
          </button>
          <button className="alt" disabled={busy} onClick={() => run((c) => W.withdraw(c, `closed by the intake owner as a repeat of ${r.duplicateOf ?? 'another request'}`))}>
            <X /> Close it as a repeat
          </button>
        </Actions>
      ) : (
        <p className="note">If the requester doesn’t fix it in time, it comes to you.</p>
      )}
    </>
  );
}

function SchedulerActions({ r, run, busy, settings, now }: P & { settings: Settings; now: number }) {
  if (r.status !== 'noSlot') return null;
  const free = W.freeSlots(settings, r, now).slice(0, 6);
  const tt = settings.testTypes.find((t) => t.name === r.testType);
  return (
    <>
      <h3>Find a time</h3>
      <p>
        Nothing is free by <b>{fmtDay(new Date(`${r.neededBy}T12:00`).getTime())}</b>. Pick a later time, or add a new slot. The
        requester will see the new date.
      </p>
      {free.length ? (
        <table className="grid">
          <tbody>
            {free.map((s) => (
              <tr key={s.id}>
                <td>{fmt(s.start)}</td>
                <td>{s.team}</td>
                <td>{s.equipment}</td>
                <td>
                  <button disabled={busy} onClick={() => run((c) => W.bookSlot(c, s.id))}>
                    <CalendarCheck /> Book
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="note">No later times are free either.</p>
      )}
      <SlotForm teams={tt?.teams ?? settings.teams} />
    </>
  );
}

export function SlotForm({ teams }: { teams: string[] }) {
  const { settings, act, now } = useStore();
  const [team, setTeam] = useState(teams[0] ?? '');
  const [equipment, setEquipment] = useState(settings.equipment[0] ?? '');
  const [day, setDay] = useState(ymd(now + 24 * HOUR));
  const [time, setTime] = useState('10:00');
  const [msg, setMsg] = useState<string | null>(null);
  async function add() {
    const start = new Date(`${day}T${time}`).getTime();
    if (!(start > Date.now())) return setMsg('Please choose a time in the future.');
    const res = await act(null, (c) => W.addSlot(c, { team, equipment, start }));
    setMsg(res.error ?? `Added: ${team}, ${fmt(start)}.`);
  }
  return (
    <details className="extras">
      <summary>
        <CalendarPlus /> Add a new time slot
      </summary>
      <div className="form four">
        <label>
          Team
          <select value={team} onChange={(e) => setTeam(e.target.value)}>
            {teams.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Equipment
          <select value={equipment} onChange={(e) => setEquipment(e.target.value)}>
            {settings.equipment.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Day
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label>
          Time
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <Actions>
        <button className="alt" onClick={add}>
          <Plus /> Add slot
        </button>
      </Actions>
      {msg && <p className="note">{msg}</p>}
    </details>
  );
}

const CHECKS = ['The set-up is approved', 'The equipment is ready', 'The test was done the standard way', 'The records are complete'];

function TeamActions({ r, run, busy, settings }: P & { settings: Settings }) {
  const tt = settings.testTypes.find((t) => t.name === r.testType);
  const [why, setWhy] = useState('');
  const [ticked, setTicked] = useState(CHECKS.map(() => false));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (tt?.measures ?? []).map((m) => {
        const v = m.min !== undefined && m.max !== undefined ? (m.min + m.max) / 2 : m.min !== undefined ? m.min + 12 : (m.max ?? 10) - 2;
        return [m.name, String(v)];
      }),
    ),
  );
  const [answer, setAnswer] = useState('');

  if (r.status === 'booked')
    return (
      <>
        <h3>New booking for your team</h3>
        <p>
          {r.booking && fmt(r.booking.start)} · {r.booking?.equipment}
        </p>
        <Actions>
          <button disabled={busy} onClick={() => run(W.teamAccept)}>
            <Check /> Accept the booking
          </button>
        </Actions>
        <label className="field">
          Can’t do it? Say why
          <input value={why} placeholder="For example: team unavailable" onChange={(e) => setWhy(e.target.value)} />
        </label>
        <Actions>
          <button className="alt" disabled={busy || !why.trim()} onClick={() => run((c) => W.teamDecline(c, why))}>
            <X /> Turn it down
          </button>
        </Actions>
      </>
    );

  if (r.status === 'toTest' || r.status === 'retest') {
    const all = ticked.every(Boolean);
    return (
      <>
        <h3>{r.status === 'retest' ? 'Repeat the test' : 'Do the test'}</h3>
        {r.status === 'retest' && <Msg tone="warn">The last try is kept on record. Please do the test again.</Msg>}
        <div className="checks">
          {CHECKS.map((c, i) => (
            <label key={c} className="check">
              <input type="checkbox" checked={ticked[i]} onChange={() => setTicked((t) => t.map((v, j) => (j === i ? !v : v)))} />
              {c}
            </label>
          ))}
        </div>
        <h3>Readings from {r.booking?.equipment ?? 'the equipment'}</h3>
        <p className="note">
          In the real system these come straight from the equipment. Here you can change a number to try a result outside the
          rules, or clear one to try a reading that doesn’t come through.
        </p>
        <div className="form four">
          {(tt?.measures ?? []).map((m) => (
            <label key={m.name}>
              {m.name}
              <input
                type="number"
                value={values[m.name] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [m.name]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <Actions>
          <button
            disabled={busy || !all}
            onClick={() =>
              run((c) =>
                W.submitResults(
                  c,
                  Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() === '' || isNaN(Number(v)) ? null : Number(v)])),
                ),
              )
            }
          >
            <Send /> Finish and send results
          </button>
          {!all && (
            <button className="alt" onClick={() => setTicked(CHECKS.map(() => true))}>
              <ListChecks /> Tick all
            </button>
          )}
        </Actions>
      </>
    );
  }

  if (r.status === 'question') {
    const q = r.questions[r.questions.length - 1];
    return (
      <>
        <h3>The requester has a question</h3>
        <Msg tone="warn">“{q?.q}”</Msg>
        <label className="field">
          Your answer
          <input value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        <Actions>
          <button disabled={busy || !answer.trim()} onClick={() => run((c) => W.answerQuestion(c, answer))}>
            <Reply /> Answer and update the report
          </button>
        </Actions>
      </>
    );
  }
  return null;
}

function EngineerActions({ r, run, busy }: P) {
  const [cause, setCause] = useState(r.cause ?? '');
  if (r.status !== 'engineer') return null;
  return (
    <>
      <h3>A result didn’t pass</h3>
      <p>The results, rules and full history are below. Record what caused it, then either send it for approval or ask for the test to be repeated.</p>
      <label className="field">
        What caused it?
        <input value={cause} placeholder="For example: set-up checked, reading is genuine" onChange={(e) => setCause(e.target.value)} />
      </label>
      <Actions>
        <button disabled={busy || !cause.trim()} onClick={() => run((c) => W.engineerDecide(c, cause, false))}>
          <Send /> Send for approval
        </button>
        <button className="alt" disabled={busy || !cause.trim()} onClick={() => run((c) => W.engineerDecide(c, cause, true))}>
          <RotateCcw /> Repeat the test
        </button>
      </Actions>
    </>
  );
}

function Decide({ r, run, busy, who, label }: P & { who: string; label: string }) {
  const [note, setNote] = useState('');
  return (
    <>
      <h3>{label}</h3>
      <label className="field">
        Note (needed if you send it back)
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <Actions>
        <button disabled={busy} onClick={() => run((c) => W.approve(c, who, 'confirmed', note))}>
          <Check /> Approve
        </button>
        <button className="alt" disabled={busy || !note.trim()} onClick={() => run((c) => W.approve(c, who, 'sentBack', note))}>
          <Undo2 /> Send back to the engineer
        </button>
      </Actions>
      {r.passed === false && <p className="note">Approving confirms the problem found in the results.</p>}
    </>
  );
}

function ApproverActions(p: P & { who: string }) {
  const a = p.r.approvals?.find((x) => x.who === p.who);
  if (p.r.status !== 'approval' || !a) return null;
  if (a.decision) return <Msg tone="ok">You’ve already decided. Waiting for the others.</Msg>;
  if (a.escalated) return <Msg tone="info">This went past your deadline, so your manager is deciding it.</Msg>;
  return <Decide {...p} label={`Your decision is needed${a.remindedAt ? ' (late: reminder sent)' : ''}`} />;
}

function ManagerActions(p: P) {
  if (p.r.status !== 'approval') return null;
  const late = (p.r.approvals ?? []).filter((a) => a.escalated && !a.decision);
  if (!late.length) return null;
  return (
    <>
      {late.map((a) => (
        <Decide key={a.who} {...p} who={a.who} label={`${a.who} didn’t reply in time. Decide for them`} />
      ))}
    </>
  );
}

// ---------------- Details ----------------

function Details({ r, now }: { r: Req; settings: Settings; now: number }) {
  return (
    <Card title="Details" icon={FileText}>
      <Rows
        rows={[
          ['Unit', r.unit],
          ['Type of test', r.testType],
          ['How urgent', r.urgency],
          ['Needed by', fmtDay(new Date(`${r.neededBy}T12:00`).getTime())],
          ['Reason', r.reason],
          ['Sent', fmt(r.createdAt)],
          ...(r.booking
            ? ([['Booking', `${r.booking.team} · ${r.booking.equipment} · ${fmt(r.booking.start)}${r.revisedDate ? ' (new date)' : ''}`]] as [string, string][])
            : []),
        ]}
      />

      {r.checks && (
        <>
          <h3 className="h-icon"><Gauge /> Results</h3>
          <table className="grid">
            <thead>
              <tr>
                <th>Reading</th>
                <th>Rule</th>
                <th>Result</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {r.checks.map((k) => (
                <tr key={k.measure} className={k.pass ? '' : 'flagrow'}>
                  <td>{k.measure}</td>
                  <td>{k.rule}</td>
                  <td>{k.value ?? '—'}</td>
                  <td>{k.pass ? <span className="pill pass">Pass</span> : <span className="pill fail">Problem</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.attempts.length > 1 && <p className="note">{r.attempts.length} tries. Earlier tries are kept in the record.</p>}
        </>
      )}
      {r.cause && <Rows rows={[['Engineer’s cause', r.cause]]} />}

      {r.approvals && (
        <>
          <h3 className="h-icon"><BadgeCheck /> Approvals</h3>
          <table className="grid">
            <tbody>
              {r.approvals.map((a) => (
                <tr key={a.who}>
                  <td>{a.who}</td>
                  <td>
                    {a.decision === 'confirmed' ? (
                      <span className="ok-text"><Check /> Approved{a.decidedBy !== a.who ? ` by ${a.decidedBy}` : ''}</span>
                    ) : a.escalated ? (
                      <span className="red">Late · with the manager</span>
                    ) : a.remindedAt ? (
                      <span className="red">Late · reminder sent</span>
                    ) : (
                      <span className="muted">Waiting · due {fmt(a.deadline)}{a.deadline - now < 6 * HOUR ? ' (soon)' : ''}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {r.reportVersion && (
        <div className="report">
          <div className="report-head">
            <b>Test report · {r.id}</b>
            <span>Version {r.reportVersion}</span>
          </div>
          <Rows
            rows={[
              ['Outcome', r.outcome ?? '—'],
              ['Results', (r.checks ?? []).map((k) => `${k.measure}: ${k.value}`).join(' · ')],
              ...(r.cause ? ([['Cause', r.cause]] as [string, string][]) : []),
              ['Approved by', r.autoApproved ? 'Automatically (routine result)' : (r.approvals ?? []).map((a) => a.decidedBy).join(' and ')],
              ...r.questions.filter((q) => q.a).map((q) => [`Q: ${q.q}`, q.a] as [string, string]),
            ]}
          />
        </div>
      )}
    </Card>
  );
}

function Record({ r }: { r: Req }) {
  return (
    <Card icon={History} title="Activity record" sub="Every step is saved automatically, with who did it and when.">
      <ol className="record">
        {r.history.map((e, i) => (
          <li key={i} className={e.flag ? 'exc' : ''}>
            <ActorIcon actor={e.actor} flag={e.flag} />
            <span className="rec-body">
              <span className="when">{fmt(e.at)}</span>
            <span>
              <b>{e.actor}:</b> {e.text}
            </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="note small legend">
        <ActorIcon actor="System" /> Automatic <ActorIcon actor="Person" /> Done by a person <ActorIcon actor="" flag /> Needed attention
      </p>
    </Card>
  );
}

function Shortcut({ r }: { r: Req }) {
  const { busy, error, run } = useRun(r.id);
  const { me } = useStore();
  const pending = r.status === 'approval' && (r.approvals ?? []).some((a) => !a.decision && !a.escalated);
  const returned = r.status === 'returned' && !r.intakeEscalated;
  if (!pending && !returned) return null;
  return (
    <div className="shortcut">
      <FastForward className="inline-icon" /> <b>Prototype shortcut.</b> Deadlines here are real ({returned ? 'hours' : 'days'}). To show what happens when one is missed,
      skip ahead.{' '}
      <button className="link" disabled={busy} onClick={() => run(W.skipAhead)}>
        <FastForward /> Skip ahead to the deadline
      </button>
      {error && <Msg tone="err">{error}</Msg>}
      <span className="small muted"> (as {me ? meLabel(me) : 'you'})</span>
    </div>
  );
}
