import { DAY, HOUR, fmt, isMine, isMyTask, isOpen, waitingOn, type Me, type Req } from '../model';
import { useStore } from '../store';
import { Card, DashHeader, ExamplesPrompt, RequestTable, type TileDef } from '../ui';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  History,
  Inbox,
  ListTodo,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Settings,
  SlidersHorizontal,
  Timer,
  Undo2,
  Users,
  Wrench,
  X,
  Zap,
} from '../icons';
import { SlotForm } from './RequestPage';
import Overview from './Overview';
import Rules from './Rules';
import Records from './Records';
import Admin from './Admin';

const INTRO: Record<Me['role'], string> = {
  requester: 'Ask for a test and follow it to the final report.',
  intake: 'Requests that were sent back and not fixed in time come to you.',
  scheduler: 'The system books most tests by itself. When it can’t find a time, it comes to you.',
  team: 'Your bookings, tests to do, and questions to answer.',
  engineer: 'Results that didn’t pass come to you with the full history.',
  approver: 'Results that aren’t routine need your approval before the deadline.',
  manager: 'When an approver misses their deadline, the decision comes to you.',
  ops: 'Where every request is right now, and where work is waiting.',
  owner: 'The rules the system follows for every request.',
  compliance: 'The full record of every request, open or closed. You can view but not change anything.',
  admin: 'Teams, equipment, units and time slots.',
};

const did = (r: Req, actor: string, text: string) => r.history.some((e) => e.actor === actor && e.text.includes(text));

function dueText(ms: number): { text: string; late: boolean } {
  if (ms <= 0) return { text: 'Late', late: true };
  const h = Math.floor(ms / HOUR);
  if (h < 1) return { text: 'Under an hour', late: false };
  if (h < 24) return { text: `${h} h left`, late: false };
  return { text: `${Math.floor(h / 24)} d ${h % 24} h left`, late: false };
}

export default function Home() {
  const { me, requests, settings, now } = useStore();
  if (!me) return null;

  const tasks = requests.filter((r) => isMyTask(r, me));
  const mine = requests.filter((r) => isMine(r, me));
  const others = mine.filter((r) => !tasks.includes(r));
  const openOthers = others.filter(isOpen);
  const done = others.filter((r) => !isOpen(r));
  const count = (f: (r: Req) => boolean, list = requests) => list.filter(f).length;

  const taskCard = (extra?: Parameters<typeof RequestTable>[0]['extra']) => (
    <Card icon={ListTodo} title={`My tasks${tasks.length ? ` (${tasks.length})` : ''}`} sub="Waiting for you now, oldest first.">
      <RequestTable
        list={[...tasks].sort((a, b) => a.updatedAt - b.updatedAt)}
        me={me}
        extra={extra}
        empty={requests.length ? 'Nothing needs you right now.' : 'Nothing yet. Work appears here once a requester asks for a test.'}
      />
    </Card>
  );
  const rest = (
    <>
      {openOthers.length > 0 && (
        <Card icon={Activity} title={me.role === 'requester' ? 'My requests in progress' : 'In progress'}>
          <RequestTable list={openOthers} empty="" />
        </Card>
      )}
      {done.length > 0 && (
        <Card icon={CheckCircle2} title="Finished">
          <RequestTable list={done} empty="" showWaiting={false} />
        </Card>
      )}
    </>
  );

  let tiles: TileDef[] | undefined;
  let body: React.ReactNode;
  let action: React.ReactNode;

  switch (me.role) {
    case 'requester': {
      tiles = [
        { label: 'Open', value: count(isOpen, mine), icon: Activity },
        { label: 'Waiting on you', value: tasks.length, icon: ListTodo, tone: tasks.length ? 'good' : undefined },
        { label: 'Reports ready', value: count((r) => r.status === 'report', mine), icon: FileText },
        { label: 'Closed', value: count((r) => r.status === 'closed', mine), icon: CheckCircle2 },
      ];
      action = (
        <button onClick={() => (location.hash = '/new')}>
          <Plus /> Ask for a test
        </button>
      );
      body = (
        <>
          {taskCard()}
          {rest}
        </>
      );
      break;
    }
    case 'intake': {
      const waiting = requests.filter((r) => r.status === 'returned' && !r.intakeEscalated);
      tiles = [
        { label: 'Yours to decide', value: tasks.length, icon: Inbox, tone: tasks.length ? 'alert' : undefined },
        { label: 'With the requester', value: waiting.length, icon: Undo2, hint: `Comes to you after ${settings.returnHours} h` },
        { label: 'Accepted anyway', value: count((r) => did(r, 'Intake owner', 'Accepted the request anyway')), icon: CheckCircle2 },
        { label: 'Closed as a repeat', value: count((r) => r.status === 'withdrawn' && did(r, 'Intake owner', 'closed by the intake owner')), icon: X },
      ];
      body = (
        <>
          {taskCard()}
          <Card icon={Undo2} title="Sent back, still with the requester" sub="If they aren’t fixed in time, they come to you.">
            <RequestTable list={waiting} empty="None at the moment." />
          </Card>
        </>
      );
      break;
    }
    case 'scheduler': {
      const in7 = settings.slots.filter((s) => s.start > now && s.start < now + 7 * DAY);
      tiles = [
        { label: 'Need a time', value: tasks.length, icon: CalendarX, tone: tasks.length ? 'alert' : undefined },
        { label: 'Booked, next 7 days', value: in7.filter((s) => s.requestId).length, icon: CalendarCheck },
        { label: 'Free, next 7 days', value: in7.filter((s) => !s.requestId).length, icon: CalendarClock },
        { label: 'Turned down by teams', value: count((r) => r.declinedTeams.length > 0), icon: RotateCcw },
      ];
      body = (
        <>
          {taskCard()}
          <Week />
          <Bookings />
        </>
      );
      break;
    }
    case 'team': {
      const t = (s: Req['status']) => count((r) => r.status === s && r.booking?.team === me.team);
      tiles = [
        { label: 'To accept', value: t('booked'), icon: CalendarCheck },
        { label: 'To test', value: t('toTest'), icon: FlaskConical, tone: t('toTest') ? 'good' : undefined },
        { label: 'To repeat', value: t('retest'), icon: RotateCcw, tone: t('retest') ? 'alert' : undefined },
        { label: 'Questions', value: t('question'), icon: MessageSquare },
      ];
      body = (
        <>
          {taskCard({ head: 'Booked for', cell: (r) => (r.booking ? fmt(r.booking.start) : '—') })}
          <TeamSchedule team={me.team ?? ''} />
          {done.length > 0 && (
            <Card icon={CheckCircle2} title="Finished">
              <RequestTable list={done} empty="" showWaiting={false} />
            </Card>
          )}
        </>
      );
      break;
    }
    case 'engineer': {
      tiles = [
        { label: 'To look into', value: tasks.length, icon: Wrench, tone: tasks.length ? 'alert' : undefined },
        { label: 'Repeats asked for', value: count((r) => did(r, 'Engineer', 'Asked for the test to be repeated')), icon: RotateCcw },
        { label: 'Sent for approval', value: count((r) => did(r, 'Engineer', 'Recorded the cause') && ['approval', 'report', 'question', 'closed'].includes(r.status)), icon: Send },
        { label: 'All problems found', value: count((r) => r.passed === false), icon: AlertTriangle },
      ];
      body = (
        <>
          {taskCard({
            head: 'What failed',
            cell: (r) =>
              (r.checks ?? [])
                .filter((k) => !k.pass)
                .map((k) => `${k.measure}: ${k.value ?? 'missing'} (${k.rule})`)
                .join('; ') || '—',
          })}
          {rest}
        </>
      );
      break;
    }
    case 'approver': {
      const who = `Approver ${me.approver}`;
      const mineA = (r: Req) => r.approvals?.find((a) => a.who === who);
      tiles = [
        { label: 'Waiting on you', value: tasks.length, icon: ListTodo, tone: tasks.length ? 'good' : undefined },
        { label: 'Due within 12 hours', value: count((r) => !!mineA(r) && (mineA(r)!.deadline - now) < 12 * HOUR, tasks), icon: Timer },
        { label: 'Late', value: count((r) => !!mineA(r)?.remindedAt && !mineA(r)?.decision), icon: Clock, tone: 'alert' },
        { label: 'Approved by you', value: count((r) => r.history.some((e) => e.actor === who && e.text.startsWith('Approved'))), icon: BadgeCheck },
      ];
      if (!tiles[2].value) tiles[2].tone = undefined;
      body = (
        <>
          {taskCard({
            head: 'Deadline',
            cell: (r) => {
              const a = mineA(r);
              if (!a) return '—';
              const d = dueText(a.deadline - now);
              const late = d.late || !!a.remindedAt;
              return <span className={late ? 'red' : a.deadline - now < 12 * HOUR ? 'soon' : ''}>{a.remindedAt ? 'Late · reminder sent' : d.text}</span>;
            },
          })}
          {rest}
        </>
      );
      break;
    }
    case 'manager': {
      tiles = [
        { label: 'Passed to you', value: tasks.length, icon: Inbox, tone: tasks.length ? 'alert' : undefined },
        { label: 'Late approvals', value: count((r) => r.status === 'approval' && (r.approvals ?? []).some((a) => !a.decision && a.remindedAt)), icon: Clock },
        { label: 'In approval', value: count((r) => r.status === 'approval'), icon: BadgeCheck },
        { label: 'Decided by you', value: count((r) => r.history.some((e) => e.actor === 'Manager')), icon: CheckCircle2 },
      ];
      body = (
        <>
          {taskCard({
            head: 'Late approver',
            cell: (r) => (r.approvals ?? []).filter((a) => a.escalated && !a.decision).map((a) => a.who).join(', '),
          })}
          {rest}
        </>
      );
      break;
    }
    case 'ops':
      body = (
        <>
          <Overview />
          <WaitingBy />
        </>
      );
      break;
    case 'owner':
      tiles = [
        { label: 'Test types', value: settings.testTypes.length, icon: SlidersHorizontal },
        { label: 'Automatic approval', value: settings.autoApproveRoutine ? 'On' : 'Off', icon: Zap, tone: settings.autoApproveRoutine ? 'good' : undefined },
        { label: 'Approvers needed', value: settings.approversNeeded, icon: Users },
        { label: 'Approval deadline', value: `${settings.approvalHours} h`, icon: Timer },
      ];
      body = <Rules />;
      break;
    case 'compliance':
      tiles = [
        { label: 'Records', value: requests.length, icon: FileText },
        { label: 'Closed', value: count((r) => r.status === 'closed'), icon: CheckCircle2 },
        { label: 'Steps that needed attention', value: requests.reduce((n, r) => n + r.history.filter((e) => e.flag).length, 0), icon: AlertTriangle },
        { label: 'Rule changes', value: settings.changeLog.length, icon: History },
      ];
      body = <Records />;
      break;
    case 'admin': {
      const future = settings.slots.filter((s) => s.start > now);
      tiles = [
        { label: 'Test teams', value: settings.teams.length, icon: Users },
        { label: 'Equipment', value: settings.equipment.length, icon: Settings },
        { label: 'Free slots ahead', value: future.filter((s) => !s.requestId).length, icon: CalendarClock },
        { label: 'Booked slots ahead', value: future.filter((s) => s.requestId).length, icon: CalendarCheck },
      ];
      body = <Admin />;
      break;
    }
  }

  return (
    <>
      <DashHeader me={me} intro={INTRO[me.role]} tiles={tiles} action={action} />
      <ExamplesPrompt />
      {body}
    </>
  );
}

/** Scheduler: the next seven days of slots, booked and free. */
function Week() {
  const { settings, now } = useStore();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => start.getTime() + i * DAY);
  const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric' });
  const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
  return (
    <Card icon={CalendarClock} title="The next 7 days" sub="Green slots are booked. Outlined slots are free and will be used automatically.">
      <div className="week">
        {days.map((d) => {
          const slots = settings.slots.filter((s) => s.start >= d && s.start < d + DAY).sort((a, b) => a.start - b.start);
          return (
            <div key={d} className="week-day">
              <b>{dayFmt.format(d)}</b>
              {slots.length ? (
                slots.map((s) =>
                  s.requestId ? (
                    <a key={s.id} className="week-slot booked" href={`#/r/${s.requestId}`}>
                      <span>{timeFmt.format(s.start)}</span>
                      {s.team} · {s.requestId}
                    </a>
                  ) : (
                    <span key={s.id} className="week-slot free">
                      <span>{timeFmt.format(s.start)}</span>
                      {s.team} · free
                    </span>
                  ),
                )
              ) : (
                <span className="week-none">No slots</span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Bookings() {
  const { settings, requests, now } = useStore();
  const upcoming = settings.slots.filter((s) => s.start > now).sort((a, b) => a.start - b.start).slice(0, 12);
  return (
    <Card icon={CalendarClock} title="Upcoming time slots" sub="Booked slots show the request. Free slots are used automatically.">
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th>When</th>
              <th>Team</th>
              <th>Equipment</th>
              <th>Booked for</th>
            </tr>
          </thead>
          <tbody>
            {upcoming.map((s) => {
              const r = requests.find((x) => x.id === s.requestId);
              return (
                <tr key={s.id}>
                  <td>{fmt(s.start)}</td>
                  <td>{s.team}</td>
                  <td>{s.equipment}</td>
                  <td>{r ? <a href={`#/r/${r.id}`}>{r.id}</a> : <span className="muted">Free</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SlotForm teams={settings.teams} />
    </Card>
  );
}

/** Test team: what is booked for this team, soonest first. */
function TeamSchedule({ team }: { team: string }) {
  const { settings, requests, now } = useStore();
  const upcoming = settings.slots
    .filter((s) => s.team === team && s.requestId && s.start > now - DAY)
    .sort((a, b) => a.start - b.start)
    .slice(0, 8);
  return (
    <Card icon={CalendarCheck} title="Your team’s schedule" sub="Booked tests, soonest first.">
      {upcoming.length ? (
        <ul className="schedule">
          {upcoming.map((s) => {
            const r = requests.find((x) => x.id === s.requestId);
            return (
              <li key={s.id}>
                <span className="schedule-when">{fmt(s.start)}</span>
                <a href={`#/r/${s.requestId}`}>{s.requestId}</a>
                <span className="muted">
                  {r ? `${r.testType} · ${r.unit}` : ''} · {s.equipment}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">Nothing booked for your team yet.</p>
      )}
    </Card>
  );
}

/** Operations: open requests grouped by who they are waiting on. */
function WaitingBy() {
  const { requests } = useStore();
  const open = requests.filter(isOpen);
  const groups = new Map<string, number>();
  for (const r of open) {
    const w = waitingOn(r);
    groups.set(w, (groups.get(w) ?? 0) + 1);
  }
  const rows = [...groups.entries()].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <Card icon={Users} title="Where work is waiting" sub="Open requests, by the person or team they are waiting on.">
      {rows.length ? (
        <div className="bars">
          {rows.map(([who, n]) => (
            <div key={who} className="bar-row wide">
              <span>{who}</span>
              <span className="bar">
                <span style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <b>{n}</b>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">No open requests.</p>
      )}
    </Card>
  );
}
