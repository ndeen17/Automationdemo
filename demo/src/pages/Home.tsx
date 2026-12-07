import { fmt, isMine, isMyTask, isOpen, type Req } from '../model';
import { useStore } from '../store';
import { Card, RequestTable } from '../ui';
import { Activity, CalendarClock, CheckCircle2, ListTodo, Plus } from '../icons';
import { SlotForm } from './RequestPage';
import Overview from './Overview';
import Rules from './Rules';
import Records from './Records';
import Admin from './Admin';

const INTRO: Record<string, string> = {
  requester: 'Ask for a test and follow it to the final report.',
  intake: 'Requests that were sent back and not fixed in time come to you.',
  scheduler: 'The system books most tests by itself. When it can’t find a time, it comes to you.',
  team: 'Your bookings, tests to do, and questions to answer.',
  engineer: 'Results that didn’t pass come to you with the full history.',
  approver: 'Results that aren’t routine need your approval.',
  manager: 'When an approver misses their deadline, the decision comes to you.',
};

export default function Home() {
  const { me, requests } = useStore();
  if (!me) return null;
  if (me.role === 'ops') return <Overview />;
  if (me.role === 'owner') return <Rules />;
  if (me.role === 'compliance') return <Records />;
  if (me.role === 'admin') return <Admin />;

  const tasks = requests.filter((r) => isMyTask(r, me));
  const others = requests.filter((r) => !tasks.includes(r) && isMine(r, me));
  const openOthers = others.filter(isOpen);
  const done = others.filter((r) => !isOpen(r));

  return (
    <>
      <Card
        icon={ListTodo}
        title="My tasks"
        sub={INTRO[me.role]}
        right={
          me.role === 'requester' ? (
            <button onClick={() => (location.hash = '/new')}>
              <Plus /> Ask for a test
            </button>
          ) : undefined
        }
      >
        <RequestTable list={tasks} empty={emptyText(me.role, requests)} />
      </Card>

      {me.role === 'scheduler' && <Bookings />}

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
}

function emptyText(role: string, all: Req[]) {
  if (role === 'requester') return all.length ? 'Nothing needs you right now.' : 'No requests yet. Click “Ask for a test” to start.';
  return all.length ? 'Nothing needs you right now.' : 'Nothing yet. Work appears here once a requester asks for a test.';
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
