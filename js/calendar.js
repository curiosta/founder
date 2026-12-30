/* Calendar: the page is built with past events removed; this also hides any event that has ended since the last
   build (checked against today's date on your device). Filtering by level works without JavaScript (CSS :target).
   The .ics download is also filtered on the device: events that ended after the build, but before today, are left out.
   If anything fails, the plain file from the site downloads as before. */
(function () {
  'use strict';
  var d = new Date();
  var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  document.querySelectorAll('li.ev[data-end]').forEach(function (li) {
    if (li.getAttribute('data-end') < today) { li.hidden = true; li.classList.add('ev-past'); }
  });
  document.querySelectorAll('.cal-group').forEach(function (g) {
    if (!g.querySelector('li.ev:not([hidden])')) g.hidden = true;
  });

  var link = document.querySelector('a[href="/calendar/business-events.ics"]');
  if (!link || !window.fetch || !window.Blob || !window.URL || !URL.createObjectURL) return;
  var todayNum = today.replace(/-/g, '');

  function unfold(text) { return text.replace(/\r\n[ \t]/g, '').split(/\r\n|\n/); }

  function keepEvent(lines) {
    var end = null, start = null;
    lines.forEach(function (l) {
      var m = /^DTEND[^:]*:(\d{8})/.exec(l);
      if (m) end = m[1];
      m = /^DTSTART[^:]*:(\d{8})/.exec(l);
      if (m) start = m[1];
    });
    if (end) return end > todayNum;          // DTEND is the day after the last day
    if (start) return start >= todayNum;
    return true;
  }

  function filterIcs(text) {
    var lines = unfold(text), out = [], ev = null, kept = 0;
    lines.forEach(function (l) {
      if (l === 'BEGIN:VEVENT') { ev = [l]; return; }
      if (ev) {
        ev.push(l);
        if (l === 'END:VEVENT') { if (keepEvent(ev)) { out = out.concat(ev); kept++; } ev = null; }
        return;
      }
      if (l !== '') out.push(l);
    });
    return { text: out.join('\r\n') + '\r\n', kept: kept };
  }

  link.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    fetch(link.getAttribute('href'), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('ics ' + r.status);
      return r.text();
    }).then(function (t) {
      var res = filterIcs(t);
      var url = URL.createObjectURL(new Blob([res.text], { type: 'text/calendar' }));
      var a = document.createElement('a');
      a.href = url; a.download = 'business-events.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }).catch(function () { window.location.href = link.href; });
  });
})();
