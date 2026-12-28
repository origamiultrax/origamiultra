/* WRITINGS — list rendering + the article reader (on-screen display, tape counter, text size, share) */
(function () {
  'use strict';
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDate(iso) { var p = String(iso).split('-'); return p.length === 3 ? p[1] + '.' + p[2] + '.' + p[0] : iso; }
  function longDate(iso) { var p = String(iso).split('-'); return p.length === 3 ? MON[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0] : iso; }
  function num(n) { return 'No. ' + ('00' + n).slice(-3); }

  /* live list: published only, newest first, numbered oldest = No. 001 */
  var ALL = (window.OU_WRITINGS || []).filter(function (w) { return w && w.title && w.url && w.date && w.date <= today(); });
  var byOld = ALL.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  byOld.forEach(function (w, i) { w._n = i + 1; });
  var LIST = byOld.slice().reverse();

  function toast(msg) {
    var t = document.querySelector('.wr-toast');
    if (!t) { t = document.createElement('div'); t.className = 'wr-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  /* ---------------- writings.html ---------------- */
  var list = document.getElementById('wrList');
  if (list) {
    if (!LIST.length) list.innerHTML = '<div class="wr-empty">NO TRANSMISSIONS YET · CHECK BACK SOON<span class="blink">_</span></div>';
    else list.innerHTML = LIST.map(function (w, i) {
      var fresh = i === 0 && (Date.now() - new Date(w.date + 'T00:00:00').getTime()) < 14 * 864e5;
      return '<a class="wr-card" href="' + esc(w.url) + '">' +
        '<div class="wr-card-img">' + (w.image ? '<img src="' + esc(w.image) + '" alt="" loading="lazy" decoding="async" draggable="false">' : '') +
          '<span class="wr-card-ch">' + esc(num(w._n)) + '</span></div>' +
        '<div class="wr-card-info">' +
          '<div class="wr-kicker">' + (fresh ? '<span class="new">NEW</span>' : '') + esc(longDate(w.date)) + (w.minutes ? ' · ' + esc(w.minutes) + ' MIN READ' : '') + '</div>' +
          '<div class="wr-title">' + esc(w.title) + '</div>' +
          '<div class="wr-by">By ' + esc(w.by || 'Origami Ultra') + '</div>' +
          (w.tease ? '<div class="wr-tease">' + esc(w.tease) + '</div>' : '') +
          '<span class="nav-btn writings wr-cta">READ ▸</span>' +
        '</div></a>';
    }).join('');
  }

  /* ---------------- article pages ---------------- */
  var body = document.querySelector('.ar-body');
  if (!body) return;
  var art = document.querySelector('.ar');
  var slug = art && art.getAttribute('data-slug');
  var me = null; LIST.forEach(function (w) { if (w.slug === slug) me = w; });

  /* header number + date from the list */
  var kick = document.getElementById('arNum');
  if (kick && me) kick.textContent = num(me._n);

  /* next / previous transmission */
  var nav = document.getElementById('arMore');
  if (nav && me) {
    var i = LIST.indexOf(me), older = LIST[i + 1], newer = LIST[i - 1], h = '';
    if (newer) h += '<a class="nav-btn writings" href="' + esc(newer.url) + '">NEWER: ' + esc(newer.title) + ' ▸</a>';
    if (older) h += '<a class="nav-btn writings" href="' + esc(older.url) + '">◂ OLDER: ' + esc(older.title) + '</a>';
    nav.innerHTML = h;
  }

  /* text size (remembered) */
  var SIZES = [0.88, 1, 1.12, 1.25], SK = 'ou_writings_size', si = 1;
  try { var sv = parseInt(localStorage.getItem(SK), 10); if (sv >= 0 && sv < SIZES.length) si = sv; } catch (e) {}
  var smaller = document.getElementById('osdSmaller'), bigger = document.getElementById('osdBigger');
  function applySize() {
    body.style.setProperty('--scale', SIZES[si]);
    if (smaller) smaller.disabled = si === 0;
    if (bigger) bigger.disabled = si === SIZES.length - 1;
  }
  function setSize(n) {
    n = Math.max(0, Math.min(SIZES.length - 1, n)); if (n === si) return;
    var top0 = body.getBoundingClientRect().top + window.scrollY, frac = (window.scrollY - top0) / body.offsetHeight;
    si = n; applySize();
    try { localStorage.setItem(SK, String(si)); } catch (e) {}
    if (frac > 0 && frac < 1) window.scrollTo(0, body.getBoundingClientRect().top + window.scrollY + frac * body.offsetHeight);   /* keep your place */
    update(true);
  }
  applySize();
  if (smaller) smaller.addEventListener('click', function () { setSize(si - 1); });
  if (bigger) bigger.addEventListener('click', function () { setSize(si + 1); });

  /* on phones, tuck the floating music player away so it doesn't sit on the text (tap it to open again) */
  function tuckPlayer() {
    var mp = document.querySelector('.ou-mini-player');
    if (!mp) return false;
    var pref = null; try { pref = sessionStorage.getItem('ou_player_collapsed'); } catch (e) {}
    if (window.innerWidth <= 600 && pref !== '0') mp.classList.add('collapsed');
    return true;
  }
  if (!tuckPlayer()) setTimeout(tuckPlayer, 400);

  /* share */
  var share = document.getElementById('arShare');
  if (share) share.addEventListener('click', function () {
    var url = location.href.split('#')[0], title = document.title;
    if (navigator.share) { navigator.share({ title: (me && me.title) || title, url: url }).catch(function () {}); return; }
    var done = function () { toast('LINK COPIED'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link:', url); });
    else prompt('Copy this link:', url);
  });

  /* on-screen display: the scene you're in + a tape counter that runs with your reading */
  var label = document.getElementById('osdLabel'), clock = document.getElementById('osdTime'), bar = document.getElementById('osdBar');
  var marks = Array.prototype.slice.call(body.querySelectorAll('[data-osd]'));
  var total = ((me && me.minutes) || parseFloat(art.getAttribute('data-minutes')) || 8) * 60;
  var cur = null, ticking = false;
  function hms(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 3600) + ':' + ('0' + Math.floor(s / 60) % 60).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
  function update(force) {
    ticking = false;
    var vh = window.innerHeight, line = vh * 0.36, pick = null;
    for (var k = 0; k < marks.length; k++) { if (marks[k].getBoundingClientRect().top <= line) pick = marks[k]; else break; }
    var txt = pick ? pick.getAttribute('data-osd') : (art.getAttribute('data-title') || document.title);
    if (label && (txt !== cur || force)) {
      cur = txt; label.textContent = txt;
      label.classList.remove('flick'); void label.offsetWidth; label.classList.add('flick');
    }
    var r = body.getBoundingClientRect(), span = r.height - vh * 0.55, p = span > 0 ? (vh * 0.45 - r.top) / span : 0;
    p = Math.min(1, Math.max(0, p));
    if (clock) clock.textContent = hms(p * total);
    if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { update(false); }); } }, { passive: true });
  window.addEventListener('resize', function () { update(false); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { update(false); });
  update(true);
})();
