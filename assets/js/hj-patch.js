/* ===== HJ-PATCH.JS: drawer inert, inline TOC, back-to-top, shareable position, resume ===== */
(function () {
  'use strict';
  var d = document;
  var $ = function (s) { return d.querySelector(s); };
  var $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };

  /* 1. Mobile drawer: nav.js owns open/close; keep it out of the tab order while closed */
  var side = $('.chapter-sidebar');
  if (side && window.MutationObserver) {
    var mq = window.matchMedia('(max-width: 900px)');
    var sync = function () {
      var open = side.classList.contains('open');
      side.inert = mq.matches && !open;
      if (mq.matches && open) {
        var a = side.querySelector('a.active');
        if (a) a.scrollIntoView({ block: 'center' });
      }
    };
    new MutationObserver(sync).observe(side, { attributes: true, attributeFilter: ['class'] });
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }

  /* 2. In-chapter TOC for widths where the right rail is hidden (CSS shows it <=1280px) */
  var tocList = $('.chapter-toc .toc-list');
  var article = $('article.prose');
  if (tocList && article && !$('.toc-inline')) {
    var det = d.createElement('details');
    det.className = 'toc-inline';
    var sum = d.createElement('summary');
    sum.textContent = '本章目录';
    var ol = d.createElement('ol');
    $$('.chapter-toc .toc-list a').forEach(function (a) {
      var li = d.createElement('li');
      var c = d.createElement('a');
      c.href = a.getAttribute('href');
      c.textContent = a.textContent;
      li.appendChild(c);
      ol.appendChild(li);
    });
    det.appendChild(sum);
    det.appendChild(ol);
    var lead = article.querySelector('.lead');
    if (lead && lead.parentNode === article) article.insertBefore(det, lead.nextSibling);
    else article.insertBefore(det, article.firstChild);
  }

  /* 3. Back to top */
  var fab = d.createElement('button');
  fab.type = 'button';
  fab.className = 'hj-fab';
  fab.textContent = '↑';
  fab.setAttribute('aria-label', '回到顶部');
  fab.onclick = function () { window.scrollTo(0, 0); };
  d.body.appendChild(fab);

  /* 4. Current section -> address bar + remembered position (chapter pages only) */
  var heads = $$('article h2[id]');
  var K = 'hj-pos:' + location.pathname;
  var cur = null, moved = false, busy = false;

  function find() {
    var lo = 0, hi = heads.length - 1, a = -1;
    while (lo <= hi) {
      var m = (lo + hi) >> 1;
      if (heads[m].getBoundingClientRect().top <= 120) { a = m; lo = m + 1; } else hi = m - 1;
    }
    return a < 0 ? null : heads[a];
  }
  function tick() {
    busy = false;
    fab.classList.toggle('on', window.scrollY > window.innerHeight * 1.5);
    if (!heads.length) return;
    var h = find();
    if (!h || h === cur) return;
    cur = h;
    if (moved) {
      try { history.replaceState(null, '', '#' + h.id); } catch (e) {}
      try { localStorage.setItem(K, h.id); } catch (e) {}
    }
  }
  window.addEventListener('scroll', function () {
    if (!busy) { busy = true; requestAnimationFrame(tick); }
  }, { passive: true });
  ['wheel', 'touchstart', 'keydown', 'mousedown', 'pointerdown'].forEach(function (t) {
    window.addEventListener(t, function () { moved = true; }, { passive: true, once: true });
  });
  tick();

  /* 5. Re-align a deep link once images have loaded (unless the reader already moved) */
  window.addEventListener('load', function () {
    if (location.hash && !moved) {
      var t = null;
      try { t = d.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
      if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  });

  /* 6. Continue reading: offered for 8s when arriving without a hash */
  try {
    var id = !location.hash && heads.length && localStorage.getItem(K);
    var target = id && d.getElementById(id);
    if (target && target !== heads[0]) {
      var r = d.createElement('button');
      r.type = 'button';
      r.className = 'hj-resume';
      r.textContent = '继续阅读：' + target.textContent.trim().slice(0, 24);
      r.onclick = function () { moved = true; target.scrollIntoView({ behavior: 'instant', block: 'start' }); r.remove(); };
      d.body.appendChild(r);
      setTimeout(function () { r.remove(); }, 8000);
    }
  } catch (e) {}
})();
