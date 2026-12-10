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

  /* Branch locations — used in the trial form and footer */
  var BRANCHES = {
    alphaloop: { name: 'Alphaloop', map: 'https://maps.app.goo.gl/nZAyPJLFgjRRYa8J7' },
    dak: { name: 'DAK Sports Hub', map: 'https://maps.app.goo.gl/fgLwjRWYBxiBJtaf9' },
    uj: { name: 'UJ Sports', map: 'https://maps.app.goo.gl/p6GHV3dx6PBKisex8' }
  };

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
  function burstConfetti(el) {
    if (reduce) return;
    var host = el.closest('.gstat') || el.closest('.stat') || el.parentElement;
    if (!host) return;
    if (host._confettiDone) return;
    host._confettiDone = true;
    var colors = ['#ffb901', '#ffd36a', '#fff0c2', '#f7f2ea', '#ff8f5a'];
    for (var i = 0; i < 16; i++) {
      (function (idx) {
        var p = document.createElement('span');
        var size = 4 + Math.random() * 6;
        var dx = (Math.random() - 0.5) * 180;
        var dy = -30 - Math.random() * 110;
        var rot = (Math.random() - 0.5) * 420;
        p.style.cssText = 'position:absolute;left:' + (15 + Math.random() * 70) + '%;top:38%;width:' + size.toFixed(1) + 'px;height:' + (size * 0.55).toFixed(1) + 'px;background:' + colors[idx % colors.length] + ';border-radius:2px;pointer-events:none;z-index:5;opacity:1;transform:translate3d(0,0,0) rotate(0deg);transition:transform .95s cubic-bezier(.2,.8,.2,1),opacity .95s ease;';
        host.appendChild(p);
        window.requestAnimationFrame(function () {
          p.style.transform = 'translate3d(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px,0) rotate(' + rot.toFixed(0) + 'deg)';
          p.style.opacity = '0';
        });
        window.setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1000);
      })(i);
    }
  }

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-target'), 10) || 0;
    if (reduce) { el.textContent = String(target); return; }
    var dur = 1300, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) {
        window.requestAnimationFrame(step);
      } else {
        burstConfetti(el);
      }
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

  /* ---------- 7. EPL highlight videos (Instagram @__kaizenutd__) ---------- */
  var clubFilm = document.getElementById('clubFilm');
  var clubFilmSource = document.getElementById('clubFilmSource');
  var clubFilmTitle = document.getElementById('clubFilmTitle');
  var filmPrev = document.getElementById('filmPrev');
  var filmNext = document.getElementById('filmNext');
  var filmCount = document.getElementById('filmCount');

  // EPL / Instagram highlight videos.
  // To add the real EPL highlight clips from the KUFC Instagram handle:
  //   1. Download the EPL highlight video files (mp4) from https://www.instagram.com/__kaizenutd__/
  //   2. Place them in assets/video/ (e.g. epl-1.mp4, epl-2.mp4)
  //   3. Add them to VIDEOS in build.py (e.g. key "VID_EPL_1" -> ("epl-1.mp4","video/mp4"))
  //   4. Add entries below following the same pattern (src token + title)
  // build.py replaces __VID_*__ tokens in both HTML and JS.
  var filmPlaylist = [
    /*__EPL_PLAYLIST__*/
  ].filter(function (item) { return item && item.src && item.src.indexOf('__VID_') === -1; });

  // Default when no EPL highlight files were embedded.
  if (!filmPlaylist.length) {
    var defaultSrc = (clubFilmSource && clubFilmSource.getAttribute('src')) || '';
    if (defaultSrc && defaultSrc.indexOf('__VID_') === -1) {
      filmPlaylist = [{ src: defaultSrc, title: 'EPL highlight' }];
    }
  }

  // Fallback: if build token wasn't replaced for some reason, keep the current source.
  if (!filmPlaylist.length && clubFilmSource) {
    var fallbackSrc = clubFilmSource.getAttribute('src') || '';
    if (fallbackSrc) filmPlaylist = [{ src: fallbackSrc, title: 'EPL highlight' }];
  }

  var filmIndex = 0;

  function updateFilmUI() {
    if (filmCount) filmCount.textContent = (filmPlaylist.length ? (filmIndex + 1) : 0) + ' / ' + filmPlaylist.length;
    var many = filmPlaylist.length > 1;
    if (filmPrev) filmPrev.disabled = !many;
    if (filmNext) filmNext.disabled = !many;
  }

  function setFilm(index, autoplay) {
    if (!clubFilm || !filmPlaylist.length) return;
    filmIndex = (index + filmPlaylist.length) % filmPlaylist.length;
    var item = filmPlaylist[filmIndex];
    var source = clubFilmSource || clubFilm.querySelector('source');
    if (source) source.setAttribute('src', item.src);
    clubFilm.load();
    if (clubFilmTitle) clubFilmTitle.textContent = item.title;
    updateFilmUI();
    if (autoplay) {
      var p = clubFilm.play();
      if (p && p.catch) p.catch(function () {});
    }
  }

  if (filmPrev) filmPrev.addEventListener('click', function () { setFilm(filmIndex - 1, true); });
  if (filmNext) filmNext.addEventListener('click', function () { setFilm(filmIndex + 1, true); });

  // Keyboard arrow navigation for film carousel (left/right).
  if (clubFilm) {
    clubFilm.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setFilm(filmIndex - 1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setFilm(filmIndex + 1, true); }
    });
    clubFilm.setAttribute('tabindex', '0');
    clubFilm.setAttribute('aria-label', 'Highlight film — use left/right arrows to navigate');
  }

  if (clubFilm && filmPlaylist.length > 1) {
    clubFilm.addEventListener('ended', function () {
      setFilm(filmIndex + 1, true);
    });
  }

  updateFilmUI();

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
      var branchSel = (document.getElementById('branch') || {}).value || '';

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
      if (branchSel && BRANCHES[branchSel]) {
        var b = BRANCHES[branchSel];
        lines.push('Branch: ' + b.name + ' · ' + b.map);
      }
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

  /* ---------- 9. Hero crest orb: pointer parallax + scroll motion ---------- */
  var heroBall = document.getElementById('heroBall');
  var hero = document.getElementById('hero');
  var heroRings = Array.prototype.slice.call(document.querySelectorAll('.hero__ring'));
  var heroOrb = document.getElementById('heroOrb');
  var heroCrest = heroOrb ? heroOrb.querySelector('.hero-orb__crest-wrap') : null;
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
      var moveX = curX * 32;
      var moveY = baseY + (curY * 18) + (p * 140);
      var rot = (curX * 8) + (p * 35);
      var scale = 1 - Math.min(p, 1) * 0.05;
      heroBall.style.transform = 'translate3d(' + moveX.toFixed(2) + 'px, calc(' + moveY.toFixed(2) + '% + ' + (p * 36).toFixed(1) + 'px), 0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
      var baseOpacity = window.innerWidth <= 760 ? 0.22 : (window.innerWidth <= 980 ? 0.34 : 0.52);
      heroBall.style.opacity = String(baseOpacity * (1 - Math.min(p, 1) * 0.18));
      if (heroCrest) {
        heroCrest.style.transform = 'translate3d(' + (curX * -10).toFixed(1) + 'px,' + (curY * -10).toFixed(1) + 'px,0) rotateY(' + (curX * 14).toFixed(1) + 'deg) rotateX(' + (-curY * 14).toFixed(1) + 'deg)';
      }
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

  /* ---------- 11b. Method photo auto-rotation ---------- */
  var mRotators = Array.prototype.slice.call(document.querySelectorAll('.mvisual__media[data-rotator]'));
  if (mRotators.length && !reduce) {
    mRotators.forEach(function (media, mediaIndex) {
      var slides = Array.prototype.slice.call(media.querySelectorAll('.mvisual__slide'));
      var dots = Array.prototype.slice.call(media.querySelectorAll('.mvisual__dots button'));
      if (slides.length < 2) return;
      var idx = 0;
      var timer = null;

      function show(next) {
        slides.forEach(function (s, i) { s.classList.toggle('is-active', i === next); });
        dots.forEach(function (d, i) {
          d.classList.toggle('is-active', i === next);
          d.setAttribute('aria-selected', i === next ? 'true' : 'false');
        });
        idx = next;
      }

      function start() {
        if (timer) return;
        timer = window.setInterval(function () {
          show((idx + 1) % slides.length);
        }, 2800 + (mediaIndex * 350));
      }

      function stop() {
        if (timer) {
          window.clearInterval(timer);
          timer = null;
        }
      }

      // Dot buttons: click to jump to a slide, pause auto-rotation.
      dots.forEach(function (d, i) {
        d.addEventListener('click', function () {
          stop();
          show(i);
        });
        d.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            var step = e.key === 'ArrowRight' ? 1 : -1;
            stop();
            show((idx + step + slides.length) % slides.length);
          }
        });
      });

      // Pause rotation on hover/focus (respect reduced motion).
      media.addEventListener('pointerenter', stop);
      media.addEventListener('pointerleave', function () {
        if (!document.hidden) start();
      });
      media.addEventListener('mouseleave', function () {
        if (!document.hidden) start();
      });

      // Start when visible, pause when off-screen/hidden.
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) start();
            else stop();
          });
        }, { threshold: 0.2 }).observe(media);
      } else {
        start();
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop();
        else {
          // only restart if in viewport
          var r = media.getBoundingClientRect();
          var inView = r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
          if (inView) start();
        }
      });
    });
  }

  /* ---------- 12. Manifesto scroll-velocity madness ---------- */
  var manifestoTrack = document.querySelector('.manifesto__track');
  if (manifestoTrack && !reduce) {
    var mOff = 0, mLastY = window.pageYOffset || document.documentElement.scrollTop, mVel = 0;
    manifestoTrack.style.animation = 'none';
    function tickManifesto() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      var delta = y - mLastY;
      mLastY = y;
      mVel = mVel * 0.92 + delta * 0.08;
      mOff -= (0.7 + Math.min(Math.abs(mVel), 40) * 0.7);
      var half = manifestoTrack.scrollWidth / 2;
      if (half > 0) {
        while (mOff <= -half) mOff += half;
        while (mOff > 0) mOff -= half;
      }
      manifestoTrack.style.transform = 'translate3d(' + mOff.toFixed(1) + 'px,0,0)';
      window.requestAnimationFrame(tickManifesto);
    }
    window.requestAnimationFrame(tickManifesto);
  }

  /* ---------- 13. Player card tilt ---------- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    Array.prototype.slice.call(document.querySelectorAll('.player')).forEach(function (card) {
      card.addEventListener('pointerenter', function () {
        card.style.transition = 'transform 0.12s linear, border-color 0.35s, box-shadow 0.45s';
      });
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) translateY(-6px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 9).toFixed(2) + 'deg)';
        card.style.boxShadow = (x * -20).toFixed(1) + 'px ' + (18 - y * 15).toFixed(1) + 'px 45px -28px rgba(0,0,0,0.85)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transition = '';
        card.style.transform = '';
        card.style.boxShadow = '';
      });
    });
  }

  /* ---------- 13. Lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCap = document.getElementById('lightboxCap');
  var lightboxClose = document.getElementById('lightboxClose');
  var lightboxPrev = document.getElementById('lightboxPrev');
  var lightboxNext = document.getElementById('lightboxNext');
  var lightboxCount = document.getElementById('lightboxCount');
  var lastFocus = null;
  var lightboxItems = [];
  var lightboxIndex = -1;

  function buildLightboxList() {
    lightboxItems = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]')).map(function (el) {
      return { src: el.getAttribute('data-lightbox'), alt: el.getAttribute('data-lightbox-alt') || '' };
    });
  }
  buildLightboxList();

  function updateLightboxUI() {
    if (lightboxCount) {
      lightboxCount.textContent = lightboxItems.length
        ? (lightboxIndex + 1) + ' / ' + lightboxItems.length
        : '';
    }
    if (lightboxPrev) lightboxPrev.disabled = lightboxItems.length <= 1;
    if (lightboxNext) lightboxNext.disabled = lightboxItems.length <= 1;
  }

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lastFocus = document.activeElement;
    lightboxIndex = lightboxItems.findIndex(function (item) { return item.src === src; });
    if (lightboxIndex < 0) lightboxIndex = 0;
    var item = lightboxItems[lightboxIndex] || { src: src, alt: alt || '' };
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    if (lightboxCap) lightboxCap.textContent = item.alt;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    body.classList.add('is-locked');
    updateLightboxUI();
    if (lightboxClose) lightboxClose.focus();
    // trap focus inside lightbox
    trapFocus(lightbox);
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-locked');
    if (lightboxImg) lightboxImg.src = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lightboxIndex = -1;
  }

  function goLightbox(step) {
    if (!lightboxItems.length) return;
    lightboxIndex = (lightboxIndex + step + lightboxItems.length) % lightboxItems.length;
    var item = lightboxItems[lightboxIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    if (lightboxCap) lightboxCap.textContent = item.alt;
    updateLightboxUI();
    lightboxImg.focus();
  }

  // Focus trap: cycle Tab within the lightbox (close → prev → next → close…)
  function trapFocus(el) {
    var focusables = Array.prototype.slice.call(el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-"])'
    ));
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    function handler(e) {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    el._focusTrapHandler = handler;
    el.addEventListener('keydown', handler);
  }
  function untrapFocus(el) {
    if (el && el._focusTrapHandler) {
      el.removeEventListener('keydown', el._focusTrapHandler);
      el._focusTrapHandler = null;
    }
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]')).forEach(function (el) {
    el.addEventListener('click', function () {
      openLightbox(el.getAttribute('data-lightbox'), el.getAttribute('data-lightbox-alt') || '');
    });
  });
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', function () { goLightbox(-1); });
  if (lightboxNext) lightboxNext.addEventListener('click', function () { goLightbox(1); });
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goLightbox(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goLightbox(1); }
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
