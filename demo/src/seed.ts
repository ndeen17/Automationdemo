// Example requests for the dashboards. Each is created by running the real workflow rules with past times,
// so its activity record is complete and consistent. All names and values are examples.
import { DAY, HOUR, ymd } from './model';
import * as W from './workflow';
import type { Ctx } from './workflow';

type Seed = (c: Ctx) => void;
const PASS = { 'Reading A': 92, 'Reading B': 3 };
const FAIL = { 'Reading A': 91, 'Reading B': 9 };

/** Moves the clock on and acts as someone. */
function at(c: Ctx, hours: number, actor: string) {
  c.now += hours * HOUR;
  c.actor = actor;
}

/** Adds a free slot shortly after "now" so the request is booked at a realistic time. */
function slot(c: Ctx, team: string, hoursAhead: number) {
  c.settings.slots.push({
    id: `X${Math.random().toString(36).slice(2, 8)}`,
    team,
    equipment: team === 'Team B' ? 'Equipment 07' : 'Equipment 12',
    start: c.now + hoursAhead * HOUR,
  });
}

function start(c: Ctx, daysAgo: number, unit: string, team: string, reason: string, testType = 'Test type 1') {
  c.now = Date.now() - daysAgo * DAY;
  slot(c, team, 20);
  c.actor = `Requester · ${unit}`;
  W.submitRequest(c, { unit, testType, urgency: 'Normal', reason, neededBy: ymd(c.now + 7 * DAY) });
}

/** Reference of the example that the "possible repeat" example points at. */
let urgentRef = '';

export const SEEDS: Seed[] = [
  // Closed: passed and approved automatically
  (c) => {
    start(c, 9, 'Unit A', 'Team B', 'Regular scheduled check');
    at(c, 2, 'Team B');
    W.teamAccept(c);
    at(c, 20, 'Team B');
    W.submitResults(c, PASS);
    at(c, 5, 'Requester · Unit A');
    W.closeRequest(c);
  },
  // Closed: problem confirmed by two approvers
  (c) => {
    start(c, 8, 'Unit B', 'Team C', 'Follow-up after a previous finding');
    at(c, 1, 'Team C');
    W.teamAccept(c);
    at(c, 21, 'Team C');
    W.submitResults(c, FAIL);
    at(c, 3, 'Engineer');
    W.engineerDecide(c, 'Set-up and equipment checked; the reading is genuine', false);
    at(c, 6, 'Approver 1');
    W.approve(c, 'Approver 1', 'confirmed', '');
    at(c, 9, 'Approver 2');
    W.approve(c, 'Approver 2', 'confirmed', 'Agree with the engineer');
    at(c, 20, 'Requester · Unit B');
    W.closeRequest(c);
  },
  // Report ready, waiting for the requester
  (c) => {
    start(c, 4, 'Unit A', 'Team C', 'Annual check');
    at(c, 1, 'Team C');
    W.teamAccept(c);
    at(c, 22, 'Team C');
    W.submitResults(c, PASS);
  },
  // Question about the report, waiting for the test team
  (c) => {
    start(c, 5, 'Unit B', 'Team B', 'Check requested by unit head', 'Test type 1');
    at(c, 1, 'Team B');
    W.teamAccept(c);
    at(c, 21, 'Team B');
    W.submitResults(c, { 'Reading A': 88, 'Reading B': 2 });
    at(c, 30, 'Requester · Unit B');
    W.askQuestion(c, 'Which equipment was used for this test?');
  },
  // Waiting for approval: one approver has decided
  (c) => {
    start(c, 3, 'Unit C', 'Team B', 'Spot check');
    at(c, 1, 'Team B');
    W.teamAccept(c);
    at(c, 21, 'Team B');
    W.submitResults(c, FAIL);
    at(c, 4, 'Engineer');
    W.engineerDecide(c, 'Reading confirmed on a second look; no fault found in the set-up', false);
    at(c, 5, 'Approver 1');
    W.approve(c, 'Approver 1', 'confirmed', '');
  },
  // Late approval, passed to the manager
  (c) => {
    start(c, 7, 'Unit B', 'Team C', 'Regular scheduled check');
    at(c, 1, 'Team C');
    W.teamAccept(c);
    at(c, 20, 'Team C');
    W.submitResults(c, FAIL);
    at(c, 2, 'Engineer');
    W.engineerDecide(c, 'Reading above the limit; set-up checked', false);
    at(c, 3, 'Approver 1');
    W.approve(c, 'Approver 1', 'confirmed', '');
    at(c, 47, 'System');
    W.tick(c);
    at(c, 25, 'System');
    W.tick(c);
  },
  // With the engineer
  (c) => {
    start(c, 2, 'Unit A', 'Team C', 'Check after equipment service');
    at(c, 1, 'Team C');
    W.teamAccept(c);
    at(c, 21, 'Team C');
    W.submitResults(c, { 'Reading A': 74, 'Reading B': 4 });
  },
  // Booked and accepted, waiting for the test
  (c) => {
    c.now = Date.now() - 20 * HOUR;
    slot(c, 'Team C', 40);
    c.actor = 'Requester · Unit C';
    W.submitRequest(c, { unit: 'Unit C', testType: 'Test type 2', urgency: 'Urgent', reason: 'Urgent check before deployment', neededBy: ymd(c.now + 5 * DAY) });
    urgentRef = c.req!.id;
    at(c, 2, 'Team C');
    W.teamAccept(c);
  },
  // Booked, waiting for the team to accept
  (c) => {
    c.now = Date.now() - 3 * HOUR;
    slot(c, 'Team C', 30);
    c.actor = 'Requester · Unit B';
    W.submitRequest(c, { unit: 'Unit B', testType: 'Test type 2', urgency: 'Normal', reason: 'Quarterly check', neededBy: ymd(c.now + 6 * DAY) });
  },
  // No time free: waiting for the scheduler
  (c) => {
    c.now = Date.now() - 2 * HOUR;
    c.actor = 'Requester · Unit A';
    W.submitRequest(c, { unit: 'Unit A', testType: 'Test type 2', urgency: 'Urgent', reason: 'Needed before tomorrow’s review', neededBy: ymd(c.now + DAY) });
  },
  // Sent back as a possible repeat and not fixed in time: with the intake owner
  (c) => {
    c.now = Date.now() - 30 * HOUR;
    c.actor = 'Requester · Unit C';
    W.submitRequest(c, { unit: 'Unit C', testType: 'Test type 2', urgency: 'Normal', reason: 'Check for the new site', neededBy: ymd(c.now + 7 * DAY), duplicateOf: urgentRef });
    at(c, 26, 'System');
    W.tick(c);
  },
];
