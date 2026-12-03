const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/Core.js');
const S = require('../src/Sample.js');

const TODAY = '2026-12-03';
const imported = C.importRows(S.sampleExport(TODAY), 30);
const name = (s) => s.replace(' (sample)', '');

test('reads a QuickBooks-style export: finds the header under the title rows, skips the total row', () => {
  assert.deepEqual(imported.problems, []);
  assert.equal(imported.rows.length, 6);
  assert.deepEqual(imported.rows[0], ['1041', 'Harbor View Apartments (sample)', 'ap@harborview.example', '', '2026-08-30', '2026-09-29', 2480, 2480, '', '']);
  assert.equal(imported.rows[3][7], 575, 'open balance, not the invoice amount');
});

test('reads Jobber, Square and Wave style columns too, and skips paid or void invoices', () => {
  const jobber = C.importRows([['Invoice #', 'Client name', 'Client email', 'Issued date', 'Due date', 'Total ($)', 'Balance ($)', 'Status'],
    ['88', 'Alex Kim', 'alex@example.com', 'Nov 1, 2026', 'Nov 15, 2026', '$400.00', '$400.00', 'Past due'],
    ['89', 'Bo Diaz', '', '2026-11-02', '', '$90.00', '$0.00', 'Paid']], 30);
  assert.deepEqual(jobber.rows, [['88', 'Alex Kim', 'alex@example.com', '', '2026-11-01', '2026-11-15', 400, 400, '', '']]);
  const wave = C.importRows([['Invoice Number', 'Customer', 'Invoice Date', 'Amount Due', 'Status'], ['W-1', 'Cy', '10/20/2026', '1,200.50', 'Overdue'], ['W-2', 'Di', '10/21/2026', '50', 'Void']], 14);
  assert.deepEqual(wave.rows.map((r) => [r[0], r[5], r[7]]), [['W-1', '2026-11-03', 1200.5]], 'no due date: invoice date + terms');
  const none = C.importRows([['Hello'], ['world']], 30);
  assert.equal(none.rows.length, 0);
  assert.match(none.problems[0], /Couldn't find the column names/);
});

test('overdue list: most overdue first, sorted into steps, nothing that isn\'t due yet', () => {
  const { list } = C.overdueList(imported.rows, TODAY, [15, 30, 60], {});
  assert.deepEqual(list.map((x) => [name(x.customer), x.inv, x.daysOver, x.step]), [
    ['Harbor View Apartments', '1041', 65, 3],
    ['Dana Ortiz', '1052', 32, 2],
    ['Dana Ortiz', '1058', 20, 1],
    ['Redwood Cafe', '1060', 18, 1],
    ['Sam Lee', '1066', 8, 0],
  ]);
  assert.deepEqual(C.overdueRows(list)[0].slice(0, 6), ['Harbor View Apartments (sample)', '1041', '2026-09-29', 65, 2480, 'Final reminder + call']);
});

test('one email per customer listing all their overdue invoices, at the highest step; calls for the last step', () => {
  const plan = C.reminderPlan(imported.rows, TODAY, [15, 30, 60], {}, { name: 'Sample Heating & Air', howToPay: 'Pay at example.com/pay.' });
  assert.deepEqual(plan.emails.map((e) => [name(e.customer), e.step, e.subject]), [
    ['Harbor View Apartments', 3, 'Past due 65 days: $2,480.00'],
    ['Dana Ortiz', 2, 'Second reminder: $825.00 past due'],
    ['Redwood Cafe', 1, 'A friendly reminder from Sample Heating & Air'],
  ]);
  const dana = plan.emails[1].body;
  assert.match(dana, /^Hi Dana,/);
  assert.match(dana, /- Invoice #1052, due November 1, 2026: \$640\.00\n- Invoice #1058, due November 13, 2026: \$185\.00\n\nTotal: \$825\.00\n\nPay at example\.com\/pay\./);
  assert.deepEqual(plan.calls.map((c) => [name(c.customer), c.total]), [['Harbor View Apartments', 2480]]);
  assert.ok(!plan.emails.some((e) => /Sam/.test(e.customer)), 'Sam is before the first step and has no email');
});

test('each step goes once; the next step goes when it\'s reached; paused invoices are skipped', () => {
  const first = C.reminderPlan(imported.rows, TODAY, [15, 30, 60], {}, {});
  const sent = {};
  first.emails.forEach((e) => e.keys.forEach((k) => { sent[k] = TODAY; }));
  assert.deepEqual(C.reminderPlan(imported.rows, TODAY, [15, 30, 60], sent, {}).emails, [], 'nothing twice');
  const later = C.reminderPlan(imported.rows, '2026-12-17', [15, 30, 60], sent, {});
  assert.deepEqual(later.emails.map((e) => [name(e.customer), e.step]), [['Dana Ortiz', 2], ['Redwood Cafe', 2]], 'Dana #1058 and Redwood reach 30 days');
  const paused = imported.rows.map((r) => r.slice());
  paused[0][8] = 'yes';
  assert.ok(!C.reminderPlan(paused, TODAY, [15, 30, 60], {}, {}).emails.some((e) => /Harbor/.test(e.customer)));
  assert.equal(C.overdueRows(C.overdueList(paused, TODAY, [15, 30, 60], sent).list)[0][5], 'Paused');
  assert.equal(C.overdueRows(C.overdueList(paused, TODAY, [15, 30, 60], sent).list)[1][6], TODAY, 'last reminder date shown');
});

test('your own wording from the Templates tab is used', () => {
  const tpl = [['Friendly reminder', 'Hey {first}!', 'Yo {first}, {total} please. {business}']];
  const plan = C.reminderPlan(imported.rows, TODAY, [15, 30, 60], {}, { name: 'Sam\'s HVAC' }, tpl);
  const redwood = plan.emails.find((e) => /Redwood/.test(e.customer));
  assert.equal(redwood.subject, 'Hey Redwood!');
  assert.equal(redwood.body, 'Yo Redwood, $575.00 please. Sam\'s HVAC');
  assert.equal(plan.emails[0].subject, 'Past due 65 days: $2,480.00', 'steps without your own wording use the built-in one');
});

test('a fresh export updates balances, keeps your notes and pauses, adds new invoices and closes paid ones', () => {
  const mine = imported.rows.map((r) => r.slice());
  mine[1][8] = 'yes'; mine[1][9] = 'Promised Friday'; mine[4][2] = 'sam@example.com';
  const next = C.importRows([['Num', 'Customer', 'Due date', 'Open balance'],
    ['1052', 'Dana Ortiz (sample)', '11/01/2026', '300.00'],
    ['1066', 'Sam Lee (sample)', '11/25/2026', '320'],
    ['1080', 'New Customer', '12/20/2026', '99']], 30).rows;
  const m = C.mergeImport(mine, next, '2026-12-07');
  assert.deepEqual([m.added, m.updated, m.closed], [1, 2, 4]);
  const dana = m.rows.find((r) => r[0] === '1052');
  assert.deepEqual([dana[7], dana[8], dana[9]], [300, 'yes', 'Promised Friday']);
  assert.equal(m.rows.find((r) => r[0] === '1066')[2], 'sam@example.com', 'blank email in the export doesn\'t wipe yours');
  const harbor = m.rows.find((r) => r[0] === '1041');
  assert.equal(harbor[7], 0);
  assert.match(harbor[9], /Not in the 2026-12-07 export: paid or voided\?/);
  assert.equal(m.rows[m.rows.length - 1][0], '1080');
});

test('Monday summary: total, steps, who to call, what was drafted, missing emails', () => {
  const plan = C.reminderPlan(imported.rows, TODAY, [15, 30, 60], {}, {});
  const s = C.mondaySummary(imported.rows, TODAY, [15, 30, 60], {}, plan, { mode: 'Draft' });
  assert.equal(s.subject, 'Monday overdue list: $4,200.00');
  assert.match(s.body, /^Overdue as of December 3, 2026: \$4,200\.00 on 5 invoices\.\n\n1-14 days: \$320\.00 \(1\)\n15-29 days: \$760\.00 \(2\)\n30-59 days: \$640\.00 \(1\)\n60\+ days: \$2,480\.00 \(1\)/);
  assert.match(s.body, /Call these customers this week:\n- Harbor View Apartments \(sample\): \$2,480\.00, 65 days/);
  assert.match(s.body, /Reminder emails waiting in your Gmail Drafts:\n- Harbor View Apartments \(sample\): final reminder \+ call/);
});

test('money and numbers: commas, dollar signs, brackets for negatives', () => {
  assert.equal(C.num('$1,234.50'), 1234.5);
  assert.equal(C.num('(20.00)'), -20);
  assert.equal(C.money(1234567.8), '$1,234,567.80');
  assert.equal(C.stepFor(0, [15, 30, 60]), -1);
  assert.equal(C.stepFor(60, [15, 30, 60]), 3);
});
