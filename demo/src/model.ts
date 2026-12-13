// Data model, roles and plain-English labels. All names and values are examples.

export type RoleId =
  | 'requester'
  | 'intake'
  | 'scheduler'
  | 'team'
  | 'engineer'
  | 'approver'
  | 'manager'
  | 'ops'
  | 'owner'
  | 'compliance'
  | 'admin';

export interface Me {
  role: RoleId;
  unit?: string; // requester
  team?: string; // test team
  approver?: number; // approver number, 1-based
}

export const ROLES: { id: RoleId; name: string; does: string }[] = [
  { id: 'requester', name: 'Requester', does: 'Asks for a test and reads the report' },
  { id: 'intake', name: 'Intake owner', does: 'Decides on requests that were sent back and not fixed in time' },
  { id: 'scheduler', name: 'Scheduler', does: 'Finds a time when the system can’t' },
  { id: 'team', name: 'Test team', does: 'Accepts bookings, does the tests, answers questions' },
  { id: 'engineer', name: 'Engineer', does: 'Looks into results that don’t pass' },
  { id: 'approver', name: 'Approver', does: 'Approves results that aren’t routine' },
  { id: 'manager', name: 'Manager', does: 'Decides approvals that are late' },
  { id: 'ops', name: 'Operations manager', does: 'Sees where every request is' },
  { id: 'owner', name: 'Process owner', does: 'Sets the rules the system follows' },
  { id: 'compliance', name: 'Compliance', does: 'Checks the full record of every request' },
  { id: 'admin', name: 'Administrator', does: 'Manages teams, equipment and time slots' },
];

export function meLabel(me: Me): string {
  const base = ROLES.find((r) => r.id === me.role)?.name ?? me.role;
  if (me.role === 'requester' && me.unit) return `Requester · ${me.unit}`;
  if (me.role === 'team' && me.team) return me.team;
  if (me.role === 'approver' && me.approver) return `Approver ${me.approver}`;
  return base;
}

export type Status =
  | 'returned' // sent back to the requester
  | 'noSlot' // waiting on the scheduler
  | 'booked' // waiting on the test team to accept
  | 'toTest' // accepted, waiting for the test
  | 'retest' // results incomplete, test to be repeated
  | 'engineer' // a result did not pass
  | 'approval' // waiting on approvers
  | 'report' // report with the requester
  | 'question' // requester asked a question
  | 'closed'
  | 'withdrawn';

export const STAGES = ['Request', 'Scheduling', 'Testing', 'Checking', 'Approval', 'Report'];

export function stageOf(s: Status): number {
  switch (s) {
    case 'returned':
      return 0;
    case 'noSlot':
    case 'booked':
      return 1;
    case 'toTest':
    case 'retest':
      return 2;
    case 'engineer':
      return 3;
    case 'approval':
      return 4;
    default:
      return 5;
  }
}

export interface Event {
  at: number;
  actor: string;
  text: string;
  flag?: boolean; // something needed attention
}

export interface Approval {
  who: string; // "Approver 1"
  deadline: number;
  decision?: 'confirmed' | 'sentBack';
  decidedBy?: string;
  note?: string;
  at?: number;
  remindedAt?: number;
  escalateAt?: number;
  escalated?: boolean;
}

export interface Check {
  measure: string;
  value: number | null;
  rule: string;
  pass: boolean;
}

export interface Req {
  id: string;
  createdAt: number;
  updatedAt: number;
  unit: string;
  testType: string;
  urgency: string;
  reason: string;
  neededBy: string; // yyyy-mm-dd
  status: Status;
  returnReason?: string;
  returnedAt?: number;
  duplicateOf?: string;
  intakeEscalated?: boolean;
  booking?: { slotId: string; team: string; equipment: string; start: number };
  declinedTeams: string[];
  revisedDate?: boolean;
  attempts: { at: number; by: string; values: Record<string, number | null> }[];
  checks?: Check[];
  passed?: boolean;
  cause?: string;
  approvals?: Approval[];
  autoApproved?: boolean;
  outcome?: string;
  reportVersion?: number;
  questions: { q: string; a?: string; askedAt: number; answeredAt?: number }[];
  history: Event[];
}

export interface Measure {
  name: string;
  min?: number;
  max?: number;
}

export interface TestType {
  name: string;
  measures: Measure[];
  teams: string[];
}

export interface Slot {
  id: string;
  team: string;
  equipment: string;
  start: number;
  requestId?: string;
}

export interface Settings {
  nextNumber: number;
  units: string[];
  teams: string[];
  equipment: string[];
  testTypes: TestType[];
  autoApproveRoutine: boolean;
  approversNeeded: number;
  approvalHours: number;
  returnHours: number;
  slots: Slot[];
  changeLog: Event[];
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** Default rules and resources. Time slots start two days from now so "no time free" can be shown. */
export function defaultSettings(now: number): Settings {
  const slots: Slot[] = [];
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  let n = 1;
  for (let d = 2; d <= 21; d++) {
    const day = new Date(base.getTime() + d * DAY);
    const dow = day.getDay();
    if (dow === 0 || dow === 6) continue; // weekdays only
    slots.push({ id: `S${n++}`, team: 'Team B', equipment: 'Equipment 07', start: day.getTime() + 10 * HOUR });
    if (d % 2 === 0) slots.push({ id: `S${n++}`, team: 'Team C', equipment: 'Equipment 12', start: day.getTime() + 14 * HOUR });
  }
  return {
    nextNumber: 1,
    units: ['Unit A', 'Unit B', 'Unit C'],
    teams: ['Team B', 'Team C'],
    equipment: ['Equipment 07', 'Equipment 12'],
    testTypes: [
      {
        name: 'Test type 1',
        measures: [
          { name: 'Reading A', min: 80 },
          { name: 'Reading B', max: 5 },
        ],
        teams: ['Team B', 'Team C'],
      },
      {
        name: 'Test type 2',
        measures: [
          { name: 'Reading A', min: 60 },
          { name: 'Reading C', max: 10 },
        ],
        teams: ['Team C'],
      },
    ],
    autoApproveRoutine: true,
    approversNeeded: 2,
    approvalHours: 48,
    returnHours: 24,
    slots,
    changeLog: [],
  };
}

export const OPEN: Status[] = ['returned', 'noSlot', 'booked', 'toTest', 'retest', 'engineer', 'approval', 'report', 'question'];
export const isOpen = (r: Req) => OPEN.includes(r.status);

export function ruleText(m: Measure): string {
  if (m.min !== undefined && m.max !== undefined) return `${m.min} to ${m.max}`;
  if (m.min !== undefined) return `${m.min} or more`;
  if (m.max !== undefined) return `${m.max} or less`;
  return 'Any value';
}

/** Who the request is waiting on, in plain words. */
export function waitingOn(r: Req): string {
  switch (r.status) {
    case 'returned':
      return r.intakeEscalated ? 'Intake owner' : 'Requester';
    case 'noSlot':
      return 'Scheduler';
    case 'booked':
    case 'toTest':
    case 'retest':
    case 'question':
      return r.booking?.team ?? 'Test team';
    case 'engineer':
      return 'Engineer';
    case 'approval': {
      const pending = (r.approvals ?? []).filter((a) => !a.decision);
      return pending.map((a) => (a.escalated ? `Manager (for ${a.who})` : a.who)).join(', ');
    }
    case 'report':
      return 'Requester';
    default:
      return '—';
  }
}

export function statusText(r: Req): string {
  switch (r.status) {
    case 'returned':
      return r.intakeEscalated ? 'Sent back, not fixed in time' : 'Sent back to the requester';
    case 'noSlot':
      return 'No time free yet';
    case 'booked':
      return 'Booked, waiting for the team to accept';
    case 'toTest':
      return 'Booked, waiting for the test';
    case 'retest':
      return 'Test to be repeated';
    case 'engineer':
      return 'Didn’t pass, with the engineer';
    case 'approval':
      return isLate(r) ? 'Waiting for approval (late)' : 'Waiting for approval';
    case 'report':
      return 'Report sent';
    case 'question':
      return 'Question about the report';
    case 'closed':
      return `Closed · ${r.outcome ?? ''}`;
    case 'withdrawn':
      return 'Withdrawn';
  }
}

export function isLate(r: Req): boolean {
  if (r.status === 'approval') return (r.approvals ?? []).some((a) => !a.decision && (a.remindedAt || a.escalated));
  if (r.status === 'returned') return !!r.intakeEscalated;
  return r.status === 'noSlot';
}

/** Is this request waiting on the signed-in person? */
export function isMyTask(r: Req, me: Me): boolean {
  switch (me.role) {
    case 'requester':
      return r.unit === me.unit && ((r.status === 'returned' && !r.intakeEscalated) || r.status === 'report');
    case 'intake':
      return r.status === 'returned' && !!r.intakeEscalated;
    case 'scheduler':
      return r.status === 'noSlot';
    case 'team':
      return ['booked', 'toTest', 'retest', 'question'].includes(r.status) && r.booking?.team === me.team;
    case 'engineer':
      return r.status === 'engineer';
    case 'approver':
      return (
        r.status === 'approval' &&
        (r.approvals ?? []).some((a) => a.who === `Approver ${me.approver}` && !a.decision && !a.escalated)
      );
    case 'manager':
      return r.status === 'approval' && (r.approvals ?? []).some((a) => !a.decision && a.escalated);
    default:
      return false;
  }
}

/** Which requests a role normally sees in its lists. */
export function isMine(r: Req, me: Me): boolean {
  switch (me.role) {
    case 'requester':
      return r.unit === me.unit;
    case 'team':
      return r.booking?.team === me.team;
    case 'engineer':
      return r.attempts.length > 0 && r.passed === false;
    case 'approver':
      return (r.approvals ?? []).some((a) => a.who === `Approver ${me.approver}`) || r.history.some((e) => e.actor === `Approver ${me.approver}`);
    case 'manager':
      return (r.approvals ?? []).some((a) => a.escalated) || r.history.some((e) => e.actor === 'Manager');
    case 'intake':
      return !!r.intakeEscalated || r.status === 'returned';
    default:
      return true;
  }
}

const dtf = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const df = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmt = (t: number) => dtf.format(t);
export const fmtDay = (t: number) => df.format(t);
export const endOfDay = (ymd: string) => new Date(`${ymd}T23:59:59`).getTime();
export function ymd(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function ago(t: number, now: number): string {
  const m = Math.round((now - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}
export { HOUR, DAY };

/** What the signed-in person should do next with this request, in a few words. */
export function nextStep(r: Req, me: Me): string {
  switch (me.role) {
    case 'requester':
      return r.status === 'returned' ? 'Fix it or withdraw it' : r.status === 'report' ? 'Read the report' : statusText(r);
    case 'intake':
      return 'Accept it or close it';
    case 'scheduler':
      return 'Pick a time';
    case 'team':
      return r.status === 'booked'
        ? 'Accept or turn down'
        : r.status === 'toTest'
          ? 'Do the test'
          : r.status === 'retest'
            ? 'Repeat the test'
            : r.status === 'question'
              ? 'Answer the question'
              : statusText(r);
    case 'engineer':
      return 'Record the cause';
    case 'approver':
      return 'Approve or send back';
    case 'manager':
      return 'Decide for the late approver';
    default:
      return statusText(r);
  }
}

/** Pretend staff IDs for the prototype sign-in page. Not real accounts. */
export function staffId(me: Me): string {
  const code: Record<RoleId, string> = {
    requester: 'REQ',
    intake: 'INT',
    scheduler: 'SCH',
    team: 'TST',
    engineer: 'ENG',
    approver: 'APR',
    manager: 'MGR',
    ops: 'OPS',
    owner: 'POW',
    compliance: 'CMP',
    admin: 'ADM',
  };
  const suffix =
    me.role === 'requester' && me.unit
      ? me.unit.replace(/[^A-Za-z0-9]/g, '').slice(-1).toUpperCase() + '-0142'
      : me.role === 'team' && me.team
        ? me.team.replace(/[^A-Za-z0-9]/g, '').slice(-1).toUpperCase() + '-0317'
        : me.role === 'approver'
          ? `${me.approver ?? 1}-0208`
          : '0101';
  return `DEMO-${code[me.role]}-${suffix}`;
}

export function greeting(now: number): string {
  const h = new Date(now).getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
