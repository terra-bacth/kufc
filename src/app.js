/* ============================================================
   KAIZEN UNITED FC — interactions (vanilla, no dependencies)
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* ---------- 1. Boot ---------- */
  var boot = document.getElementById('boot');
  var bootline = document.getElementById('bootline');
  var bootbar = document.getElementById('bootbar');
  var bootpct = document.getElementById('bootpct');
  var bootmotto = document.getElementById('bootmotto');
  var bootskip = document.getElementById('bootskip');
  var bootDone = false;

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    if (bootbar) bootbar.style.width = '100%';
    if (bootpct) bootpct.textContent = '100%';
    if (boot) boot.classList.add('done');
    body.classList.remove('is-locked');
    body.classList.add('ready');
    window.setTimeout(function () {
      if (boot) boot.classList.add('gone');
    }, 1000);
  }

  if (boot && reduce) {
    boot.classList.add('gone');
    body.classList.add('ready');
    bootDone = true;
  } else if (boot) {
    body.classList.add('is-locked');
    var lines = [
      'Initialising <b>Kaizen protocol</b>…',
      'Loading squad &amp; honours…',
      'Calibrating small-sided drills…',
      'Trophy cabinet: <b>online</b>.'
    ];
    var i = 0;
    var li = window.setInterval(function () {
      if (i < lines.length - 1) {
        i++;
        if (bootline) bootline.innerHTML = lines[i];
        var pct = Math.round(((i + 1) / lines.length) * 88);
        if (bootbar) bootbar.style.width = pct + '%';
        if (bootpct) bootpct.textContent = String(pct).padStart(2, '0') + '%';
      } else {
        window.clearInterval(li);
        if (bootmotto) bootmotto.classList.add('on');
        window.setTimeout(finishBoot, 900);
      }
    }, 400);
    if (bootskip) bootskip.addEventListener('click', function () {
      window.clearInterval(li);
      finishBoot();
    });
    window.setTimeout(finishBoot, 6500);   // never trap the visitor
  } else {
    body.classList.add('ready');
  }

  /* ---------- 2. Nav, drawer, progress ---------- */
  var nav = document.getElementById('nav');
  var menubtn = document.getElementById('menubtn');
  var drawer = document.getElementById('drawer');

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (menubtn) menubtn.setAttribute('aria-expanded', 'false');
    body.classList.remove('is-locked');
  }

  if (menubtn && drawer) {
    menubtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('open');
      menubtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.classList.toggle('is-locked', open);
    });
    drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeDrawer); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  }

  var progress = document.getElementById('progress');
  var totop = document.getElementById('totop');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('stuck', y > 24);
    if (totop) totop.classList.toggle('show', y > 700);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
    var current = -1;
    for (var k = 0; k < sections.length; k++) {
      if (sections[k] && sections[k].getBoundingClientRect().top <= 150) current = k;
    }
    navLinks.forEach(function (a, idx) { a.classList.toggle('active', idx === current); });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (totop) {
    totop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 3. Reveals ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    revealEls.forEach(function (el) {
      var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 4. Counters ---------- */
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-target'), 10) || 0;
    if (reduce) { el.textContent = String(target); return; }
    var dur = 1300, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var counters = Array.prototype.slice.call(document.querySelectorAll('.counter'));
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- 5. Marquee ---------- */
  var track = document.getElementById('track');
  if (track) track.appendChild(track.firstElementChild.cloneNode(true));

  /* ---------- 6. Hero film: pause off-screen, drop for reduced motion ---------- */
  var heroVideo = document.getElementById('heroVideo');
  if (heroVideo) {
    if (reduce) {
      heroVideo.removeAttribute('autoplay');
      heroVideo.pause();
      heroVideo.style.display = 'none';
    } else {
      var play = heroVideo.play();
      if (play && play.catch) play.catch(function () { /* autoplay blocked — poster shows */ });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              var p = heroVideo.play();
              if (p && p.catch) p.catch(function () {});
            } else {
              heroVideo.pause();
            }
          });
        }, { threshold: 0.05 }).observe(heroVideo);
      }
    }
  }

  /* ---------- 7. Club film: only fetch when played ---------- */
  var clubFilm = document.getElementById('clubFilm');
  if (clubFilm) {
    clubFilm.addEventListener('play', function () {
      clubFilm.querySelectorAll('source').forEach(function (s) {
        if (!s.getAttribute('src')) s.setAttribute('src', s.getAttribute('data-src'));
      });
    }, { once: true });
  }

  /* ---------- 8. Trial form ---------- */
  var form = document.getElementById('trialform');
  var ok = document.getElementById('formok');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var required = Array.prototype.slice.call(form.querySelectorAll('[required]'));
      var firstBad = null;
      required.forEach(function (field) {
        if (!String(field.value).trim()) {
          field.style.borderColor = '#e0693f';
          if (!firstBad) firstBad = field;
          field.addEventListener('input', function clear() {
            field.style.borderColor = '';
            field.removeEventListener('input', clear);
          });
        }
      });
      if (firstBad) { firstBad.focus(); return; }

      var btn = document.getElementById('submitbtn');
      if (btn) { btn.disabled = true; btn.innerHTML = 'Sending…'; }
      window.setTimeout(function () {
        form.style.display = 'none';
        if (ok) ok.classList.add('on');
        var card = document.querySelector('.formcard');
        if (card) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }, 650);
    });
  }

  /* ---------- 9. Year ---------- */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* ---------- 10. WhatsApp links — one place to change the number ---------- */
  var WA_NUMBER = '918788676665';   // ← club's WhatsApp number, country code, digits only
  var WA_TEXT = "Hi Kaizen United! I'd like to book a trial session.";
  Array.prototype.slice.call(document.querySelectorAll('[data-wa]')).forEach(function (a) {
    a.setAttribute('href', 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(WA_TEXT));
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener');
  });

  /* ---------- 11. Smooth in-page anchors ---------- */
  Array.prototype.slice.call(document.querySelectorAll('a[href^="#"]')).forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - 74;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });
})();
