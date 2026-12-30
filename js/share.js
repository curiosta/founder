/* Share links. Same-origin only: nothing is loaded or sent until the reader taps "Share on WhatsApp".
   "Copy link" shows only when JavaScript runs. Result screens (self-evaluation, quizzes) get the same two links. */
(function () {
  'use strict';

  function pageUrl() {
    var c = document.querySelector('link[rel="canonical"]');
    return c ? c.href : location.origin + location.pathname;
  }

  function pageTitle() {
    var h = document.querySelector('main h1');
    return (h ? h.textContent : document.title).replace(/\s+/g, ' ').trim();
  }

  function makeShare(url, title, label) {
    var box = document.createElement('div');
    box.className = 'share share-result';
    box.setAttribute('data-share', '');
    var lab = document.createElement('span');
    lab.className = 'share-label';
    lab.textContent = label;
    var wa = document.createElement('a');
    wa.className = 'share-wa';
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url);
    wa.rel = 'noopener noreferrer';
    wa.target = '_blank';
    wa.textContent = 'Share on WhatsApp';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'share-copy';
    copy.setAttribute('data-copy', url);
    copy.textContent = 'Copy link';
    var st = document.createElement('span');
    st.className = 'share-status';
    st.setAttribute('role', 'status');
    st.setAttribute('aria-live', 'polite');
    box.appendChild(lab); box.appendChild(wa); box.appendChild(copy); box.appendChild(st);
    wire(box);
    return box;
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function wire(box) {
    var btn = box.querySelector('.share-copy');
    if (!btn) return;
    btn.hidden = false;
    if (btn.dataset.wired) return;
    btn.dataset.wired = '1';
    btn.addEventListener('click', function () {
      var url = btn.getAttribute('data-copy');
      var st = box.querySelector('.share-status');
      function done(ok) { st.textContent = ok ? 'Link copied.' : 'Could not copy. The link is ' + url; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(fallbackCopy(url)); });
      } else {
        done(fallbackCopy(url));
      }
    });
  }

  document.querySelectorAll('[data-share]').forEach(wire);

  /* Self-evaluation result: add share links when the result appears. The result itself is not shared, only the page link. */
  var result = document.getElementById('se-result');
  if (result && window.MutationObserver) {
    new MutationObserver(function () {
      if (!result.hidden && !result.querySelector('[data-share]')) {
        result.appendChild(makeShare(pageUrl(), pageTitle(), 'Share this self-check'));
      }
    }).observe(result, { childList: true, attributes: true, attributeFilter: ['hidden'] });
  }

  /* Quiz score: add share links once every question is answered. */
  document.querySelectorAll('[data-quiz] [data-score]').forEach(function (score) {
    new MutationObserver(function () {
      if (score.classList.contains('done') && !score.querySelector('[data-share]')) {
        score.appendChild(makeShare(pageUrl(), pageTitle(), 'Share this quiz'));
      }
    }).observe(score, { attributes: true, attributeFilter: ['class'], childList: true });
  });
})();
