(() => {
  const params = new URLSearchParams(window.location.search);
  const screenshotMode = params.get('screenshot') === '1';
  const rawStep = params.has('slide') ? params.get('slide') : params.get('step');
  const forcedSlide = rawStep !== null ? Math.max(0, Math.min(7, parseInt(rawStep, 10) || 0)) : null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (screenshotMode) {
    document.body.classList.add('screenshot-mode');
  }

  // Deferred Slides 1–7 image hydration so Slide 0 loads ultra-fast first
  let deferredHydrated = false;
  const hydrateDeferredAssets = () => {
    if (deferredHydrated) return;
    deferredHydrated = true;
    document.querySelectorAll('img[data-defer-src]').forEach((img) => {
      const targetSrc = img.dataset.deferSrc;
      if (targetSrc) {
        img.src = targetSrc;
        img.removeAttribute('data-defer-src');
      }
    });
  };

  // ============================================================
  // FIERY ORBITING-SPARK LOGO PRELOADER
  // ============================================================
  const preloader = document.getElementById('firePreloader');
  const preloaderArc = document.getElementById('preloaderArc');
  const preloaderCanvas = document.getElementById('preloaderSparks');

  const hidePreloaderInstant = () => {
    if (preloader) preloader.hidden = true;
    hydrateDeferredAssets();
  };

  if (screenshotMode || reducedMotion || !preloader) {
    hidePreloaderInstant();
  } else {
    const startTs = performance.now();
    const MIN_SWEEP_MS = 850;
    const MAX_WAIT_MS = 2800;
    const ARC_CIRCUMFERENCE = 490;

    const criticalImgs = Array.from(document.querySelectorAll('img[data-step0-asset]'));
    let loadedCount = 0;
    let finished = false;
    let displayPct = 14;
    let targetPct = 18;
    let preloaderRaf = null;

    const updateTargetPct = () => {
      const ratio = criticalImgs.length ? loadedCount / criticalImgs.length : 1;
      targetPct = Math.max(targetPct, 18 + ratio * 82);
    };

    criticalImgs.forEach((img) => {
      if (img.complete) {
        loadedCount += 1;
      } else {
        const done = () => {
          loadedCount += 1;
          updateTargetPct();
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }
    });
    updateTargetPct();

    const pCtx = preloaderCanvas ? preloaderCanvas.getContext('2d') : null;
    const sparks = [];
    let angle = -Math.PI / 2;
    const cx = 130;
    const cy = 130;
    const orbitR = 78;

    const closePreloader = () => {
      if (finished) return;
      finished = true;
      targetPct = 100;
      document.documentElement.style.setProperty('--load-pct', '100%');
      if (preloaderArc) preloaderArc.style.strokeDashoffset = '0';
      preloader.classList.add('is-done');
      hydrateDeferredAssets();
      setTimeout(() => {
        if (preloaderRaf) cancelAnimationFrame(preloaderRaf);
        preloader.hidden = true;
      }, 500);
    };

    const tickPreloader = (now) => {
      const elapsed = now - startTs;
      const timeFloor = Math.min(96, 18 + (elapsed / MIN_SWEEP_MS) * 78);
      const goal = loadedCount >= criticalImgs.length ? 100 : Math.min(92, Math.max(targetPct, timeFloor));
      displayPct += (goal - displayPct) * 0.14;

      document.documentElement.style.setProperty('--load-pct', `${Math.min(100, displayPct).toFixed(1)}%`);
      if (preloaderArc) {
        const offset = ARC_CIRCUMFERENCE * (1 - Math.min(1, displayPct / 100) * 0.88);
        preloaderArc.style.strokeDashoffset = offset.toFixed(1);
      }

      if (pCtx) {
        pCtx.clearRect(0, 0, 260, 260);
        angle += 0.048;
        const hx = cx + Math.cos(angle) * orbitR;
        const hy = cy + Math.sin(angle) * orbitR;

        for (let k = 0; k < 2; k++) {
          if (sparks.length < 34) {
            sparks.push({
              x: hx + (Math.random() - 0.5) * 4,
              y: hy + (Math.random() - 0.5) * 4,
              vx: (Math.random() - 0.5) * 0.9 - Math.sin(angle) * 0.35,
              vy: -0.4 - Math.random() * 1.15,
              r: 1 + Math.random() * 2.1,
              life: 1,
              decay: 0.024 + Math.random() * 0.022,
              gold: Math.random() > 0.35,
            });
          }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life -= s.decay;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          pCtx.beginPath();
          pCtx.fillStyle = s.gold
            ? `rgba(247, 206, 114, ${(s.life * 0.9).toFixed(3)})`
            : `rgba(229, 118, 52, ${(s.life * 0.85).toFixed(3)})`;
          pCtx.arc(s.x, s.y, s.r * (0.45 + s.life * 0.55), 0, Math.PI * 2);
          pCtx.fill();
        }

        const grad = pCtx.createRadialGradient(hx, hy, 0, hx, hy, 14);
        grad.addColorStop(0, 'rgba(255, 244, 204, 0.98)');
        grad.addColorStop(0.35, 'rgba(235, 166, 72, 0.72)');
        grad.addColorStop(1, 'rgba(217, 102, 36, 0)');
        pCtx.beginPath();
        pCtx.fillStyle = grad;
        pCtx.arc(hx, hy, 14, 0, Math.PI * 2);
        pCtx.fill();
      }

      if (!finished && ((loadedCount >= criticalImgs.length && elapsed >= MIN_SWEEP_MS) || elapsed >= MAX_WAIT_MS)) {
        closePreloader();
      }
      if (!preloader.hidden) {
        preloaderRaf = requestAnimationFrame(tickPreloader);
      }
    };

    preloaderRaf = requestAnimationFrame(tickPreloader);
  }

  // ============================================================
  // UNIFIED 8-SLIDE HORIZONTAL MORPHING CINEMA CONTROLLER
  // ============================================================
  const header = document.getElementById('siteHeader');
  const stage = document.getElementById('deckStage');
  const slides = Array.from(document.querySelectorAll('.deck-slide'));
  const deckTabs = Array.from(document.querySelectorAll('[data-slide-btn]'));
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
  const drawerButtons = Array.from(document.querySelectorAll('#mobileDrawer [data-goto-slide]'));
  const btnPrev = document.getElementById('deckPrev');
  const btnNext = document.getElementById('deckNext');
  const flashEl = document.getElementById('transitionFlash');
  const bookingDialog = document.getElementById('bookingDialog');

  const MAX_SLIDE = slides.length - 1;
  const SLIDE_DUR_MS = 760;
  const WHEEL_LOCK_MS = 760;
  const WHEEL_REVERSE_MS = 260;
  const WHEEL_IDLE_MS = 130;

  let currentSlide = 0;
  let lastTransitionAt = 0;
  let lastWheelDir = 0;
  let wheelLocked = false;
  let wheelLockTimer = null;
  let wheelIdleTimer = null;
  let wheelSettled = true;
  let cleanupTimers = [];
  let flashAnim = null;

  let emitEmberSweep = () => {};

  const clearSlideClasses = (el) => {
    el.classList.remove('is-active', 'is-exiting-next', 'is-exiting-prev', 'is-entering-next', 'is-entering-prev');
  };

  const syncControls = (idx) => {
    // Bottom 8-tab bar
    deckTabs.forEach((tab, i) => {
      const active = i === idx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      if (active && typeof tab.scrollIntoView === 'function') {
        tab.scrollIntoView({ behavior: screenshotMode ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    });

    // Top duplicated navigation highlight
    navLinks.forEach((btn) => {
      const grp = btn.dataset.navGroup;
      const active = grp === 'ceremony' ? idx <= 3 : Number(grp) === idx;
      btn.classList.toggle('is-active', active);
    });

    // Mobile drawer highlight
    drawerButtons.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.gotoSlide) === idx);
    });

    // Header solidness on content panels
    header?.classList.toggle('is-panel', idx === 4 || idx === 5 || idx === 7);

    // Bottom arrows & right CTA
    if (btnPrev) btnPrev.disabled = idx === 0;
    if (btnNext) btnNext.textContent = idx === MAX_SLIDE ? 'Забронировать →' : 'Далее →';
  };

  const setInstantSlide = (idx) => {
    cleanupTimers.forEach(clearTimeout);
    cleanupTimers = [];
    currentSlide = Math.max(0, Math.min(MAX_SLIDE, idx));
    if (currentSlide > 0) hydrateDeferredAssets();
    slides.forEach((slide, i) => {
      clearSlideClasses(slide);
      const active = i === currentSlide;
      if (active) slide.classList.add('is-active');
      slide.setAttribute('aria-hidden', String(!active));
      const scroller = slide.querySelector('.slide-scroll');
      if (scroller && active) scroller.scrollTop = 0;
    });
    syncControls(currentSlide);
  };

  const playTransitionFlash = () => {
    if (!flashEl || reducedMotion || screenshotMode) return;
    if (flashAnim) flashAnim.cancel();
    flashAnim = flashEl.animate(
      [
        { opacity: 0 },
        { opacity: 0.36, offset: 0.3 },
        { opacity: 0 },
      ],
      { duration: SLIDE_DUR_MS, easing: 'ease-out', fill: 'none' }
    );
  };

  const goToSlide = (nextIdx, fromWheel = false) => {
    const target = Math.max(0, Math.min(MAX_SLIDE, nextIdx));
    if (target === currentSlide) return;

    const dir = target > currentSlide ? 1 : -1;
    const now = performance.now();

    if (fromWheel) {
      const reversed = lastWheelDir !== 0 && dir !== lastWheelDir;
      const elapsed = now - lastTransitionAt;
      if (reversed) {
        if (elapsed < WHEEL_REVERSE_MS) return;
      } else {
        if (wheelLocked || !wheelSettled) return;
      }
      lastWheelDir = dir;
      wheelLocked = true;
      wheelSettled = false;
      clearTimeout(wheelLockTimer);
      wheelLockTimer = setTimeout(() => {
        wheelLocked = false;
      }, WHEEL_LOCK_MS);
    }

    lastTransitionAt = now;
    hydrateDeferredAssets();

    // Cancel stale timers and clean any non-participating slides so reversal NEVER sticks!
    cleanupTimers.forEach(clearTimeout);
    cleanupTimers = [];

    const outgoing = slides[currentSlide];
    const incoming = slides[target];

    slides.forEach((s) => {
      if (s !== outgoing && s !== incoming) {
        clearSlideClasses(s);
        s.setAttribute('aria-hidden', 'true');
      }
    });

    // Reset incoming scroll to top before morphing in
    const inScroller = incoming.querySelector('.slide-scroll');
    if (inScroller) inScroller.scrollTop = 0;

    // Position incoming off-axis (no transition), force reflow, then animate cleanly to center
    clearSlideClasses(incoming);
    incoming.classList.add(dir > 0 ? 'is-entering-next' : 'is-entering-prev');
    incoming.setAttribute('aria-hidden', 'false');
    void incoming.offsetWidth;

    clearSlideClasses(outgoing);
    outgoing.classList.add(dir > 0 ? 'is-exiting-next' : 'is-exiting-prev');
    outgoing.setAttribute('aria-hidden', 'true');

    incoming.classList.remove('is-entering-next', 'is-entering-prev');
    incoming.classList.add('is-active');

    const cleanupTimer = setTimeout(() => {
      outgoing.classList.remove('is-exiting-next', 'is-exiting-prev');
    }, SLIDE_DUR_MS + 60);
    cleanupTimers.push(cleanupTimer);

    currentSlide = target;
    syncControls(currentSlide);
    playTransitionFlash();
    emitEmberSweep(dir);
  };

  // Initialize starting slide
  if (forcedSlide !== null || screenshotMode) {
    hydrateDeferredAssets();
    setInstantSlide(forcedSlide ?? 0);
    document.body.id = 'screenshot-ready';
  } else {
    setInstantSlide(0);
  }

  // Click bindings (NEVER blocked by wheel lock!)
  deckTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      goToSlide(parseInt(tab.dataset.slideBtn || '0', 10), false);
    });
  });

  document.querySelectorAll('[data-goto-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.gotoSlide || '0', 10);
      goToSlide(idx, false);
    });
  });

  btnPrev?.addEventListener('click', () => goToSlide(currentSlide - 1, false));
  btnNext?.addEventListener('click', () => {
    if (currentSlide < MAX_SLIDE) {
      goToSlide(currentSlide + 1, false);
    } else {
      updateBriefText();
      bookingDialog?.showModal();
    }
  });

  // Bidirectional Wheel + Trackpad (supports BOTH deltaY & horizontal deltaX!)
  if (!reducedMotion && !screenshotMode) {
    window.addEventListener(
      'wheel',
      (e) => {
        clearTimeout(wheelIdleTimer);
        wheelIdleTimer = setTimeout(() => {
          wheelSettled = true;
        }, WHEEL_IDLE_MS);

        if (preloader && !preloader.hidden) {
          e.preventDefault();
          return;
        }
        if (document.querySelector('dialog[open]')) return;

        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        const useHoriz = absX > absY;
        const delta = useHoriz ? e.deltaX : e.deltaY;
        if (Math.abs(delta) < 12) return;

        // Allow internal scroll inside Slides 4, 5, 7 ONLY when vertically scrolling & not at edge
        const scroller = slides[currentSlide].querySelector('.slide-scroll');
        if (scroller && !useHoriz && scroller.scrollHeight > scroller.clientHeight + 4) {
          const atTop = scroller.scrollTop <= 3;
          const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 3;
          if ((delta > 0 && !atBottom) || (delta < 0 && !atTop)) {
            return;
          }
        }

        e.preventDefault();
        goToSlide(currentSlide + (delta > 0 ? 1 : -1), true);
      },
      { passive: false }
    );

    // Touch swipe (Left/Right primary, Up/Down fallback at scroll edges)
    let touchStartX = null;
    let touchStartY = null;
    stage?.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );
    stage?.addEventListener(
      'touchend',
      (e) => {
        if (touchStartX === null || touchStartY === null || !e.changedTouches.length) return;
        const dx = touchStartX - e.changedTouches[0].clientX;
        const dy = touchStartY - e.changedTouches[0].clientY;
        touchStartX = null;
        touchStartY = null;

        if (document.querySelector('dialog[open]')) return;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.1) {
          goToSlide(currentSlide + (dx > 0 ? 1 : -1), false);
          return;
        }
        const scroller = slides[currentSlide].querySelector('.slide-scroll');
        if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) {
          const atTop = scroller.scrollTop <= 3;
          const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 3;
          if ((dy > 0 && !atBottom) || (dy < 0 && !atTop)) return;
        }
        if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.2) {
          goToSlide(currentSlide + (dy > 0 ? 1 : -1), false);
        }
      },
      { passive: true }
    );

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goToSlide(currentSlide + 1, false);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(currentSlide - 1, false);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0, false);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(MAX_SLIDE, false);
      }
    });
  }

  // Ambient & directional ember sweep canvas (zero pointermove!)
  const emberCanvas = document.getElementById('emberCanvas');
  if (emberCanvas && !reducedMotion && !screenshotMode) {
    const ctx = emberCanvas.getContext('2d');
    let w = 0;
    let h = 0;
    const AMBIENT_COUNT = 46;
    const pts = [];
    const burstPts = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = emberCanvas.clientWidth;
      h = emberCanvas.clientHeight;
      emberCanvas.width = w * dpr;
      emberCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnAmbient = (randY = false) => ({
      x: Math.random() * w,
      y: randY ? Math.random() * h : h + 16,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.3 + Math.random() * 0.85),
      r: 0.85 + Math.random() * 1.9,
      a: 0.22 + Math.random() * 0.4,
      color: Math.random() > 0.35 ? '230, 178, 96' : '232, 118, 52',
    });

    resize();
    for (let i = 0; i < AMBIENT_COUNT; i++) pts.push(spawnAmbient(true));
    window.addEventListener('resize', resize);

    emitEmberSweep = (dir = 1) => {
      const startX = dir > 0 ? w * 0.82 : w * 0.18;
      for (let i = 0; i < 38; i++) {
        burstPts.push({
          x: startX + (Math.random() - 0.5) * w * 0.24,
          y: Math.random() * h,
          vx: -dir * (3.2 + Math.random() * 6.5),
          vy: (Math.random() - 0.5) * 1.8 - 0.6,
          r: 1.1 + Math.random() * 2.5,
          life: 1.0,
          decay: 0.018 + Math.random() * 0.02,
          color: Math.random() > 0.3 ? '246, 194, 102' : '240, 122, 48',
        });
      }
    };

    let rafId;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -20 || p.x < -20 || p.x > w + 20) {
          pts[i] = spawnAmbient(false);
          continue;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color}, ${p.a.toFixed(3)})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = burstPts.length - 1; i >= 0; i--) {
        const b = burstPts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.975;
        b.vy *= 0.982;
        b.life -= b.decay;
        if (b.life <= 0) {
          burstPts.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${b.color}, ${(b.life * 0.88).toFixed(3)})`;
        ctx.arc(b.x, b.y, b.r * (0.55 + b.life * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };
    tick();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(rafId);
      else tick();
    });
  }

  // Mobile menu
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  menuToggle?.addEventListener('click', () => {
    const isOpen = !mobileDrawer.hidden;
    mobileDrawer.hidden = isOpen;
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
  });
  mobileDrawer?.querySelectorAll('button').forEach((el) => {
    el.addEventListener('click', () => {
      mobileDrawer.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Calculator
  const PRICES = {
    chamber: { name: 'Chamber Ceremony', direct: 65000, agency: 75000, directNote: '1 артист + техник, прямая цена без посредников', agencyNote: 'Комиссия агентства 15% (11 250 ₽) включена', isFrom: false },
    pyro: { name: 'Pyro Climax', direct: 140000, agency: 160000, directNote: 'Включает работу огнемётчика и пиротехника', agencyNote: 'Комиссия агентства 15% (24 000 ₽) включена', isFrom: false },
    estate: { name: 'Fire Opera · Estate', direct: 240000, agency: 260000, directNote: 'Смета под резиденцию до 450 000+ ₽', agencyNote: 'Комиссия агентства от 39 000 ₽ (15%)', isFrom: true },
  };
  const fmt = (n) => `${n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} ₽`;
  const summaryTotal = document.getElementById('summaryTotal');
  const summaryDetail = document.getElementById('summaryDetail');
  const tierCards = document.querySelectorAll('.tier-card');
  const modeInputs = document.querySelectorAll('input[name="priceMode"]');
  const addonInputs = document.querySelectorAll('input[name="addon"]');

  const getState = () => ({
    mode: document.querySelector('input[name="priceMode"]:checked')?.value || 'direct',
    tier: document.querySelector('input[name="selectedTier"]:checked')?.value || 'pyro',
    addons: Array.from(addonInputs).filter((el) => el.checked),
  });

  const renderCalculator = () => {
    const { mode, tier, addons } = getState();
    tierCards.forEach((card) => {
      const key = card.dataset.tier;
      const info = PRICES[key];
      card.querySelector('[data-price-el]').textContent = `${info.isFrom ? 'от ' : ''}${fmt(info[mode])}`;
      card.querySelector('[data-note-el]').textContent = mode === 'direct' ? info.directNote : info.agencyNote;
      const selected = key === tier;
      card.classList.toggle('selected', selected);
      card.querySelector('[data-indicator]').textContent = selected ? 'Выбрано' : 'Выбрать формат';
    });
    const baseInfo = PRICES[tier];
    let total = baseInfo[mode];
    const hasOpenEnded = baseInfo.isFrom || addons.some((a) => a.value === 'monolith');
    addons.forEach((a) => { total += Number(mode === 'direct' ? a.dataset.costDirect : a.dataset.costAgency); });
    summaryTotal.textContent = `${hasOpenEnded ? 'от ' : ''}${fmt(total)}`;
    summaryDetail.textContent = `${baseInfo.name} · ${mode === 'direct' ? 'прямой заказ' : 'партнёрский прайс 15%'}${addons.length ? ` · +${addons.length} мод.` : ''}`;
    updateBriefText();
  };

  const briefPreview = document.getElementById('briefPreview');
  const inputDate = document.getElementById('inputDate');
  const inputVenue = document.getElementById('inputVenue');
  const inputContact = document.getElementById('inputContact');
  const copyBriefBtn = document.getElementById('copyBriefBtn');

  const updateBriefText = () => {
    const { mode, tier, addons } = getState();
    const baseInfo = PRICES[tier];
    const addonNames = addons.map((a) => a.dataset.label).join(', ');
    const lines = [
      `Заявка с hypnos.show`,
      `Формат: ${baseInfo.name} (${mode === 'direct' ? 'частное событие' : 'агентство, комиссия 15%'})`,
      `Ориентир бюджета: ${summaryTotal.textContent}`,
    ];
    if (addonNames) lines.push(`Доп-модули: ${addonNames}`);
    if (inputDate?.value.trim()) lines.push(`Дата: ${inputDate.value.trim()}`);
    if (inputVenue?.value.trim()) lines.push(`Площадка: ${inputVenue.value.trim()}`);
    if (inputContact?.value.trim()) lines.push(`Контакт: ${inputContact.value.trim()}`);
    if (briefPreview) briefPreview.textContent = lines.join('\n');
  };

  modeInputs.forEach((el) => el.addEventListener('change', renderCalculator));
  tierCards.forEach((card) => {
    card.addEventListener('click', () => {
      const radio = card.querySelector('input[type="radio"]');
      if (radio) { radio.checked = true; renderCalculator(); }
    });
  });
  addonInputs.forEach((el) => el.addEventListener('change', renderCalculator));
  [inputDate, inputVenue, inputContact].forEach((el) => el?.addEventListener('input', updateBriefText));
  document.querySelectorAll('[data-open-booking]').forEach((btn) => btn.addEventListener('click', () => { updateBriefText(); bookingDialog.showModal(); }));
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => btn.addEventListener('click', () => bookingDialog.close()));
  bookingDialog?.addEventListener('click', (e) => { if (e.target === bookingDialog) bookingDialog.close(); });
  copyBriefBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(briefPreview.textContent);
      const old = copyBriefBtn.textContent;
      copyBriefBtn.textContent = 'Скопировано';
      setTimeout(() => { copyBriefBtn.textContent = old; }, 1800);
    } catch { copyBriefBtn.textContent = 'Выделите текст выше'; }
  });

  const lightboxDialog = document.getElementById('lightboxDialog');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lightboxImg.src = btn.dataset.lightboxSrc;
      lightboxImg.alt = btn.dataset.lightboxCaption || '';
      lightboxCaption.textContent = btn.dataset.lightboxCaption || '';
      lightboxDialog.showModal();
    });
  });
  document.querySelectorAll('[data-close-lightbox]').forEach((btn) => btn.addEventListener('click', () => lightboxDialog.close()));
  lightboxDialog?.addEventListener('click', (e) => { if (e.target === lightboxDialog) lightboxDialog.close(); });

  renderCalculator();
})();
