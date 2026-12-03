/**
 * Overdue Invoices: the logic. Pure functions, unit-tested in Node.
 * Reads an invoice export (QuickBooks, Jobber, Square, Wave, or any sheet with similar columns), keeps one
 * Invoices list, sorts what's overdue into 15 / 30 / 60+ day steps, and plans one polite reminder per customer
 * per step, plus a Monday summary for the owner. Nothing is sent here; the sheet saves drafts.
 */

var INV_HEADERS = ['Invoice #', 'Customer', 'Email', 'Phone', 'Invoice date', 'Due date', 'Amount', 'Balance due', 'Pause reminders?', 'Notes'];
var OVERDUE_HEADERS = ['Customer', 'Invoice #', 'Due date', 'Days overdue', 'Balance due', 'Step', 'Last reminder', 'Email', 'Phone', 'Notes'];
var I = { inv: 0, customer: 1, email: 2, phone: 3, date: 4, due: 5, amount: 6, balance: 7, pause: 8, notes: 9 };

// Column names seen in common exports, lowercased with punctuation removed. First match wins.
var SYNONYMS = {
  inv: ['invoice', 'invoicenumber', 'invoiceno', 'invoiceid', 'num', 'no', 'number', 'docnumber', 'refno', 'ref'],
  customer: ['customer', 'customername', 'client', 'clientname', 'name', 'billto', 'company'],
  email: ['email', 'customeremail', 'clientemail', 'billingemail', 'emailaddress'],
  phone: ['phone', 'customerphone', 'clientphone', 'phonenumber', 'mobile'],
  date: ['invoicedate', 'issueddate', 'issuedate', 'dateissued', 'date', 'txndate', 'transactiondate', 'created'],
  due: ['duedate', 'due', 'paymentdue', 'datedue'],
  amount: ['amount', 'total', 'invoicetotal', 'invoiceamount', 'totalamount', 'requestedamount'],
  balance: ['openbalance', 'balance', 'balancedue', 'amountdue', 'outstanding', 'remaining', 'unpaid', 'dueamount', 'totaldue'],
  status: ['status', 'invoicestatus'],
};

var DEFAULT_STEPS = [15, 30, 60];
var STEP_NAMES = ['Friendly reminder', 'Second reminder', 'Final reminder + call'];

var DEFAULT_TEMPLATES = [
  ['Friendly reminder', 'A friendly reminder from {business}',
    'Hi {first},\n\nJust a friendly reminder that the following is now past due:\n\n{list}\n\nTotal: {total}\n\n{howToPay}\n\nIf you\'ve already sent it, thank you, and please ignore this. If anything on the invoice looks wrong, just reply and let us know.\n\nThanks!\n{business}'],
  ['Second reminder', 'Second reminder: {total} past due',
    'Hi {first},\n\nWe haven\'t received payment yet for:\n\n{list}\n\nTotal: {total}\n\n{howToPay}\n\nCould you let us know when we can expect it? If there\'s a problem with the work or the invoice, reply and we\'ll sort it out.\n\nThank you,\n{business}'],
  ['Final reminder + call', 'Past due {days} days: {total}',
    'Hi {first},\n\nThe following is now {days} days past due:\n\n{list}\n\nTotal: {total}\n\n{howToPay}\n\nPlease pay or reply by the end of this week so we can sort it out together. We\'ll give you a call as well.\n\nThank you,\n{business}'],
];

function pad(n) { return ('0' + n).slice(-2); }
function num(v) {
  if (typeof v === 'number') return v;
  var s = String(v === undefined || v === null ? '' : v).trim();
  var neg = /^\(.*\)$/.test(s) || /^-/.test(s);
  var n = parseFloat(s.replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : neg ? -n : n;
}
function r2(x) { return Math.round(x * 100) / 100; }
function money(x) {
  var s = Math.abs(r2(x)).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (x < 0 ? '-$' : '$') + s;
}
function norm(h) { return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function str(v) { return String(v === undefined || v === null ? '' : v).trim(); }
function yes(v) { return /^(y|yes|true|1|x)$/i.test(str(v)); }

function normalizeDate(value) {
  if (Object.prototype.toString.call(value) === '[object Date]') return value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate());
  var s = str(value);
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(m[1]) + '-' + pad(m[2]);
  var months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/);
  if (m && months[m[1].toLowerCase()]) return m[3] + '-' + pad(months[m[1].toLowerCase()]) + '-' + pad(m[2]);
  return '';
}
function addDays(date, n) {
  var p = date.split('-').map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}
function daysBetween(a, b) {
  var p = a.split('-').map(Number), q = b.split('-').map(Number);
  return Math.round((Date.UTC(q[0], q[1] - 1, q[2]) - Date.UTC(p[0], p[1] - 1, p[2])) / 86400000);
}
function niceDate(d) {
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var p = d.split('-').map(Number);
  return months[p[1] - 1] + ' ' + p[2] + ', ' + p[0];
}

/** Finds the header row (exports often have a title and blank rows above it) and which column holds what. */
function findColumns(values) {
  for (var r = 0; r < Math.min(values.length, 15); r++) {
    var heads = values[r].map(norm), cols = {};
    Object.keys(SYNONYMS).forEach(function (field) {
      for (var i = 0; i < SYNONYMS[field].length; i++) {
        var c = heads.indexOf(SYNONYMS[field][i]);
        if (c >= 0 && Object.keys(cols).map(function (k) { return cols[k]; }).indexOf(c) < 0) { cols[field] = c; return; }
      }
    });
    if (cols.customer !== undefined && (cols.due !== undefined || cols.date !== undefined) && (cols.balance !== undefined || cols.amount !== undefined)) return { row: r, cols: cols };
  }
  return null;
}

/**
 * Turns an export (2-D array, header row anywhere in the first 15 rows) into Invoices rows.
 * Skips totals, blank lines, and invoices marked paid, void or draft. termsDays fills a missing due date.
 */
function importRows(values, termsDays) {
  var found = findColumns(values || []);
  if (!found) return { rows: [], problems: ['Couldn\'t find the column names. The export needs at least a customer, a due date (or invoice date) and an amount or balance column. See "Exports it understands" in the guide.'], skipped: 0 };
  var c = found.cols, rows = [], problems = [], skipped = 0;
  if (c.balance === undefined) problems.push('No balance column, so the full amount is treated as unpaid. Export open or unpaid invoices only.');
  var get = function (row, f) { return c[f] === undefined ? '' : row[c[f]]; };
  values.slice(found.row + 1).forEach(function (row, i) {
    var customer = str(get(row, 'customer')), inv = str(get(row, 'inv'));
    if (!customer || /^total/i.test(customer) || /^total/i.test(str(row[0]))) { skipped++; return; }
    if (/^(paid|void|voided|draft|cancel)/i.test(str(get(row, 'status')))) { skipped++; return; }
    var date = normalizeDate(get(row, 'date')), due = normalizeDate(get(row, 'due'));
    if (!due && date) due = addDays(date, Number(termsDays) || 30);
    if (!due) { problems.push('Export row ' + (found.row + i + 2) + ' (' + customer + (inv ? ', #' + inv : '') + '): no due date or invoice date the sheet can read.'); return; }
    var amount = r2(num(get(row, 'amount'))), balance = c.balance === undefined ? amount : r2(num(get(row, 'balance')));
    if (!amount) amount = balance;
    if (balance <= 0) { skipped++; return; }
    rows.push([inv, customer, str(get(row, 'email')), str(get(row, 'phone')), date, due, amount, balance, '', '']);
  });
  return { rows: rows, problems: problems, skipped: skipped };
}

function invKey(row) {
  return str(row[I.inv]) ? 'n:' + str(row[I.inv]).toLowerCase() : 'c:' + str(row[I.customer]).toLowerCase() + '|' + normalizeDate(row[I.date]) + '|' + r2(num(row[I.amount]));
}

/**
 * Merges a fresh export into the Invoices list by invoice number. Updates balances and dates, keeps your
 * Pause and Notes, fills in email and phone only when the export has them, and marks invoices that are no
 * longer in the export (an open-invoices export leaves out paid ones) as 0 balance with a note.
 */
function mergeImport(existing, imported, today) {
  var byKey = {}, out = [], added = 0, updated = 0, closed = 0;
  imported.forEach(function (r) { byKey[invKey(r)] = r; });
  existing.forEach(function (old) {
    if (!str(old[I.customer]) && !str(old[I.inv])) return;
    var row = old.slice(), k = invKey(old), fresh = byKey[k];
    if (fresh) {
      [I.customer, I.email, I.phone, I.date, I.due, I.amount, I.balance].forEach(function (f) { if (str(fresh[f]) !== '') row[f] = fresh[f]; });
      if (normalizeDate(row[I.date])) row[I.date] = normalizeDate(row[I.date]);
      if (normalizeDate(row[I.due])) row[I.due] = normalizeDate(row[I.due]);
      delete byKey[k];
      updated++;
    } else if (num(old[I.balance]) > 0) {
      row[I.balance] = 0;
      row[I.notes] = (str(old[I.notes]) ? str(old[I.notes]) + ' ' : '') + 'Not in the ' + today + ' export: paid or voided?';
      closed++;
    }
    out.push(row);
  });
  imported.forEach(function (r) { if (byKey[invKey(r)]) { out.push(r.slice()); added++; delete byKey[invKey(r)]; } });
  return { rows: out, added: added, updated: updated, closed: closed };
}

/** Which step an invoice is at: -1 = not overdue yet, 0 = overdue but before the first reminder, 1..3 = steps. */
function stepFor(daysOver, steps) {
  if (daysOver <= 0) return -1;
  var s = 0;
  for (var i = 0; i < steps.length; i++) if (daysOver >= steps[i]) s = i + 1;
  return s;
}
function stepLabel(step, daysOver) {
  return step === 0 ? 'Overdue (' + daysOver + ' days)' : STEP_NAMES[step - 1];
}

/** Everything past due with a balance, most overdue first, plus rows the sheet couldn't read. */
function overdueList(rows, today, steps, sent) {
  steps = steps || DEFAULT_STEPS;
  var list = [], problems = [];
  rows.forEach(function (r, i) {
    if (!str(r[I.customer]) && !str(r[I.inv])) return;
    var balance = r2(num(r[I.balance]));
    if (balance <= 0) return;
    var due = normalizeDate(r[I.due]);
    if (!due) { problems.push('Invoices row ' + (i + 2) + ' (' + (str(r[I.customer]) || '?') + (str(r[I.inv]) ? ', #' + str(r[I.inv]) : '') + '): no due date the sheet can read. Type it like 2026-12-31.'); return; }
    var daysOver = daysBetween(due, today), step = stepFor(daysOver, steps);
    if (step < 0) return;
    list.push({ row: i + 2, inv: str(r[I.inv]), customer: str(r[I.customer]), email: str(r[I.email]), phone: str(r[I.phone]), due: due,
      daysOver: daysOver, balance: balance, step: step, paused: yes(r[I.pause]), notes: str(r[I.notes]), last: lastReminder(sent || {}, r) });
  });
  list.sort(function (a, b) { return b.daysOver - a.daysOver || a.customer.localeCompare(b.customer); });
  return { list: list, problems: problems };
}

function lastReminder(sent, row) {
  var k = invKey(row) + '|', best = '';
  Object.keys(sent).forEach(function (s) { if (s.indexOf(k) === 0 && sent[s] > best) best = sent[s]; });
  return best;
}

function overdueRows(list) {
  return list.map(function (x) {
    return [x.customer, x.inv, x.due, x.daysOver, x.balance, x.paused ? 'Paused' : stepLabel(x.step, x.daysOver), x.last, x.email, x.phone, x.notes];
  });
}

function fill(t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; }); }

/**
 * Today's customer reminders: one email per customer, listing all their overdue invoices, when any invoice
 * reaches a step it hasn't had a reminder for. The email uses the highest step reached. Each invoice gets each
 * step once; paused invoices, invoices without an email and anything before the first step are left out.
 * Customers at the last step also go on the call list.
 */
function reminderPlan(rows, today, steps, sent, owner, templates) {
  steps = steps || DEFAULT_STEPS; sent = sent || {}; owner = owner || {};
  var tpl = {};
  (templates && templates.length ? templates : DEFAULT_TEMPLATES).forEach(function (t) { tpl[t[0]] = { subject: t[1], body: t[2] }; });
  var list = overdueList(rows, today, steps, sent).list.filter(function (x) { return !x.paused; });
  var groups = {}, order = [];
  list.forEach(function (x) {
    var g = (x.email || x.customer).toLowerCase();
    if (!groups[g]) { groups[g] = []; order.push(g); }
    groups[g].push(x);
  });
  var emails = [], calls = [];
  order.forEach(function (g) {
    var items = groups[g], customer = items[0].customer, email = items[0].email;
    var keyOf = function (x) { return invKey(rows[x.row - 2]) + '|' + x.due + '|' + x.step; };
    var fresh = items.filter(function (x) { return x.step > 0 && !sent[keyOf(x)]; });
    var top = Math.max.apply(null, items.map(function (x) { return x.step; }));
    if (top === steps.length) calls.push({ customer: customer, phone: items[0].phone, total: r2(items.reduce(function (s, x) { return s + x.balance; }, 0)), days: items[0].daysOver });
    if (!fresh.length || !email) return;
    var step = Math.max.apply(null, fresh.map(function (x) { return x.step; }));
    var t = tpl[STEP_NAMES[step - 1]] || tpl[DEFAULT_TEMPLATES[step - 1][0]] || { subject: DEFAULT_TEMPLATES[step - 1][1], body: DEFAULT_TEMPLATES[step - 1][2] };
    var total = r2(items.reduce(function (s, x) { return s + x.balance; }, 0));
    var v = {
      first: customer.split(/\s+/)[0], customer: customer, business: owner.name || '', total: money(total), days: items[0].daysOver,
      list: items.map(function (x) { return '- ' + (x.inv ? 'Invoice #' + x.inv : 'Invoice') + ', due ' + niceDate(x.due) + ': ' + money(x.balance); }).join('\n'),
      howToPay: owner.howToPay || 'You can pay by replying to arrange it, or by the method on the invoice.',
    };
    emails.push({ to: email, customer: customer, step: step, subject: fill(t.subject, v), body: fill(t.body, v), keys: items.filter(function (x) { return x.step > 0; }).map(keyOf) });
  });
  return { emails: emails, calls: calls };
}

/** The Monday note to the owner: total owed, by step, who to call, and what was drafted. */
function mondaySummary(rows, today, steps, sent, plan, owner) {
  var o = overdueList(rows, today, steps, sent);
  var total = r2(o.list.reduce(function (s, x) { return s + x.balance; }, 0));
  var by = [0, 0, 0, 0], ct = [0, 0, 0, 0];
  o.list.forEach(function (x) { by[x.step] = r2(by[x.step] + x.balance); ct[x.step]++; });
  var st = steps || DEFAULT_STEPS, lines = [];
  lines.push('Overdue as of ' + niceDate(today) + ': ' + money(total) + ' on ' + o.list.length + ' invoice' + (o.list.length === 1 ? '' : 's') + '.');
  lines.push('');
  lines.push('1-' + (st[0] - 1) + ' days: ' + money(by[0]) + ' (' + ct[0] + ')');
  lines.push(st[0] + '-' + (st[1] - 1) + ' days: ' + money(by[1]) + ' (' + ct[1] + ')');
  lines.push(st[1] + '-' + (st[2] - 1) + ' days: ' + money(by[2]) + ' (' + ct[2] + ')');
  lines.push(st[2] + '+ days: ' + money(by[3]) + ' (' + ct[3] + ')');
  if (plan.calls.length) {
    lines.push('', 'Call these customers this week:');
    plan.calls.forEach(function (c) { lines.push('- ' + c.customer + (c.phone ? ', ' + c.phone : '') + ': ' + money(c.total) + ', ' + c.days + ' days'); });
  }
  if (plan.emails.length) {
    lines.push('', 'Reminder emails ' + (owner && owner.mode === 'Send' ? 'sent' : 'waiting in your Gmail Drafts') + ':');
    plan.emails.forEach(function (e) { lines.push('- ' + e.customer + ': ' + STEP_NAMES[e.step - 1].toLowerCase()); });
  }
  var noEmail = o.list.filter(function (x) { return x.step > 0 && !x.email && !x.paused; });
  if (noEmail.length) lines.push('', 'No email on file (add one or call): ' + noEmail.map(function (x) { return x.customer; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join(', '));
  if (o.problems.length) lines.push('', 'Fix on the Invoices tab:', o.problems.join('\n'));
  return { subject: 'Monday overdue list: ' + money(total), body: lines.join('\n') + '\n' };
}

if (typeof module !== 'undefined') {
  module.exports = { INV_HEADERS: INV_HEADERS, OVERDUE_HEADERS: OVERDUE_HEADERS, DEFAULT_TEMPLATES: DEFAULT_TEMPLATES, STEP_NAMES: STEP_NAMES,
    num: num, money: money, normalizeDate: normalizeDate, findColumns: findColumns, importRows: importRows, mergeImport: mergeImport,
    stepFor: stepFor, overdueList: overdueList, overdueRows: overdueRows, reminderPlan: reminderPlan, mondaySummary: mondaySummary, invKey: invKey };
}
