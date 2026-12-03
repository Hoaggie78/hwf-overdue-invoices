/**
 * Overdue Invoices: a made-up HVAC company's open invoices, laid out like a QuickBooks "Open Invoices" export
 * (title rows, a header row, a total row) and dated relative to today, so the demo always shows every step.
 * Not real customers.
 */

function sampleExport(today) {
  var d = function (n) {
    var p = today.split('-').map(Number);
    var x = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return ('0' + (x.getUTCMonth() + 1)).slice(-2) + '/' + ('0' + x.getUTCDate()).slice(-2) + '/' + x.getUTCFullYear();
  };
  return [
    ['Sample Heating & Air (sample)', '', '', '', '', '', '', ''],
    ['Open Invoices', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['Date', 'Transaction type', 'Num', 'Customer', 'Email', 'Due date', 'Amount', 'Open balance'],
    [d(-95), 'Invoice', '1041', 'Harbor View Apartments (sample)', 'ap@harborview.example', d(-65), '2,480.00', '2,480.00'],
    [d(-62), 'Invoice', '1052', 'Dana Ortiz (sample)', 'dana@example.com', d(-32), '640.00', '640.00'],
    [d(-50), 'Invoice', '1058', 'Dana Ortiz (sample)', 'dana@example.com', d(-20), '185.00', '185.00'],
    [d(-48), 'Invoice', '1060', 'Redwood Cafe (sample)', 'owner@redwoodcafe.example', d(-18), '1,150.00', '575.00'],
    [d(-38), 'Invoice', '1066', 'Sam Lee (sample)', '', d(-8), '320.00', '320.00'],
    [d(-10), 'Invoice', '1071', 'Pat Nguyen (sample)', 'pat@example.com', d(20), '950.00', '950.00'],
    ['Total', '', '', '', '', '', '5,725.00', '5,150.00'],
  ];
}

if (typeof module !== 'undefined') module.exports = { sampleExport: sampleExport };
