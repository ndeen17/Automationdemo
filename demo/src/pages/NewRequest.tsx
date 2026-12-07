import { useState } from 'react';
import { DAY, isOpen, ymd } from '../model';
import { useStore } from '../store';
import { Actions, Card, Msg } from '../ui';
import { FilePlus2, Send, X } from '../icons';
import { submitRequest } from '../workflow';

export default function NewRequest() {
  const { settings, me, requests, act, now } = useStore();
  const [testType, setTestType] = useState(settings.testTypes[0]?.name ?? '');
  const [urgency, setUrgency] = useState('Normal');
  const [reason, setReason] = useState('');
  const [neededBy, setNeededBy] = useState(ymd(now + 7 * DAY));
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const unit = me?.unit ?? settings.units[0];
  const missing = !reason.trim();

  async function send() {
    setTried(true);
    if (missing) return;
    setBusy(true);
    // Repeat check: same unit and test type, still open.
    const dup = requests.find((r) => isOpen(r) && r.unit === unit && r.testType === testType);
    const res = await act(null, (c) => submitRequest(c, { unit, testType, urgency, reason, neededBy, duplicateOf: dup?.id }));
    setBusy(false);
    if (res.error) setError(res.error);
    else if (res.ctx?.req) location.hash = `/r/${res.ctx.req.id}`;
  }

  return (
    <Card icon={FilePlus2} title="Ask for a test" sub="Fill in the form. The system checks it, gives it a reference number and books it.">
      <div className="form">
        <label>
          Unit
          <input value={unit} readOnly />
        </label>
        <label>
          Type of test
          <select value={testType} onChange={(e) => setTestType(e.target.value)}>
            {settings.testTypes.map((t) => (
              <option key={t.name}>{t.name}</option>
            ))}
          </select>
        </label>
        <label>
          How urgent?
          <select value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option>Normal</option>
            <option>Urgent</option>
          </select>
        </label>
        <label>
          Needed by
          <input type="date" value={neededBy} min={ymd(now)} onChange={(e) => setNeededBy(e.target.value)} />
        </label>
        <label className="full">
          Why is the test needed?
          <input
            className={tried && missing ? 'bad' : ''}
            value={reason}
            placeholder="For example: regular scheduled check"
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </div>
      {tried && missing && <Msg tone="err">Please say why the test is needed. The form can’t be sent without it.</Msg>}
      {error && <Msg tone="err">{error}</Msg>}
      <p className="note">Tip: choose a “needed by” date in the next day or two to see what happens when no time is free.</p>
      <Actions>
        <button disabled={busy} onClick={send}>
          <Send /> Send request
        </button>
        <button className="alt" onClick={() => history.back()}>
          <X /> Cancel
        </button>
      </Actions>
    </Card>
  );
}
