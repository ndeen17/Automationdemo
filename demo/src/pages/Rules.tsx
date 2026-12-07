import { useState } from 'react';
import { fmt, ruleText, type TestType } from '../model';
import { useStore } from '../store';
import { Actions, Card, Msg } from '../ui';
import { History, Save, SlidersHorizontal } from '../icons';
import { saveRules } from '../workflow';

const num = (s: string) => (s.trim() === '' || isNaN(Number(s)) ? undefined : Number(s));

export default function Rules() {
  const { settings, act } = useStore();
  const [types, setTypes] = useState<TestType[]>(() => structuredClone(settings.testTypes));
  const [auto, setAuto] = useState(settings.autoApproveRoutine);
  const [approvers, setApprovers] = useState(settings.approversNeeded);
  const [hours, setHours] = useState(settings.approvalHours);
  const [returnHours, setReturnHours] = useState(settings.returnHours);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const setLimit = (ti: number, mi: number, key: 'min' | 'max', v: string) =>
    setTypes((t) => t.map((tt, i) => (i !== ti ? tt : { ...tt, measures: tt.measures.map((m, j) => (j !== mi ? m : { ...m, [key]: num(v) })) })));
  const toggleTeam = (ti: number, team: string) =>
    setTypes((t) =>
      t.map((tt, i) => (i !== ti ? tt : { ...tt, teams: tt.teams.includes(team) ? tt.teams.filter((x) => x !== team) : [...tt.teams, team] })),
    );

  async function save() {
    const changes: string[] = [];
    types.forEach((tt, i) => {
      const old = settings.testTypes[i];
      tt.measures.forEach((m, j) => {
        const o = old?.measures[j];
        if (o && ruleText(o) !== ruleText(m)) changes.push(`${tt.name}, ${m.name}: rule changed from “${ruleText(o)}” to “${ruleText(m)}”`);
      });
      if (old && old.teams.join() !== tt.teams.join()) changes.push(`${tt.name}: teams changed to ${tt.teams.join(', ') || 'none'}`);
    });
    if (auto !== settings.autoApproveRoutine) changes.push(`Automatic approval of routine passes switched ${auto ? 'on' : 'off'}`);
    if (approvers !== settings.approversNeeded) changes.push(`Approvers needed changed from ${settings.approversNeeded} to ${approvers}`);
    if (hours !== settings.approvalHours) changes.push(`Approval deadline changed from ${settings.approvalHours} to ${hours} hours`);
    if (returnHours !== settings.returnHours) changes.push(`Time to fix a sent-back request changed from ${settings.returnHours} to ${returnHours} hours`);
    if (!changes.length) return setMsg({ tone: 'ok', text: 'Nothing has changed.' });
    const res = await act(null, (c) =>
      saveRules(c, { testTypes: types, autoApproveRoutine: auto, approversNeeded: approvers, approvalHours: hours, returnHours }, changes),
    );
    setMsg(res.error ? { tone: 'err', text: res.error } : { tone: 'ok', text: `Saved. New steps follow the new rules from now on. (${changes.length} change${changes.length > 1 ? 's' : ''} recorded.)` });
  }

  return (
    <>
      <Card icon={SlidersHorizontal} title="The rules" sub="The system follows these for every request. Changes apply from the next step onwards and are recorded.">
        <h3>Pass rules for each test</h3>
        {types.map((tt, ti) => (
          <div key={tt.name} className="rulebox">
            <b>{tt.name}</b>
            <table className="grid">
              <thead>
                <tr>
                  <th>Reading</th>
                  <th>At least</th>
                  <th>At most</th>
                </tr>
              </thead>
              <tbody>
                {tt.measures.map((m, mi) => (
                  <tr key={m.name}>
                    <td>{m.name}</td>
                    <td>
                      <input type="number" value={m.min ?? ''} onChange={(e) => setLimit(ti, mi, 'min', e.target.value)} />
                    </td>
                    <td>
                      <input type="number" value={m.max ?? ''} onChange={(e) => setLimit(ti, mi, 'max', e.target.value)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="team-picks">
              Teams who can do it:
              {settings.teams.map((t) => (
                <label key={t} className="inline-check">
                  <input type="checkbox" checked={tt.teams.includes(t)} onChange={() => toggleTeam(ti, t)} /> {t}
                </label>
              ))}
            </div>
          </div>
        ))}

        <h3>Approval</h3>
        <label className="check">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Approve routine results automatically when everything passes
        </label>
        <div className="form three">
          <label>
            People needed to approve unusual results
            <select value={approvers} onChange={(e) => setApprovers(Number(e.target.value))}>
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Time each approver has (hours)
            <input type="number" min={1} value={hours} onChange={(e) => setHours(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <label>
            Time to fix a sent-back request (hours)
            <input type="number" min={1} value={returnHours} onChange={(e) => setReturnHours(Math.max(1, Number(e.target.value) || 1))} />
          </label>
        </div>
        {msg && <Msg tone={msg.tone}>{msg.text}</Msg>}
        <Actions>
          <button onClick={save}>
            <Save /> Save the rules
          </button>
        </Actions>
      </Card>
      <ChangeLog />
    </>
  );
}

export function ChangeLog() {
  const { settings } = useStore();
  const log = [...settings.changeLog].reverse();
  return (
    <Card icon={History} title="Rule and resource changes" sub="Every change to the rules, teams, equipment or time slots.">
      {log.length ? (
        <ol className="record">
          {log.slice(0, 50).map((e, i) => (
            <li key={i}>
              <span className="when">{fmt(e.at)}</span>
              <span>
                <b>{e.actor}:</b> {e.text}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty">No changes yet.</p>
      )}
    </Card>
  );
}
