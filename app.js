(() => {
  const params = new URLSearchParams(window.location.search);
  const screenshotMode = params.get('screenshot') === '1';
  const forcedStep = params.has('step')
    ? Math.max(0, Math.min(3, parseInt(params.get('step'), 10) || 0))
    : null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (screenshotMode) {
    document.body.classList.add('screenshot-mode');
  }

  // Deferred Step 1–3 image hydration so Step 0 renders fast first
  let deferredHydrated = false;
  const hydrateDeferredScenes = () => {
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
    hydrateDeferredScenes();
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

    // Orbiting spark canvas inside preloader ring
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
      hydrateDeferredScenes();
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

        // Shed 2 glowing amber embers from the orbiting flame head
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

        // Orbiting bright spark head halo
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
  // DISCRETE 4-STEP CINEMA CONTROLLER
  // ============================================================
  const header = document.getElementById('siteHeader');
  const theater = document.getElementById('ceremony');
  const scenes = Array.from(document.querySelectorAll('.step-scene'));
  const stepTabs = Array.from(document.querySelectorAll('[data-step-btn]'));
  const btnPrev = document.getElementById('stepPrev');
  const btnNext = document.getElementById('stepNext');
  const flashEl = document.getElementById('transitionFlash');

  const MAX_STEP = scenes.length - 1;
  const STEP_DURATION_MS = 820;
  const WHEEL_LOCK_MS = 880;
  const WHEEL_IDLE_MS = 140;

  let currentStep = 0;
  let stepLocked = false;
  let lockTimer = null;
  let wheelIdleTimer = null;
  let wheelSettled = true;
  let exitTimers = [];
  let flashAnim = null;

  let emitEmberBurst = () => {};

  const syncControls = (idx) => {
    stepTabs.forEach((tab, i) => {
      const active = i === idx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (btnPrev) btnPrev.disabled = idx === 0;
    if (btnNext) btnNext.textContent = idx === MAX_STEP ? 'К расчёту ↓' : 'Далее →';
  };

  const setInstantStep = (idx) => {
    exitTimers.forEach(clearTimeout);
    exitTimers = [];
    currentStep = Math.max(0, Math.min(MAX_STEP, idx));
    if (currentStep > 0) hydrateDeferredScenes();
    scenes.forEach((scene, i) => {
      const active = i === currentStep;
      scene.classList.remove('is-exiting');
      scene.classList.toggle('is-active', active);
      scene.setAttribute('aria-hidden', String(!active));
    });
    syncControls(currentStep);
  };

  const playTransitionFlash = () => {
    if (!flashEl || reducedMotion || screenshotMode) return;
    if (flashAnim) flashAnim.cancel();
    flashAnim = flashEl.animate(
      [
        { opacity: 0 },
        { opacity: 0.42, offset: 0.28 },
        { opacity: 0 },
      ],
      { duration: STEP_DURATION_MS, easing: 'ease-out', fill: 'none' }
    );
  };

  const goToStep = (nextIdx, fromWheel = false) => {
    const target = Math.max(0, Math.min(MAX_STEP, nextIdx));
    if (target === currentStep) return;
    if (fromWheel && (stepLocked || !wheelSettled)) return;
    if (!fromWheel && stepLocked) return;

    hydrateDeferredScenes();

    const outgoing = scenes[currentStep];
    const incoming = scenes[target];

    stepLocked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      stepLocked = false;
    }, WHEEL_LOCK_MS);

    if (fromWheel) {
      wheelSettled = false;
    }

    outgoing.classList.remove('is-active');
    outgoing.classList.add('is-exiting');
    outgoing.setAttribute('aria-hidden', 'true');

    incoming.classList.remove('is-exiting');
    incoming.classList.add('is-active');
    incoming.setAttribute('aria-hidden', 'false');

    const cleanupTimer = setTimeout(() => {
      outgoing.classList.remove('is-exiting');
    }, STEP_DURATION_MS + 40);
    exitTimers.push(cleanupTimer);

    currentStep = target;
    syncControls(currentStep);
    playTransitionFlash();
    emitEmberBurst();
  };

  const updateHeader = () => {
    header?.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  if (forcedStep !== null || screenshotMode) {
    hydrateDeferredScenes();
    setInstantStep(forcedStep ?? 0);
    document.body.id = 'screenshot-ready';
  } else {
    setInstantStep(0);
  }

  stepTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = parseInt(tab.dataset.stepBtn || '0', 10);
      goToStep(idx, false);
    });
  });

  btnPrev?.addEventListener('click', () => goToStep(currentStep - 1, false));
  btnNext?.addEventListener('click', () => {
    if (currentStep < MAX_STEP) {
      goToStep(currentStep + 1, false);
    } else {
      document.getElementById('formats')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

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
        const dy = e.deltaY;
        const y = window.scrollY;

        if (dy > 16 && y <= 8 && currentStep < MAX_STEP) {
          e.preventDefault();
          goToStep(currentStep + 1, true);
        } else if (dy < -16 && y <= 2 && currentStep > 0) {
          e.preventDefault();
          goToStep(currentStep - 1, true);
        }
      },
      { passive: false }
    );

    let touchStartY = null;
    theater?.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    theater?.addEventListener(
      'touchend',
      (e) => {
        if (touchStartY === null || !e.changedTouches.length) return;
        const delta = touchStartY - e.changedTouches[0].clientY;
        touchStartY = null;
        if (Math.abs(delta) < 44) return;
        if (window.scrollY > 8) return;
        if (delta > 0 && currentStep < MAX_STEP) {
          goToStep(currentStep + 1, false);
        } else if (delta < 0 && currentStep > 0) {
          goToStep(currentStep - 1, false);
        }
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (window.scrollY > 20) return;
      if (document.querySelector('dialog[open]')) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') {
        if (currentStep < MAX_STEP) {
          e.preventDefault();
          goToStep(currentStep + 1, false);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        if (currentStep > 0) {
          e.preventDefault();
          goToStep(currentStep - 1, false);
        }
      }
    });
  }

  document.querySelectorAll('a[href="#gallery"], a[href="#formats"], a[href="#safety"]').forEach((link) => {
    link.addEventListener('click', () => {
      if (currentStep !== MAX_STEP) setInstantStep(MAX_STEP);
    });
  });

  // Ambient & transition-burst ember canvas (zero pointermove!)
  const emberCanvas = document.getElementById('emberCanvas');
  if (emberCanvas && !reducedMotion && !screenshotMode) {
    const ctx = emberCanvas.getContext('2d');
    let w = 0;
    let h = 0;
    const AMBIENT_COUNT = 54;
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
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.35 + Math.random() * 0.95),
      r: 0.9 + Math.random() * 2.1,
      a: 0.25 + Math.random() * 0.45,
      color: Math.random() > 0.35 ? '230, 178, 96' : '232, 118, 52',
    });

    resize();
    for (let i = 0; i < AMBIENT_COUNT; i++) pts.push(spawnAmbient(true));
    window.addEventListener('resize', resize);

    emitEmberBurst = () => {
      const cx = w * 0.58;
      const cy = h * 0.5;
      for (let i = 0; i < 42; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 5.2;
        burstPts.push({
          x: cx + (Math.random() - 0.5) * w * 0.22,
          y: cy + (Math.random() - 0.5) * h * 0.18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          r: 1.2 + Math.random() * 2.8,
          life: 1.0,
          decay: 0.016 + Math.random() * 0.018,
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
        b.vx *= 0.982;
        b.vy *= 0.982;
        b.life -= b.decay;
        if (b.life <= 0) {
          burstPts.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${b.color}, ${(b.life * 0.9).toFixed(3)})`;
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

  // Reveal on scroll for lower sections
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion && !screenshotMode) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in-view'));
  }

  // Mobile menu
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  menuToggle?.addEventListener('click', () => {
    const isOpen = !mobileDrawer.hidden;
    mobileDrawer.hidden = isOpen;
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
  });
  mobileDrawer?.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => {
      mobileDrawer.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Calculator
  const PRICES = {
    chamber: { name: 'Chamber Ceremony', direct: 65000, agency: 75000, directNote: '1 артист + техник, прямая цена без посредников', agencyNote: 'Включает комиссию агентства 15% (11 250 ₽)', isFrom: false },
    pyro: { name: 'Pyro Climax', direct: 140000, agency: 160000, directNote: 'Включает работу огнемётчика и пиротехника', agencyNote: 'Включает комиссию агентства 15% (24 000 ₽)', isFrom: false },
    estate: { name: 'Fire Opera · Estate', direct: 240000, agency: 260000, directNote: 'Индивидуальная смета под резиденцию до 450 000+ ₽', agencyNote: 'Комиссия агентства от 39 000 ₽ (15%)', isFrom: true },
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
    summaryDetail.textContent = `${baseInfo.name} · ${mode === 'direct' ? 'прямой заказ' : 'партнёрский прайс с 15%'}${addons.length ? ` · +${addons.length} мод.` : ''}`;
    updateBriefText();
  };

  const bookingDialog = document.getElementById('bookingDialog');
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
