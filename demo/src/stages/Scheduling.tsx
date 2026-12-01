import { useState } from 'react';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type Phase = 'start' | 'noSlot' | 'booked' | 'accepted';

export default function Scheduling() {
  const { has, addLog, run, setRun, next } = useDemo();
  const [phase, setPhase] = useState<Phase>('start');
  const [declinedOnce, setDeclinedOnce] = useState(false);

  function book(team: string, slotDay: number) {
    const slot = `Day ${slotDay}, 10:00 to 12:00`;
    setRun({ team, slotDay, slot });
    addLog('System', `Found ${team}, Equipment 07, ${slot}`, 1);
    addLog('System', 'Booked it and sent calendar invites', 1);
    setPhase('booked');
  }

  function match() {
    addLog('System', 'Read what the test needs', 30);
    if (has('noSlot')) {
      addLog('System', 'No time free before Day 3: told the scheduler', 1, true);
      setPhase('noSlot');
      return;
    }
    book('Team B', 2);
  }

  function addCapacity() {
    addLog('Scheduler', 'Opened an extra slot on Day 4', 25, true);
    addLog('System', 'Showed the requester the new date: Day 4', 1, true);
    setRun({ revisedDate: true });
    book('Team B', 4);
  }

  function decline() {
    addLog('Test team', `${run.team} turned down the booking`, 40, true);
    addLog('System', 'Looked for another team automatically', 1, true);
    setDeclinedOnce(true);
    book('Team C', run.slotDay);
  }

  function accept() {
    addLog('Test team', `${run.team} accepted the booking`, 20);
    setPhase('accepted');
  }

  const mustDecline = has('declined') && !declinedOnce;
  const active = phase === 'start' ? 1 : phase === 'booked' ? 5 : phase === 'accepted' ? 6 : 3;
  const role = phase === 'noSlot' ? 'Scheduler' : phase === 'start' ? 'System' : 'Test team';

  return (
    <StageShell
      idx={1}
      role={role}
      title={phase === 'accepted' ? 'Booking confirmed' : phase === 'start' ? 'Find a time' : 'Booked'}
      sub="The system works out who, what and when. No back-and-forth emails."
      active={active}
      problemAt={phase === 'noSlot' ? 3 : undefined}
    >
      {(phase === 'start' || phase === 'noSlot') && (
        <Rows
          rows={[
            ['What the test needs', '2 trained testers, Equipment 07, 2 hours'],
            ['Needed by', 'Day 3'],
          ]}
        />
      )}

      {phase === 'start' && (
        <Actions>
          <button onClick={match}>Find a time</button>
        </Actions>
      )}

      {phase === 'noSlot' && (
        <>
          <Msg tone="warn">
            <b>No time is free before Day 3.</b> Everyone who can do this test is booked. The scheduler has been told.
          </Msg>
          <Actions>
            <button onClick={addCapacity}>Scheduler opens an extra slot on Day 4</button>
          </Actions>
        </>
      )}

      {(phase === 'booked' || phase === 'accepted') && (
        <>
          <Rows
            rows={[
              ['Team', run.team],
              ['Equipment', 'Equipment 07'],
              ['When', run.slot],
              ['Calendar invites', 'Sent'],
            ]}
          />
          {run.revisedDate && <Msg tone="info">The requester can see the new date (Day 4).</Msg>}
          {declinedOnce && phase === 'booked' && (
            <Msg tone="info">Team B couldn’t do it, so the system found another team straight away.</Msg>
          )}
          {phase === 'booked' && (
            <Actions>
              {mustDecline ? (
                <button className="warnbtn" onClick={decline}>
                  Team B turns it down
                </button>
              ) : (
                <button onClick={accept}>Accept the booking</button>
              )}
            </Actions>
          )}
          {phase === 'accepted' && (
            <>
              <Msg tone="ok">Booking accepted.</Msg>
              <Actions>
                <button onClick={next}>Next: testing →</button>
              </Actions>
            </>
          )}
        </>
      )}
    </StageShell>
  );
}
