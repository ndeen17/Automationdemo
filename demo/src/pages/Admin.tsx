import { useState } from 'react';
import { fmt } from '../model';
import { useStore } from '../store';
import { Actions, Card, Msg } from '../ui';
import { CalendarClock, Plus, RotateCcw, Settings, Sparkles, Trash2 } from '../icons';
import { removeSlot, saveResources } from '../workflow';
import { SlotForm } from './RequestPage';

function ListEditor({ field, title, noun }: { field: 'teams' | 'equipment' | 'units'; title: string; noun: string }) {
  const { settings, act } = useStore();
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const list = settings[field];
  async function add() {
    const n = name.trim();
    if (!n) return;
    if (list.includes(n)) return setErr(`There’s already a ${noun} called ${n}.`);
    const res = await act(null, (c) => saveResources(c, field, [...list, n], `Added ${noun}: ${n}`));
    setErr(res.error);
    if (!res.error) setName('');
  }
  async function remove(n: string) {
    const res = await act(null, (c) => saveResources(c, field, list.filter((x) => x !== n), `Removed ${noun}: ${n}`));
    setErr(res.error);
  }
  return (
    <div className="listbox">
      <h3>{title}</h3>
      <ul>
        {list.map((n) => (
          <li key={n}>
            {n}
            {list.length > 1 && (
              <button className="link" onClick={() => remove(n)}>
                <Trash2 /> Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="addrow">
        <input value={name} placeholder={`New ${noun}`} onChange={(e) => setName(e.target.value)} />
        <button className="alt" onClick={add}>
          <Plus /> Add
        </button>
      </div>
      {err && <Msg tone="err">{err}</Msg>}
    </div>
  );
}

export default function Admin() {
  const { settings, requests, act, now, reset, loadExamples } = useStore();
  const [filling, setFilling] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const upcoming = settings.slots.filter((s) => s.start > now).sort((a, b) => a.start - b.start);

  async function clearAll() {
    if (!confirm('This deletes every request and puts the rules back to the start. Continue?')) return;
    await reset();
  }

  return (
    <>
      <Card icon={Settings} title="Teams, equipment and units" sub="New teams can be given test types on the rules page (Process owner).">
        <div className="three-col">
          <ListEditor field="teams" title="Test teams" noun="team" />
          <ListEditor field="equipment" title="Equipment" noun="equipment" />
          <ListEditor field="units" title="Requesting units" noun="unit" />
        </div>
      </Card>

      <Card icon={CalendarClock} title="Time slots" sub="The system books these automatically. Booked slots can’t be removed.">
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr>
                <th>When</th>
                <th>Team</th>
                <th>Equipment</th>
                <th>Booked for</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((s) => (
                <tr key={s.id}>
                  <td>{fmt(s.start)}</td>
                  <td>{s.team}</td>
                  <td>{s.equipment}</td>
                  <td>{s.requestId ? <a href={`#/r/${s.requestId}`}>{s.requestId}</a> : <span className="muted">Free</span>}</td>
                  <td>
                    {!s.requestId && (
                      <button
                        className="link"
                        onClick={async () => {
                          const res = await act(null, (c) => removeSlot(c, s.id));
                          setErr(res.error);
                        }}
                      >
                        <Trash2 /> Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {err && <Msg tone="err">{err}</Msg>}
        <SlotForm teams={settings.teams} />
      </Card>

      <Card icon={RotateCcw} title="Example data" sub="Start again from empty, or add example requests so every role has something to see.">
        <p>
          {requests.length} request{requests.length === 1 ? '' : 's'} saved in this browser.
        </p>
        <Actions>
          <button className="danger" onClick={clearAll}>
            <Trash2 /> Delete all requests and reset the rules
          </button>
          <button
            className="alt"
            disabled={filling}
            onClick={async () => {
              setFilling(true);
              await loadExamples();
              setFilling(false);
            }}
          >
            <Sparkles /> Add example requests
          </button>
        </Actions>
      </Card>
    </>
  );
}
