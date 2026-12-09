/* ============================================================
   KAIZEN UNITED FC — interactions (vanilla, no dependencies)
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* WhatsApp config — one place to change the number */
  var WA_NUMBER = '918788676665';   // country code + number, digits only
  var WA_TEXT = "Hi Kaizen United! I'd like to book a trial session.";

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
      'Lacing up the <b>boots</b>…',
      'Loading squad &amp; silverware…',
      'Marking out the <b>pitch</b>…',
      'Matchday: <b>ready</b>.'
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
  var floatWa = document.getElementById('floatWa');
  var joinSection = document.getElementById('join');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('stuck', y > 24);
    if (totop) totop.classList.toggle('show', y > 700);
    if (floatWa) {
      var joinVisible = false;
      if (joinSection) {
        var r = joinSection.getBoundingClientRect();
        joinVisible = r.top < window.innerHeight && r.bottom > 80;
      }
      floatWa.classList.toggle('show', y > 500 && !joinVisible);
    }
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      progress.style.opacity = y > 8 ? '1' : '0';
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
      if (btn) { btn.disabled = true; btn.innerHTML = 'Opening WhatsApp…'; }

      var name = (document.getElementById('pname') || {}).value || '';
      var age = (document.getElementById('page') || {}).value || '';
      var guardian = (document.getElementById('gname') || {}).value || '';
      var phone = (document.getElementById('phone') || {}).value || '';
      var prog = (document.getElementById('prog') || {}).value || '';
      var pos = (document.getElementById('pos') || {}).value || '';
      var msg = (document.getElementById('msg') || {}).value || '';

      var lines = [
        "Hi Kaizen United! I'd like to book a trial session.",
        '',
        'Player: ' + name.trim(),
        'Age group: ' + age,
        'Programme: ' + prog,
        'WhatsApp: ' + phone.trim()
      ];
      if (guardian.trim()) lines.push('Parent/guardian: ' + guardian.trim());
      if (pos) lines.push('Preferred position: ' + pos);
      if (msg.trim()) lines.push('Notes: ' + msg.trim());
      lines.push('', 'Sent via kufc.onrender.com');

      var waUrl = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
      window.open(waUrl, '_blank', 'noopener');

      window.setTimeout(function () {
        form.style.display = 'none';
        if (ok) ok.classList.add('on');
        var card = document.querySelector('.formcard');
        if (card) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }, 450);
    });
  }

  /* ---------- 9. Hero ball: pointer parallax + scroll kick ---------- */
  var heroBall = document.getElementById('heroBall');
  var hero = document.getElementById('hero');
  var heroRings = Array.prototype.slice.call(document.querySelectorAll('.hero__ring'));
  if (heroBall && hero && !reduce) {
    var targetX = 0, targetY = 0, curX = 0, curY = 0;
    var scrollY = 0, rafId = null, heroH = 1;

    function measureHero() { heroH = hero.offsetHeight || 1; }
    measureHero();
    window.addEventListener('resize', measureHero, { passive: true });

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / r.width - 0.5);
      targetY = ((e.clientY - r.top) / r.height - 0.5);
    });
    hero.addEventListener('pointerleave', function () { targetX = 0; targetY = 0; });

    window.addEventListener('scroll', function () {
      scrollY = window.pageYOffset || document.documentElement.scrollTop;
    }, { passive: true });

    function tick() {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      var p = Math.min(Math.max(scrollY / heroH, 0), 1.4);
      var baseY = -44; // matches CSS desktop baseline
      if (window.innerWidth <= 980) baseY = -20;
      if (window.innerWidth <= 760) baseY = 0;
      var moveX = curX * 28;
      var moveY = baseY + (curY * 18) + (p * 160);
      var rot = (curX * 10) + (p * 55);
      var scale = 1 - Math.min(p, 1) * 0.06;
      heroBall.style.transform = 'translate3d(' + moveX.toFixed(2) + 'px, calc(' + moveY.toFixed(2) + '% + ' + (p * 40).toFixed(1) + 'px), 0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
      heroBall.style.opacity = String(1 - Math.min(p, 1) * 0.15);
      for (var ri = 0; ri < heroRings.length; ri++) {
        var depth = ri === 0 ? 10 : 18;
        heroRings[ri].style.transform = 'translateY(-46%) translate(' + (-curX * depth).toFixed(1) + 'px,' + (-curY * depth).toFixed(1) + 'px)';
      }
      rafId = window.requestAnimationFrame(tick);
    }
    rafId = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId) { window.cancelAnimationFrame(rafId); rafId = null; }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    });
  }

  /* ---------- 10. Year ---------- */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* ---------- 11. Method scroll story ---------- */
  var mPanels = Array.prototype.slice.call(document.querySelectorAll('[data-step-panel]'));
  var mSteps = Array.prototype.slice.call(document.querySelectorAll('.mstep[data-step]'));
  var mNum = document.getElementById('methodNum');
  var mTitle = document.getElementById('methodTitle');
  var mCopy = document.getElementById('methodCopy');
  var mBar = document.getElementById('methodBar');
  var mData = [
    { num: '01 / 03', title: 'Technical mastery', copy: 'High-repetition sessions built for the speed of small-sided football: tight-space control, quick decisions under pressure, and the first touch that buys you a yard.' },
    { num: '02 / 03', title: 'Holistic growth', copy: 'Discipline, teamwork and mental resilience, coached every session. Waterbreak challenges, losing well, celebrating your teammate — Believe & Achieve is the standard, not a slogan.' },
    { num: '03 / 03', title: 'Proven progression', copy: 'From local PCMC pitches to league podiums. Age-group squads, honest feedback and real match minutes — our boys have won finals at U13 and open age in the same season.' }
  ];

  function setMethodStep(idx) {
    idx = Math.max(0, Math.min(idx, mData.length - 1));
    mPanels.forEach(function (p, i) { p.classList.toggle('is-active', i === idx); });
    mSteps.forEach(function (s, i) {
      var on = i === idx;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (mNum) mNum.textContent = mData[idx].num;
    if (mTitle) mTitle.textContent = mData[idx].title;
    if (mCopy) mCopy.textContent = mData[idx].copy;
    if (mBar) mBar.style.width = (((idx + 1) / mData.length) * 100) + '%';
  }

  if (mPanels.length && mSteps.length) {
    mSteps.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-step'), 10) || 0;
        setMethodStep(idx);
        var panel = mPanels[idx];
        if (panel) {
          var top = panel.getBoundingClientRect().top + window.pageYOffset - 100;
          window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
        }
      });
    });

    if ('IntersectionObserver' in window) {
      var mObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var idx = parseInt(entry.target.getAttribute('data-step-panel'), 10) || 0;
            setMethodStep(idx);
          }
        });
      }, { rootMargin: '-20% 0px -45% 0px', threshold: 0.05 });
      mPanels.forEach(function (p) { mObserver.observe(p); });
    }
  }

  /* ---------- 12. Lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCap = document.getElementById('lightboxCap');
  var lightboxClose = document.getElementById('lightboxClose');
  var lastFocus = null;

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lastFocus = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    if (lightboxCap) lightboxCap.textContent = alt || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    body.classList.add('is-locked');
    if (lightboxClose) lightboxClose.focus();
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-locked');
    if (lightboxImg) lightboxImg.src = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]')).forEach(function (el) {
    el.addEventListener('click', function () {
      openLightbox(el.getAttribute('data-lightbox'), el.getAttribute('data-lightbox-alt') || '');
    });
  });
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('open')) closeLightbox();
  });

  /* ---------- 13. WhatsApp links ---------- */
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
