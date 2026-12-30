/* Site search. Loads /search-index.json from this site only. No outside requests, no storage. */
(function () {
  'use strict';
  var input = document.getElementById('site-search');
  var list = document.getElementById('search-results');
  var status = document.querySelector('.search-status');
  var form = document.querySelector('.search-form');
  if (!input || !list) return;
  var index = null, loading = null;

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch('/search-index.json', { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('index ' + r.status);
        return r.json();
      }).then(function (d) { index = d.pages; return index; });
    }
    return loading;
  }

  function norm(s) { return (s || '').toLowerCase().replace(/[‘’]/g, "'"); }

  function terms(q) {
    return norm(q).split(/[^\p{L}\p{N}%'-]+/u).filter(function (t) { return t.length > 1 || /\d/.test(t); });
  }

  function count(hay, t) {
    var n = 0, i = 0;
    while ((i = hay.indexOf(t, i)) !== -1) { n++; i += t.length; }
    return n;
  }

  function snippet(text, ts) {
    var low = norm(text), pos = -1;
    ts.forEach(function (t) { var i = low.indexOf(t); if (i !== -1 && (pos === -1 || i < pos)) pos = i; });
    if (pos === -1) return text.slice(0, 160) + (text.length > 160 ? '…' : '');
    var start = Math.max(0, pos - 60);
    if (start > 0) { var sp = text.indexOf(' ', start); if (sp !== -1 && sp < pos) start = sp + 1; }
    var s = text.slice(start, start + 190);
    if (start + 190 < text.length) { var ep = s.lastIndexOf(' '); if (ep > 120) s = s.slice(0, ep); }
    return (start > 0 ? '…' : '') + s + (start + 190 < text.length ? '…' : '');
  }

  function search(q) {
    var ts = terms(q);
    if (!ts.length) { list.innerHTML = ''; status.textContent = ''; return; }
    status.textContent = 'Searching…';
    load().then(function (pages) {
      var hits = [];
      pages.forEach(function (p) {
        var t = norm(p.t), d = norm(p.d), h = norm(p.h), x = norm(p.x), u = norm(p.u);
        var score = 0, all = true;
        ts.forEach(function (w) {
          var s = 0;
          if (t.indexOf(w) !== -1) s += 12;
          if (u.indexOf(w) !== -1) s += 6;
          if (h.indexOf(w) !== -1) s += 5;
          if (d.indexOf(w) !== -1) s += 4;
          s += Math.min(count(x, w), 8);
          if (s === 0) all = false;
          score += s;
        });
        if (all && score > 0) hits.push({ p: p, s: score });
      });
      hits.sort(function (a, b) { return b.s - a.s || a.p.t.localeCompare(b.p.t); });
      hits = hits.slice(0, 25);
      list.innerHTML = '';
      hits.forEach(function (hit) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = hit.p.u;
        a.textContent = hit.p.t;
        var p = document.createElement('p');
        p.textContent = snippet(hit.p.x || hit.p.d, ts);
        li.appendChild(a); li.appendChild(p);
        list.appendChild(li);
      });
      status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' page found' : ' pages found') + ' for “' + q.trim() + '”.'
        : 'No page found for “' + q.trim() + '”. Try a shorter word, or browse by section below.';
    }).catch(function () {
      status.textContent = 'Search is not available right now. Use the menu at the top of the page instead.';
    });
  }

  var timer;
  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { search(input.value); }, 120); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    search(input.value);
    var url = '/search/' + (input.value.trim() ? '?q=' + encodeURIComponent(input.value.trim()) : '');
    if (history.replaceState) history.replaceState(null, '', url);
  });
  var q = new URLSearchParams(location.search).get('q');
  if (q) { input.value = q; search(q); }
})();
