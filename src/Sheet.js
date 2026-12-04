/**
 * Overdue Invoices: the spreadsheet (Apps Script only).
 * Tabs: Settings, Import (paste or import your invoice export here), Invoices (the merged list), Overdue
 * (most overdue first, colored by step), Templates (the reminder wording, in your voice).
 * Every Monday at 8: refresh, one reminder per customer at 15 / 30 / 60 days (Gmail drafts by default),
 * and a summary to you with who to call.
 */

var SETTINGS_ROWS = [
  ['Your name or business', 'Sample Heating & Air', 'Signs the reminder emails.'],
  ['Your email', '', 'Gets the Monday summary. Blank = your Google account\'s email.'],
  ['How to pay', 'Pay online with the link on your invoice, or mail a check to 123 Main St, Eureka CA 95501.', 'Goes into every reminder. Put your payment link or address here.'],
  ['First reminder (days overdue)', 15, ''],
  ['Second reminder (days overdue)', 30, ''],
  ['Final reminder and call (days overdue)', 60, ''],
  ['If no due date: days after invoice date', 30, 'Your usual payment terms (Net 30 = 30).'],
  ['Reminder emails', 'Draft', 'Draft = saved in your Gmail Drafts on Monday for you to check and send. Send = sent automatically. Off = none.'],
  ['Monday summary to me', 'Yes', 'Yes = a short email to you every Monday: total overdue, who to call, what was drafted.'],
];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Overdue invoices')
    .addItem('Set up (first time)', 'setUp')
    .addItem('Bring in the Import tab', 'importExport')
    .addItem('Refresh the overdue list', 'refresh')
    .addItem('Make reminders now', 'makeRemindersNow')
    .addSeparator()
    .addItem('Load sample invoices (demo)', 'loadSampleData')
    .addItem('Turn off the Monday run', 'turnOff')
    .addToUi();
}

function onEdit(e) {
  if (e && e.range && e.range.getSheet().getName() === 'Invoices') { try { refresh_(); } catch (err) { /* the menu shows problems */ } }
}

function setUp() {
  var s = header_('Settings', ['Setting', 'Value', 'What it means'], [280, 360, 520]);
  if (s.getLastRow() < 2) {
    s.getRange(2, 1, SETTINGS_ROWS.length, 3).setValues(SETTINGS_ROWS).setWrap(true);
    s.getRange('B9').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Draft', 'Send', 'Off']).build());
    s.getRange('B10').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No']).build());
  }
  var imp = sheet_('Import');
  if (imp.getLastRow() < 1) imp.getRange('A1').setValue('Paste or import your invoice export here (File → Import → Upload → "Replace current sheet"), then Overdue invoices → Bring in the Import tab.');
  var inv = header_('Invoices', INV_HEADERS, [90, 220, 220, 130, 100, 100, 100, 110, 130, 280]);
  inv.getRange('I2:I').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['yes', '']).setAllowInvalid(true).build());
  inv.getRange('E2:F').setNumberFormat('yyyy-mm-dd');
  inv.getRange('G2:H').setNumberFormat('$#,##0.00');
  sheet_('Overdue');
  var t = header_('Templates', ['Step', 'Subject', 'Email'], [180, 300, 700]);
  if (t.getLastRow() < 2) t.getRange(2, 1, DEFAULT_TEMPLATES.length, 3).setValues(DEFAULT_TEMPLATES).setWrap(true).setVerticalAlignment('top');
  if (t.getLastRow() < 6) t.getRange(6, 1).setValue('Change the wording to sound like you. Keep the {words in braces}: {first} = first name, {list} = their overdue invoices, {total}, {days}, {howToPay}, {business}.').setFontColor('#666');
  var first = SpreadsheetApp.getActive().getSheetByName('Sheet1');
  if (first && first.getLastRow() < 1) SpreadsheetApp.getActive().deleteSheet(first);
  ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === 'mondayRun') ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger('mondayRun').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).create();
  SpreadsheetApp.getActive().setActiveSheet(imp);
  SpreadsheetApp.getUi().alert('Set up. Put your open-invoices export on the Import tab (or type invoices on the Invoices tab), then Overdue invoices → Bring in the Import tab. Every Monday at 8 the reminders are drafted in your Gmail.');
}

function header_(name, headers, widths) {
  var s = sheet_(name);
  if (s.getLastRow() >= 1) return s;
  s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  s.setFrozenRows(1);
  widths.forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  return s;
}

function rows_(name, width) {
  var s = sheet_(name);
  return s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, width).getValues();
}

function setting_(name) {
  var r = rows_('Settings', 2).filter(function (x) { return x[0] === name; })[0];
  return r ? r[1] : '';
}

function steps_() {
  return [Number(setting_('First reminder (days overdue)')) || 15, Number(setting_('Second reminder (days overdue)')) || 30, Number(setting_('Final reminder and call (days overdue)')) || 60];
}
function today_() { return Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd'); }
function sent_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SENT') || '{}'); }

function invoices_() {
  return rows_('Invoices', INV_HEADERS.length).map(function (r) {
    return r.map(function (v, i) { return (i === I.date || i === I.due) && v instanceof Date ? normalizeDate(v) : v; });
  });
}

function importExport() {
  var ui = SpreadsheetApp.getUi(), imp = sheet_('Import');
  if (imp.getLastRow() < 2) { ui.alert('The Import tab is empty. In QuickBooks, Jobber, Square or Wave, export your open (unpaid) invoices, then on the Import tab: File → Import → Upload → "Replace current sheet".'); return; }
  var res = importRows(imp.getDataRange().getValues(), setting_('If no due date: days after invoice date'));
  if (!res.rows.length) { ui.alert('Nothing brought in.\n\n' + res.problems.join('\n')); return; }
  var merged = mergeImport(invoices_(), res.rows, today_());
  var inv = sheet_('Invoices');
  if (inv.getLastRow() > 1) inv.getRange(2, 1, inv.getLastRow() - 1, INV_HEADERS.length).clearContent();
  inv.getRange(2, 1, merged.rows.length, INV_HEADERS.length).setValues(merged.rows);
  var o = refresh_();
  SpreadsheetApp.getActive().setActiveSheet(sheet_('Overdue'));
  var locale = SpreadsheetApp.getActive().getSpreadsheetLocale();
  var localeNote = /^en_US/.test(locale) ? '' : '\n\nThis sheet uses ' + locale + ' date settings. US exports (QuickBooks, Jobber, Square) write dates month first; if a due date looks wrong, set File > Settings > Locale to United States, then bring in the export again.';
  ui.alert(merged.added + ' new, ' + merged.updated + ' updated' + (merged.closed ? ', ' + merged.closed + ' no longer in the export (set to 0 balance: paid or voided?)' : '') + '.\n' +
    o.list.length + ' overdue.' + (res.problems.length ? '\n\nCheck:\n' + res.problems.join('\n') : '') + localeNote);
}

function refresh() {
  var o = refresh_();
  SpreadsheetApp.getActive().setActiveSheet(sheet_('Overdue'));
  var total = o.list.reduce(function (s, x) { return s + x.balance; }, 0);
  SpreadsheetApp.getUi().alert(o.list.length + ' overdue invoices, ' + money(total) + ' in all.' + (o.problems.length ? '\n\nFix:\n' + o.problems.join('\n') : ''));
}

function refresh_() {
  var o = overdueList(invoices_(), today_(), steps_(), sent_());
  var s = sheet_('Overdue');
  s.clear();
  s.getRange(1, 1, 1, OVERDUE_HEADERS.length).setValues([OVERDUE_HEADERS]).setFontWeight('bold');
  s.setFrozenRows(1);
  var rows = overdueRows(o.list);
  if (rows.length) {
    s.getRange(2, 1, rows.length, OVERDUE_HEADERS.length).setValues(rows);
    s.getRange(2, 5, rows.length, 1).setNumberFormat('$#,##0.00');
    o.list.forEach(function (x, i) {
      var c = x.paused ? '#eeeeee' : ['#ffffff', '#fff2cc', '#fde2e1', '#f4c7c3'][x.step];
      s.getRange(i + 2, 1, 1, OVERDUE_HEADERS.length).setBackground(c);
    });
  }
  if (o.problems.length) s.getRange(rows.length + 3, 1).setValue('Fix: ' + o.problems.join(' | ')).setFontColor('#a33');
  [220, 90, 100, 100, 110, 170, 110, 220, 130, 280].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  return o;
}

function templates_() {
  return rows_('Templates', 3).filter(function (r) { return r[0] && r[1] && r[2]; });
}

function owner_() {
  return {
    name: String(setting_('Your name or business') || ''),
    email: String(setting_('Your email') || Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail()),
    howToPay: String(setting_('How to pay') || ''),
    mode: String(setting_('Reminder emails') || 'Draft'),
  };
}

function run_(withSummary) {
  var owner = owner_(), sent = sent_(), rows = invoices_(), today = today_();
  var plan = reminderPlan(rows, today, steps_(), sent, owner, templates_());
  if (owner.mode === 'Off') plan.emails = [];
  var made = [];
  plan.emails.forEach(function (e) {
    if (owner.mode === 'Send') GmailApp.sendEmail(e.to, e.subject, e.body); else GmailApp.createDraft(e.to, e.subject, e.body);
    e.keys.forEach(function (k) { sent[k] = today; });
    made.push((owner.mode === 'Send' ? 'Sent: ' : 'Draft: ') + e.customer + ' (' + STEP_NAMES[e.step - 1].toLowerCase() + ')');
  });
  PropertiesService.getScriptProperties().setProperty('SENT', JSON.stringify(sent));
  if (withSummary && String(setting_('Monday summary to me') || 'Yes') === 'Yes' && owner.email) {
    var sum = mondaySummary(rows, today, steps_(), sent, plan, owner);
    GmailApp.sendEmail(owner.email, sum.subject, sum.body);
  }
  refresh_();
  return { made: made, calls: plan.calls };
}

function makeRemindersNow() {
  var r = run_(false);
  SpreadsheetApp.getUi().alert((r.made.length ? r.made.join('\n') : 'No new reminders today. Each invoice gets one reminder at each step (' + steps_().join(', ') + ' days overdue).') +
    (r.calls.length ? '\n\nCall: ' + r.calls.map(function (c) { return c.customer + (c.phone ? ' ' + c.phone : ''); }).join(', ') : ''));
}

function mondayRun() {
  try { run_(true); } catch (e) { console.warn(e.message); refresh_(); }
}

function loadSampleData() {
  var ui = SpreadsheetApp.getUi();
  if (rows_('Invoices', 1).length && ui.alert('Replace Invoices with made-up sample invoices?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  if (sheet_('Settings').getLastRow() < 2) setUp();
  var inv = sheet_('Invoices');
  if (inv.getLastRow() > 1) inv.getRange(2, 1, inv.getLastRow() - 1, INV_HEADERS.length).clearContent();
  var imp = sheet_('Import'), rows = sampleExport(today_());
  imp.clear();
  // Plain text, like a downloaded export: stops Sheets re-reading 11/01/2026 as 11 January in non-US locales.
  imp.getRange(1, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
  importExport();
}

function turnOff() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'mondayRun') ScriptApp.deleteTrigger(t); });
  SpreadsheetApp.getUi().alert('The Monday run is off. Use Set up to turn it back on.');
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}
