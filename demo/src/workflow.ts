// The workflow rules. Every action is a function that changes a request (and sometimes the settings).
// The backend runs each one inside a transaction, so two people acting at once can't clash.

import { HOUR, endOfDay, fmt, fmtDay, ruleText, type Check, type Req, type Settings, type Slot } from './model';

export interface Ctx {
  req: Req | null;
  settings: Settings;
  now: number;
  actor: string;
}

export class ActionError extends Error {}

function need(c: Ctx): Req {
  if (!c.req) throw new ActionError('This request no longer exists.');
  return c.req;
}
function expect(r: Req, ...ok: Req['status'][]) {
  if (!ok.includes(r.status)) throw new ActionError('Someone else has already acted on this. The page has been updated.');
}
function log(c: Ctx, r: Req, actor: string, text: string, flag = false) {
  r.history.push({ at: c.now, actor, text, ...(flag ? { flag } : {}) });
  r.updatedAt = c.now;
}

// ---------- Automatic steps ----------

function schedule(c: Ctx, r: Req) {
  const tt = c.settings.testTypes.find((t) => t.name === r.testType);
  const deadline = endOfDay(r.neededBy);
  const free = freeSlots(c.settings, r, c.now);
  log(c, r, 'System', 'Read what the test needs and looked for a free time');
  if (!tt) {
    r.status = 'noSlot';
    log(c, r, 'System', 'This test type has no team assigned: told the scheduler', true);
    return;
  }
  // Once the requester has accepted a later date, re-matching may use any later time.
  const pick = r.revisedDate ? free[0] : free.find((s) => s.start <= deadline);
  if (!pick) {
    r.status = 'noSlot';
    log(c, r, 'System', `No time free by ${fmtDay(deadline)}: told the scheduler`, true);
    return;
  }
  book(c, r, pick);
}

export function freeSlots(s: Settings, r: Req, now: number): Slot[] {
  const tt = s.testTypes.find((t) => t.name === r.testType);
  return s.slots
    .filter((sl) => !sl.requestId && sl.start > now && !!tt?.teams.includes(sl.team) && !r.declinedTeams.includes(sl.team))
    .sort((a, b) => a.start - b.start);
}

function book(c: Ctx, r: Req, slot: Slot) {
  slot.requestId = r.id;
  r.booking = { slotId: slot.id, team: slot.team, equipment: slot.equipment, start: slot.start };
  r.status = 'booked';
  log(c, r, 'System', `Booked ${slot.team}, ${slot.equipment}, ${fmt(slot.start)} and sent calendar invites`);
  if (slot.start > endOfDay(r.neededBy)) {
    r.revisedDate = true;
    log(c, r, 'System', `Showed the requester the new date: ${fmtDay(slot.start)}`, true);
  }
}

function evaluate(c: Ctx, r: Req) {
  const tt = c.settings.testTypes.find((t) => t.name === r.testType);
  const values = r.attempts[r.attempts.length - 1].values;
  log(c, r, 'System', 'Loaded the results and the rules, and did the calculations');
  const checks: Check[] = (tt?.measures ?? []).map((m) => {
    const v = values[m.name] ?? null;
    const pass = v !== null && (m.min === undefined || v >= m.min) && (m.max === undefined || v <= m.max);
    return { measure: m.name, value: v, rule: ruleText(m), pass };
  });
  r.checks = checks;
  r.passed = checks.every((k) => k.pass);
  if (!r.passed) {
    const bad = checks.filter((k) => !k.pass).map((k) => `${k.measure} is ${k.value} (rule: ${k.rule})`);
    r.status = 'engineer';
    log(c, r, 'System', `Found a problem: ${bad.join('; ')}. Alerted an engineer with the full history`, true);
    return;
  }
  log(c, r, 'System', 'Compared the results with the rules: all passed');
  if (c.settings.autoApproveRoutine) {
    r.autoApproved = true;
    r.outcome = 'Passed';
    log(c, r, 'System', 'Rated it routine and approved it automatically');
    issueReport(c, r);
  } else {
    startApprovals(c, r, 'Automatic approval is switched off, so people must approve');
  }
}

function startApprovals(c: Ctx, r: Req, why: string) {
  const n = Math.max(1, c.settings.approversNeeded);
  r.approvals = Array.from({ length: n }, (_, i) => ({ who: `Approver ${i + 1}`, deadline: c.now + c.settings.approvalHours * HOUR }));
  r.status = 'approval';
  log(c, r, 'System', `${why}. Sent to ${r.approvals.map((a) => a.who).join(' and ')} at the same time, ${c.settings.approvalHours} hours to reply`);
}

function issueReport(c: Ctx, r: Req) {
  r.reportVersion = (r.reportVersion ?? 0) + 1;
  r.status = 'report';
  log(c, r, 'System', `Created the report (version ${r.reportVersion}), sent it to the requester and updated the overview`);
}

// ---------- People's actions ----------

export interface NewRequest {
  unit: string;
  testType: string;
  urgency: string;
  reason: string;
  neededBy: string;
  duplicateOf?: string;
}

export function submitRequest(c: Ctx, f: NewRequest) {
  const id = `IT-${String(c.settings.nextNumber).padStart(4, '0')}`;
  c.settings.nextNumber += 1;
  const r: Req = {
    id,
    createdAt: c.now,
    updatedAt: c.now,
    unit: f.unit,
    testType: f.testType,
    urgency: f.urgency,
    reason: f.reason.trim(),
    neededBy: f.neededBy,
    status: 'returned',
    declinedTeams: [],
    attempts: [],
    questions: [],
    history: [],
  };
  c.req = r;
  log(c, r, c.actor, 'Sent the request form');
  if (f.duplicateOf) {
    r.duplicateOf = f.duplicateOf;
    r.returnReason = `It looks the same as ${f.duplicateOf} (same unit and test type), which is still open.`;
    r.returnedAt = c.now;
    log(c, r, 'System', `Sent it back: it looks the same as ${f.duplicateOf}`, true);
    return;
  }
  log(c, r, 'System', `Checked the form: complete and not a repeat. Gave it reference ${id}`);
  schedule(c, r);
}

export function resend(c: Ctx, reason: string) {
  const r = need(c);
  expect(r, 'returned');
  r.reason = reason.trim();
  r.returnReason = undefined;
  r.intakeEscalated = undefined;
  log(c, r, c.actor, 'Explained it is a separate need and sent it again');
  log(c, r, 'System', 'Accepted the request');
  schedule(c, r);
}

export function withdraw(c: Ctx, why: string) {
  const r = need(c);
  expect(r, 'returned');
  r.status = 'withdrawn';
  log(c, r, c.actor, `Closed the request without a test: ${why}`);
}

export function intakeAccept(c: Ctx) {
  const r = need(c);
  expect(r, 'returned');
  r.returnReason = undefined;
  log(c, r, c.actor, 'Accepted the request anyway');
  schedule(c, r);
}

export function bookSlot(c: Ctx, slotId: string) {
  const r = need(c);
  expect(r, 'noSlot');
  const slot = c.settings.slots.find((s) => s.id === slotId);
  if (!slot || slot.requestId) throw new ActionError('That time has just been taken. Please pick another.');
  log(c, r, c.actor, `Chose a time: ${fmt(slot.start)}`);
  book(c, r, slot);
}

export function addSlot(c: Ctx, s: { team: string; equipment: string; start: number }) {
  const id = `S${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  c.settings.slots.push({ id, ...s });
  c.settings.changeLog.push({ at: c.now, actor: c.actor, text: `Added a time slot: ${s.team}, ${s.equipment}, ${fmt(s.start)}` });
  return id;
}

export function removeSlot(c: Ctx, slotId: string) {
  const slot = c.settings.slots.find((s) => s.id === slotId);
  if (!slot || slot.requestId) throw new ActionError('That slot is booked, so it can’t be removed.');
  c.settings.slots = c.settings.slots.filter((s) => s.id !== slotId);
  c.settings.changeLog.push({ at: c.now, actor: c.actor, text: `Removed a time slot: ${slot.team}, ${fmt(slot.start)}` });
}

export function teamAccept(c: Ctx) {
  const r = need(c);
  expect(r, 'booked');
  r.status = 'toTest';
  log(c, r, c.actor, 'Accepted the booking');
}

export function teamDecline(c: Ctx, why: string) {
  const r = need(c);
  expect(r, 'booked');
  const slot = c.settings.slots.find((s) => s.id === r.booking?.slotId);
  if (slot) delete slot.requestId;
  r.declinedTeams.push(r.booking!.team);
  log(c, r, c.actor, `Turned down the booking: ${why}`, true);
  r.booking = undefined;
  log(c, r, 'System', 'Looked for another team automatically', true);
  schedule(c, r);
}

export function submitResults(c: Ctx, values: Record<string, number | null>) {
  const r = need(c);
  expect(r, 'toTest', 'retest');
  r.attempts.push({ at: c.now, by: c.actor, values });
  const n = r.attempts.length;
  log(c, r, c.actor, n === 1 ? 'Did the test and completed the checklist' : `Did the test again (try ${n})`);
  log(c, r, 'System', `Saved the results straight from ${r.booking?.equipment ?? 'the equipment'}`);
  const missing = Object.entries(values).filter(([, v]) => v === null).map(([k]) => k);
  if (missing.length) {
    r.status = 'retest';
    log(c, r, 'System', `${missing.join(', ')} didn’t come through. The test must be repeated; this try is kept on record. Told the team and the scheduler`, true);
    return;
  }
  evaluate(c, r);
}

export function engineerDecide(c: Ctx, cause: string, retest: boolean) {
  const r = need(c);
  expect(r, 'engineer');
  r.cause = cause.trim();
  log(c, r, c.actor, `Recorded the cause: ${r.cause}`, true);
  if (retest) {
    r.status = 'retest';
    log(c, r, c.actor, 'Asked for the test to be repeated', true);
    return;
  }
  startApprovals(c, r, 'Not routine, so people must decide');
}

export function approve(c: Ctx, who: string, decision: 'confirmed' | 'sentBack', note: string) {
  const r = need(c);
  expect(r, 'approval');
  const a = r.approvals?.find((x) => x.who === who);
  if (!a || a.decision) throw new ActionError('This decision has already been made.');
  a.decision = decision;
  a.decidedBy = c.actor;
  a.note = note.trim() || undefined;
  a.at = c.now;
  const onBehalf = c.actor !== who ? ` (for ${who})` : '';
  if (decision === 'sentBack') {
    log(c, r, c.actor, `Sent it back to the engineer${onBehalf}: ${note.trim()}`, true);
    r.approvals = undefined;
    r.status = 'engineer';
    return;
  }
  log(c, r, c.actor, `Approved${onBehalf}${a.note ? `: ${a.note}` : ''}`);
  if (r.approvals!.every((x) => x.decision === 'confirmed')) {
    r.outcome = r.passed ? 'Passed' : 'Problem confirmed';
    log(c, r, 'System', 'Everyone has approved. Told the requester');
    issueReport(c, r);
  }
}

export function closeRequest(c: Ctx) {
  const r = need(c);
  expect(r, 'report');
  r.status = 'closed';
  log(c, r, c.actor, `Read the report (version ${r.reportVersion}): no questions`);
  log(c, r, 'System', 'Filed the record and closed the request');
}

export function askQuestion(c: Ctx, q: string) {
  const r = need(c);
  expect(r, 'report');
  r.questions.push({ q: q.trim(), askedAt: c.now });
  r.status = 'question';
  log(c, r, c.actor, `Asked: “${q.trim()}”`, true);
  log(c, r, 'System', `Sent the question to ${r.booking?.team ?? 'the test team'}`, true);
}

export function answerQuestion(c: Ctx, a: string) {
  const r = need(c);
  expect(r, 'question');
  const q = r.questions[r.questions.length - 1];
  q.a = a.trim();
  q.answeredAt = c.now;
  log(c, r, c.actor, `Answered: “${q.a}”`, true);
  issueReport(c, r);
}

// ---------- Deadlines ----------

/** Applies reminders and hand-overs when deadlines pass. Safe to run any number of times. */
export function tick(c: Ctx) {
  const r = need(c);
  if (r.status === 'approval') {
    for (const a of r.approvals ?? []) {
      if (a.decision) continue;
      if (!a.remindedAt && c.now > a.deadline) {
        a.remindedAt = c.now;
        a.escalateAt = c.now + (c.settings.approvalHours / 2) * HOUR;
        log(c, r, 'System', `${a.who} missed the deadline: sent a reminder`, true);
      } else if (a.remindedAt && !a.escalated && a.escalateAt && c.now > a.escalateAt) {
        a.escalated = true;
        log(c, r, 'System', `Still no reply from ${a.who}: passed it to the manager`, true);
      }
    }
  }
  if (r.status === 'returned' && !r.intakeEscalated && r.returnedAt && c.now - r.returnedAt > c.settings.returnHours * HOUR) {
    r.intakeEscalated = true;
    log(c, r, 'System', `Not fixed within ${c.settings.returnHours} hours: passed it to the intake owner`, true);
  }
}

export function needsTick(r: Req, now: number, s: Settings): boolean {
  if (r.status === 'approval')
    return (r.approvals ?? []).some(
      (a) => !a.decision && ((!a.remindedAt && now > a.deadline) || (!!a.remindedAt && !a.escalated && !!a.escalateAt && now > a.escalateAt)),
    );
  return r.status === 'returned' && !r.intakeEscalated && !!r.returnedAt && now - r.returnedAt > s.returnHours * HOUR;
}

/** Prototype shortcut: make the next deadline pass now, so reminders and hand-overs can be shown. */
export function skipAhead(c: Ctx) {
  const r = need(c);
  if (r.status === 'approval') {
    for (const a of r.approvals ?? []) {
      if (a.decision || a.escalated) continue;
      if (!a.remindedAt) a.deadline = c.now - 1;
      else a.escalateAt = c.now - 1;
    }
  } else if (r.status === 'returned' && r.returnedAt) {
    r.returnedAt = c.now - c.settings.returnHours * HOUR - 1;
  } else throw new ActionError('There is no deadline to skip on this request.');
  log(c, r, c.actor, 'Used the prototype shortcut to skip ahead to the deadline');
  tick(c);
}

export function saveRules(c: Ctx, next: Pick<Settings, 'testTypes' | 'autoApproveRoutine' | 'approversNeeded' | 'approvalHours' | 'returnHours'>, changes: string[]) {
  Object.assign(c.settings, next);
  for (const t of changes) c.settings.changeLog.push({ at: c.now, actor: c.actor, text: t });
}

export function saveResources(c: Ctx, field: 'teams' | 'equipment' | 'units', list: string[], change: string) {
  c.settings[field] = list;
  c.settings.changeLog.push({ at: c.now, actor: c.actor, text: change });
}
