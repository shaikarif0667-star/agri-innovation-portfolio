(() => {
  'use strict';

  const STORAGE_KEY = 'arif_portfolio_v1';
  const WELCOME_DURATION_MS = 6400;

  const SECTIONS = [
    { id: 'innovations', label: 'Innovations', desc: 'Original concepts, prototypes, and builds.' },
    { id: 'patents', label: 'Patents', desc: 'Filed, published, and granted IP records.' },
    { id: 'experience', label: 'Experience', desc: 'Roles, leadership, and career timeline.' },
    { id: 'education', label: 'Education', desc: 'Degrees, coursework, and academic milestones.' },
    { id: 'ongoing', label: 'Ongoing Work', desc: 'Active projects currently in progress.' },
    { id: 'certificates', label: 'Certificates', desc: 'Verified training and credentials.' },
    { id: 'research', label: 'Research', desc: 'Papers, findings, and field studies.' },
    { id: 'skills', label: 'Skills', desc: 'Core technical and domain strengths.' },
    { id: 'contact', label: 'Contact', desc: 'Ways to connect and collaborate.' },
  ];

  const DEFAULT_STATE = {
    theme: 'dark',
    accent: 'gold',
    profile: {
      displayName: 'Your Name',
      brandTitle: "Arif's Portfolio",
      role: 'Your Role / Tagline',
      bio: '',
      link: '',
      photoUrl: '',
    },
    items: [],
    visitors: [],
  };

  let state = loadState();
  let activeSectionId = null;
  let activeAdminTab = 'visitors';
  let currentVisitorName = 'Guest';

  let gateRafId = null;
  let welcomeRafId = null;
  let welcomeTimers = [];
  let welcomeInterval = null;
  let welcomeFinished = false;
  let noticeTimer = null;

  const $ = (id) => document.getElementById(id);

  const el = {
    gateScreen: $('gateScreen'),
    gateCanvas: $('gateCanvas'),
    gateAvatar: $('gateAvatar'),
    gateHeading: $('gateHeading'),
    gateForm: $('gateForm'),
    visitorNameInput: $('visitorNameInput'),
    visitorEmailInput: $('visitorEmailInput'),
    gateError: $('gateError'),

    welcomeScreen: $('welcomeScreen'),
    welcomeCanvas: $('welcomeCanvas'),
    skipWelcomeBtn: $('skipWelcomeBtn'),
    dialSvg: $('dialSvg'),
    progArc: $('progArc'),
    welcomeAvatar: $('welcomeAvatar'),
    welcomeLabel: $('welcomeLabel'),
    welcomePrefix: $('welcomePrefix'),
    welcomeVisitorName: $('welcomeVisitorName'),
    welcomeRule: $('welcomeRule'),
    welcomeBrand: $('welcomeBrand'),
    welcomePhaseText: $('welcomePhaseText'),
    welcomePct: $('welcomePct'),
    welcomeBar: $('welcomeBar'),

    dashboardScreen: $('dashboardScreen'),
    brandHomeBtn: $('brandHomeBtn'),
    footerBrand: $('footerBrand'),
    year: $('year'),
    replayBtn: $('replayBtn'),
    themeBtn: $('themeBtn'),
    adminBtn: $('adminBtn'),
    mainView: $('mainView'),

    adminModal: $('adminModal'),
    closeAdminBtn: $('closeAdminBtn'),
    adminStats: $('adminStats'),
    adminNotice: $('adminNotice'),

    tabVisitors: $('tabVisitors'),
    visitorTotal: $('visitorTotal'),
    clearVisitorsBtn: $('clearVisitorsBtn'),
    visitorTableWrap: $('visitorTableWrap'),

    profileForm: $('profileForm'),
    adminPhotoPreview: $('adminPhotoPreview'),
    photoFileInput: $('photoFileInput'),
    removePhotoBtn: $('removePhotoBtn'),
    photoUrlInput: $('photoUrlInput'),
    pName: $('pName'),
    pBrand: $('pBrand'),
    pRole: $('pRole'),
    pBio: $('pBio'),
    pLink: $('pLink'),

    tabEntries: $('tabEntries'),
    entryForm: $('entryForm'),
    entryFormTitle: $('entryFormTitle'),
    resetEntryBtn: $('resetEntryBtn'),
    entryId: $('entryId'),
    entrySection: $('entrySection'),
    entrySubtitle: $('entrySubtitle'),
    entryTitle: $('entryTitle'),
    entryDesc: $('entryDesc'),
    entryLink: $('entryLink'),
    entryPublished: $('entryPublished'),
    adminEntriesList: $('adminEntriesList'),
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        accent: ['gold', 'emerald', 'ocean'].includes(parsed.accent) ? parsed.accent : 'gold',
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        items: Array.isArray(parsed.items) ? parsed.items : [],
        visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      showNotice('Storage is full. Try a smaller photo image or remove unused entries.', true);
      return false;
    }
  }

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function safeHttpUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    try {
      const url = new URL(raw.trim());
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
      return '';
    } catch {
      return '';
    }
  }

  function safeImageUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    return safeHttpUrl(trimmed);
  }

  function getAccentHex() {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return val || '#e6b86a';
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(230, 184, 106, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function createUserSvg(extraClass = '') {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', `user-icon ${extraClass}`.trim());

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '8');
    circle.setAttribute('r', '4');

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6');

    svg.appendChild(circle);
    svg.appendChild(path);
    return svg;
  }

  function renderAvatarInto(container, photoUrl, sizeClass = '', keepShimmer = false) {
    if (!container) return;
    const shimmer = keepShimmer ? container.querySelector('.shimmer') : null;
    container.replaceChildren();

    const safe = safeImageUrl(photoUrl);
    if (safe) {
      const img = document.createElement('img');
      img.src = safe;
      img.alt = state.profile.displayName || 'Portfolio portrait';
      container.appendChild(img);
    } else {
      container.appendChild(createUserSvg(sizeClass));
    }

    if (keepShimmer) {
      container.appendChild(shimmer || makeEl('span', 'shimmer'));
    }
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso || '';
    }
  }

  function applyThemeAndAccent() {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.accent = state.accent;
    if (el.themeBtn) {
      el.themeBtn.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
    }
    document.querySelectorAll('.swatch[data-color]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color === state.accent);
    });
  }

  function syncBrandTexts() {
    const brand = (state.profile.brandTitle || "Arif's Portfolio").trim();
    document.title = brand;
    if (el.gateHeading) el.gateHeading.textContent = `Welcome to ${brand}`;
    if (el.welcomeBrand) el.welcomeBrand.textContent = `to ${brand}`;
    if (el.brandHomeBtn) el.brandHomeBtn.textContent = brand;
    if (el.footerBrand) el.footerBrand.textContent = brand;
    if (el.year) el.year.textContent = String(new Date().getFullYear());

    renderAvatarInto(el.gateAvatar, state.profile.photoUrl, '');
    renderAvatarInto(el.welcomeAvatar, state.profile.photoUrl, 'lg', true);
  }

  function buildDialTicks() {
    if (!el.dialSvg) return;
    const existing = el.dialSvg.querySelectorAll('.dial-tick');
    if (existing.length) return;
    const ns = 'http://www.w3.org/2000/svg';
    const total = 48;
    for (let i = 0; i < total; i += 1) {
      const major = i % 4 === 0;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('class', 'dial-tick');
      line.setAttribute('x1', '120');
      line.setAttribute('y1', major ? '6' : '11');
      line.setAttribute('x2', '120');
      line.setAttribute('y2', major ? '19' : '16');
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-width', major ? '2' : '1');
      line.setAttribute('stroke-opacity', major ? '0.65' : '0.28');
      line.setAttribute('transform', `rotate(${(360 / total) * i} 120 120)`);
      el.dialSvg.appendChild(line);
    }
  }

  /* ── Canvas Animations ── */
  function stopGateCanvas() {
    if (gateRafId !== null) {
      cancelAnimationFrame(gateRafId);
      gateRafId = null;
    }
  }

  function startGateCanvas() {
    stopGateCanvas();
    const canvas = el.gateCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00018 - Math.random() * 0.0003,
      a: 0.18 + Math.random() * 0.42,
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    function tick() {
      if (!el.gateScreen || el.gateScreen.classList.contains('hidden')) {
        stopGateCanvas();
        return;
      }
      if (canvas.width !== Math.floor(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2))) {
        resize();
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const accent = getAccentHex();
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;

        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(accent, p.a);
        ctx.fill();
      }
      gateRafId = requestAnimationFrame(tick);
    }
    gateRafId = requestAnimationFrame(tick);
  }

  function stopWelcomeCanvas() {
    if (welcomeRafId !== null) {
      cancelAnimationFrame(welcomeRafId);
      welcomeRafId = null;
    }
  }

  function startWelcomeCanvas() {
    stopWelcomeCanvas();
    const canvas = el.welcomeCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nodes = Array.from({ length: 58 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00075,
      vy: (Math.random() - 0.5) * 0.00075,
      r: 1.1 + Math.random() * 2.2,
      a: 0.25 + Math.random() * 0.55,
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    let t = 0;
    function tick() {
      if (!el.welcomeScreen || el.welcomeScreen.classList.contains('hidden')) {
        stopWelcomeCanvas();
        return;
      }
      t += 0.008;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        resize();
      }

      ctx.clearRect(0, 0, w, h);
      const accent = getAccentHex();

      // Moving architectural grid
      const step = 64;
      const offset = (t * 28) % step;
      ctx.strokeStyle = hexToRgba(accent, 0.055);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = offset; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = offset; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Center sweeping light rays
      const cx = w / 2;
      const cy = h / 2;
      const rayLen = Math.max(w, h) * 0.72;
      for (let i = 0; i < 6; i += 1) {
        const angle = t * 0.35 + (i * Math.PI) / 3;
        const grad = ctx.createLinearGradient(
          cx,
          cy,
          cx + Math.cos(angle) * rayLen,
          cy + Math.sin(angle) * rayLen
        );
        grad.addColorStop(0, hexToRgba(accent, 0.14));
        grad.addColorStop(0.5, hexToRgba(accent, 0.03));
        grad.addColorStop(1, hexToRgba(accent, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 28;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * rayLen, cy + Math.sin(angle) * rayLen);
        ctx.stroke();
      }

      // Constellation network
      const pts = nodes.map((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;
        return { x: n.x * w, y: n.y * h, r: n.r, a: n.a };
      });

      const maxDist = Math.min(160, Math.max(95, w * 0.13));
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i += 1) {
        for (let j = i + 1; j < pts.length; j += 1) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            ctx.strokeStyle = hexToRgba(accent, (1 - dist / maxDist) * 0.22);
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }

      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(accent, p.a);
        ctx.fill();
      }

      welcomeRafId = requestAnimationFrame(tick);
    }
    welcomeRafId = requestAnimationFrame(tick);
  }

  /* ── Screen Transitions ── */
  function clearWelcomeTimers() {
    welcomeTimers.forEach((id) => clearTimeout(id));
    welcomeTimers = [];
    if (welcomeInterval !== null) {
      clearInterval(welcomeInterval);
      welcomeInterval = null;
    }
  }

  function renderVisitorNameLetters(name) {
    if (!el.welcomeVisitorName) return;
    el.welcomeVisitorName.replaceChildren();
    const chars = Array.from(name || 'Guest');
    const stepDelay = Math.min(0.065, 0.9 / Math.max(chars.length, 1));
    chars.forEach((ch, idx) => {
      const span = makeEl('span', 'char', ch === ' ' ? '\u00A0' : ch);
      span.style.transitionDelay = `${(0.15 + idx * stepDelay).toFixed(3)}s`;
      el.welcomeVisitorName.appendChild(span);
    });
  }

  function startWelcomeSequence(visitorName) {
    clearWelcomeTimers();
    welcomeFinished = false;
    currentVisitorName = visitorName;

    buildDialTicks();
    syncBrandTexts();
    renderVisitorNameLetters(visitorName);

    if (el.welcomeLabel) el.welcomeLabel.textContent = 'Arriving';
    if (el.welcomeBar) el.welcomeBar.style.width = '0%';

    el.welcomeScreen.classList.remove('active', 'phase-2', 'phase-3', 'leaving');
    el.welcomeScreen.classList.remove('hidden');
    startWelcomeCanvas();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.welcomeScreen.classList.add('active');
      });
    });

    const startTime = performance.now();
    welcomeInterval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / WELCOME_DURATION_MS) * 100));
      if (el.welcomeBar) el.welcomeBar.style.width = `${pct}%`;
      if (pct >= 100 && welcomeInterval !== null) {
        clearInterval(welcomeInterval);
        welcomeInterval = null;
      }
    }, 50);

    welcomeTimers.push(
      setTimeout(() => {
        el.welcomeScreen.classList.add('phase-2');
      }, 900)
    );

    welcomeTimers.push(
      setTimeout(() => {
        el.welcomeScreen.classList.add('phase-3');
        if (el.welcomeLabel) el.welcomeLabel.textContent = 'Personalizing your space';
      }, 2400)
    );

    welcomeTimers.push(
      setTimeout(() => {
        if (el.welcomeLabel) el.welcomeLabel.textContent = 'Welcome in';
      }, 4700)
    );

    welcomeTimers.push(
      setTimeout(() => {
        finishWelcome();
      }, WELCOME_DURATION_MS)
    );
  }

  function finishWelcome() {
    if (welcomeFinished) return;
    welcomeFinished = true;
    clearWelcomeTimers();
    if (el.welcomeBar) el.welcomeBar.style.width = '100%';

    el.welcomeScreen.classList.add('leaving');
    setTimeout(() => {
      el.welcomeScreen.classList.add('hidden');
      el.welcomeScreen.classList.remove('active', 'phase-2', 'phase-3', 'leaving');
      stopWelcomeCanvas();
      activeSectionId = null;
      renderDashboard();
      el.dashboardScreen.classList.remove('hidden');
    }, 550);
  }

  function openGate() {
    clearWelcomeTimers();
    stopWelcomeCanvas();
    el.adminModal.classList.add('hidden');
    el.dashboardScreen.classList.add('hidden');
    el.welcomeScreen.classList.add('hidden');
    el.welcomeScreen.classList.remove('active', 'phase-2', 'phase-3', 'leaving');

    if (el.gateError) {
      el.gateError.textContent = '';
      el.gateError.classList.add('hidden');
    }
    el.gateScreen.classList.remove('hidden', 'leaving');
    syncBrandTexts();
    startGateCanvas();
    if (el.visitorNameInput) {
      el.visitorNameInput.value = '';
      el.visitorNameInput.focus();
    }
  }

  /* ── Public Dashboard Rendering ── */
  function getPublishedItems(sectionId) {
    return state.items.filter(
      (item) => item.published && (!sectionId || item.section === sectionId)
    );
  }

  function renderDashboard() {
    if (!el.mainView) return;
    syncBrandTexts();
    el.mainView.replaceChildren();

    if (activeSectionId) {
      renderSectionDetail(activeSectionId);
      return;
    }

    // Hero card with read-only portrait (no Admin controls or private stats on public view)
    const hero = makeEl('section', 'hero');
    const heroCopy = makeEl('div', 'hero-copy');
    heroCopy.appendChild(makeEl('div', 'hero-eyebrow', `Welcome, ${currentVisitorName}`));
    heroCopy.appendChild(makeEl('h1', 'hero-title', state.profile.displayName || 'Your Name'));
    heroCopy.appendChild(makeEl('p', 'hero-role', state.profile.role || 'Your Role / Tagline'));

    if (state.profile.bio && state.profile.bio.trim()) {
      heroCopy.appendChild(makeEl('p', 'hero-bio', state.profile.bio.trim()));
    }

    const safeProfileLink = safeHttpUrl(state.profile.link);
    if (safeProfileLink) {
      const linkBtn = makeEl('a', 'btn btn-primary hero-link', 'Visit Profile Link →');
      linkBtn.href = safeProfileLink;
      linkBtn.target = '_blank';
      linkBtn.rel = 'noopener noreferrer';
      heroCopy.appendChild(linkBtn);
    }

    const portraitCard = makeEl('div', 'portrait-card');
    const portraitFrame = makeEl('div', 'portrait-frame');
    renderAvatarInto(portraitFrame, state.profile.photoUrl, 'lg');
    portraitCard.appendChild(portraitFrame);
    portraitCard.appendChild(makeEl('div', 'portrait-name', state.profile.displayName || 'Your Name'));
    portraitCard.appendChild(makeEl('div', 'portrait-role', state.profile.role || 'Your Role / Tagline'));

    hero.appendChild(heroCopy);
    hero.appendChild(portraitCard);
    el.mainView.appendChild(hero);

    // 9 Section Tiles
    const grid = makeEl('section', 'section-grid');
    SECTIONS.forEach((sec) => {
      const count = getPublishedItems(sec.id).length;
      const tile = makeEl('button', 'section-tile');
      tile.type = 'button';

      const top = makeEl('div', 'tile-top');
      top.appendChild(makeEl('span', 'tile-title', sec.label));
      top.appendChild(
        makeEl('span', 'tile-count', count > 0 ? `${count}` : 'Coming soon')
      );

      tile.appendChild(top);
      tile.appendChild(makeEl('p', 'tile-desc', sec.desc));
      tile.addEventListener('click', () => {
        activeSectionId = sec.id;
        renderDashboard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      grid.appendChild(tile);
    });

    el.mainView.appendChild(grid);
  }

  function renderSectionDetail(sectionId) {
    const sec = SECTIONS.find((s) => s.id === sectionId);
    if (!sec) {
      activeSectionId = null;
      renderDashboard();
      return;
    }

    const head = makeEl('div', 'detail-head');
    const backBtn = makeEl('button', 'btn btn-ghost', '← Back to Dashboard');
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => {
      activeSectionId = null;
      renderDashboard();
    });
    head.appendChild(backBtn);
    head.appendChild(makeEl('h1', 'detail-title', sec.label));
    head.appendChild(makeEl('p', 'muted', sec.desc));
    el.mainView.appendChild(head);

    const items = getPublishedItems(sec.id);
    if (!items.length) {
      const empty = makeEl('div', 'empty-state');
      empty.appendChild(makeEl('h3', '', 'Nothing published here yet'));
      empty.appendChild(makeEl('p', 'muted', `New updates will appear in ${sec.label} soon.`));
      el.mainView.appendChild(empty);
      return;
    }

    const list = makeEl('div', 'entry-grid');
    items.forEach((item) => {
      const card = makeEl('article', 'entry-card');
      if (item.subtitle) card.appendChild(makeEl('div', 'entry-sub', item.subtitle));
      card.appendChild(makeEl('h3', 'entry-title', item.title));
      if (item.desc) card.appendChild(makeEl('p', 'entry-desc', item.desc));
      const url = safeHttpUrl(item.link);
      if (url) {
        const a = makeEl('a', 'entry-link', 'Open Link →');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        card.appendChild(a);
      }
      list.appendChild(card);
    });
    el.mainView.appendChild(list);
  }

  /* ── Admin Studio (Private Stats, Visitors, Profile, Entries) ── */
  function showNotice(msg, isError = false) {
    if (!el.adminNotice) return;
    el.adminNotice.textContent = msg;
    el.adminNotice.classList.remove('hidden', 'error');
    if (isError) el.adminNotice.classList.add('error');
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      el.adminNotice.classList.add('hidden');
    }, 3200);
  }

  function renderAdminStats() {
    if (!el.adminStats) return;
    const published = state.items.filter((i) => i.published).length;
    const drafts = state.items.filter((i) => !i.published).length;
    const activeSections = new Set(state.items.filter((i) => i.published).map((i) => i.section)).size;

    const stats = [
      { label: 'Total published', value: published },
      { label: 'Visitors logged', value: state.visitors.length },
      { label: 'Active sections', value: activeSections },
      { label: 'Total drafts', value: drafts },
    ];

    el.adminStats.replaceChildren();
    stats.forEach((s) => {
      const card = makeEl('div', 'stat-card');
      card.appendChild(makeEl('div', 'stat-val', String(s.value)));
      card.appendChild(makeEl('div', 'stat-label', s.label));
      el.adminStats.appendChild(card);
    });
  }

  function setAdminTab(tab) {
    activeAdminTab = ['visitors', 'profile', 'entries'].includes(tab) ? tab : 'visitors';
    document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeAdminTab);
    });
    if (el.tabVisitors) el.tabVisitors.classList.toggle('hidden', activeAdminTab !== 'visitors');
    if (el.profileForm) el.profileForm.classList.toggle('hidden', activeAdminTab !== 'profile');
    if (el.tabEntries) el.tabEntries.classList.toggle('hidden', activeAdminTab !== 'entries');
  }

  function renderVisitorsTab() {
    if (el.visitorTotal) el.visitorTotal.textContent = String(state.visitors.length);
    if (el.clearVisitorsBtn) {
      el.clearVisitorsBtn.classList.toggle('hidden', state.visitors.length === 0);
    }
    if (!el.visitorTableWrap) return;
    el.visitorTableWrap.replaceChildren();

    if (!state.visitors.length) {
      el.visitorTableWrap.appendChild(makeEl('p', 'muted', 'No visitors logged yet.'));
      return;
    }

    const table = makeEl('table', 'visitor-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Name', 'Email', 'Visited At'].forEach((h) => hr.appendChild(makeEl('th', '', h)));
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    state.visitors.forEach((v) => {
      const tr = document.createElement('tr');
      tr.appendChild(makeEl('td', '', v.name || 'Guest'));
      tr.appendChild(makeEl('td', 'muted', v.email || '—'));
      tr.appendChild(makeEl('td', 'muted', formatDate(v.visitedAt)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    el.visitorTableWrap.appendChild(table);
  }

  function syncProfileForm() {
    if (el.pName) el.pName.value = state.profile.displayName || '';
    if (el.pBrand) el.pBrand.value = state.profile.brandTitle || '';
    if (el.pRole) el.pRole.value = state.profile.role || '';
    if (el.pBio) el.pBio.value = state.profile.bio || '';
    if (el.pLink) el.pLink.value = state.profile.link || '';
    if (el.photoUrlInput) {
      el.photoUrlInput.value = state.profile.photoUrl.startsWith('data:')
        ? ''
        : state.profile.photoUrl || '';
    }
    renderAvatarInto(el.adminPhotoPreview, state.profile.photoUrl, '');
    if (el.removePhotoBtn) {
      el.removePhotoBtn.classList.toggle('hidden', !state.profile.photoUrl);
    }
  }

  function ensureSectionOptions() {
    if (!el.entrySection || el.entrySection.options.length > 0) return;
    SECTIONS.forEach((s) => {
      const opt = makeEl('option', '', s.label);
      opt.value = s.id;
      el.entrySection.appendChild(opt);
    });
  }

  function resetEntryForm() {
    if (!el.entryForm) return;
    el.entryForm.reset();
    if (el.entryId) el.entryId.value = '';
    if (el.entryPublished) el.entryPublished.checked = true;
    if (el.entryFormTitle) el.entryFormTitle.textContent = 'Add new entry';
  }

  function renderEntriesList() {
    if (!el.adminEntriesList) return;
    el.adminEntriesList.replaceChildren();

    if (!state.items.length) {
      el.adminEntriesList.appendChild(makeEl('p', 'muted', 'No entries yet. Add your first item above.'));
      return;
    }

    state.items.forEach((item) => {
      const sec = SECTIONS.find((s) => s.id === item.section);
      const row = makeEl('div', 'entry-row');
      const info = makeEl('div', 'entry-meta');
      const badge = makeEl(
        'span',
        `badge ${item.published ? 'badge-pub' : 'badge-draft'}`,
        item.published ? 'Published' : 'Draft'
      );
      info.appendChild(makeEl('strong', '', item.title));
      info.appendChild(makeEl('span', 'muted', `${sec ? sec.label : item.section}${item.subtitle ? ` · ${item.subtitle}` : ''}`));
      info.appendChild(badge);

      const actions = makeEl('div', 'entry-actions');
      const editBtn = makeEl('button', 'btn btn-ghost', 'Edit');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => {
        ensureSectionOptions();
        if (el.entryId) el.entryId.value = item.id;
        if (el.entrySection) el.entrySection.value = item.section;
        if (el.entrySubtitle) el.entrySubtitle.value = item.subtitle || '';
        if (el.entryTitle) el.entryTitle.value = item.title || '';
        if (el.entryDesc) el.entryDesc.value = item.desc || '';
        if (el.entryLink) el.entryLink.value = item.link || '';
        if (el.entryPublished) el.entryPublished.checked = Boolean(item.published);
        if (el.entryFormTitle) el.entryFormTitle.textContent = 'Edit entry';
        el.entryTitle?.focus();
      });

      const delBtn = makeEl('button', 'btn btn-danger', 'Delete');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => {
        state.items = state.items.filter((i) => i.id !== item.id);
        saveState();
        renderAdminStats();
        renderEntriesList();
        renderDashboard();
        showNotice('Entry deleted.');
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      row.appendChild(info);
      row.appendChild(actions);
      el.adminEntriesList.appendChild(row);
    });
  }

  function openAdminModal(tab = 'visitors') {
    ensureSectionOptions();
    renderAdminStats();
    renderVisitorsTab();
    syncProfileForm();
    renderEntriesList();
    setAdminTab(tab);
    el.adminModal.classList.remove('hidden');
  }

  function closeAdminModal() {
    el.adminModal.classList.add('hidden');
  }

  /* ── Event Bindings ── */
  function bindEvents() {
    el.gateForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (el.visitorNameInput?.value || '').trim();
      const email = (el.visitorEmailInput?.value || '').trim();

      if (!name) {
        if (el.gateError) {
          el.gateError.textContent = 'Please enter your name to continue.';
          el.gateError.classList.remove('hidden');
        }
        el.visitorNameInput?.focus();
        return;
      }

      if (el.gateError) {
        el.gateError.textContent = '';
        el.gateError.classList.add('hidden');
      }

      state.visitors.unshift({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        name,
        email,
        visitedAt: new Date().toISOString(),
      });
      saveState();

      el.gateScreen.classList.add('leaving');
      setTimeout(() => {
        el.gateScreen.classList.add('hidden');
        el.gateScreen.classList.remove('leaving');
        stopGateCanvas();
        startWelcomeSequence(name);
      }, 450);
    });


    el.brandHomeBtn?.addEventListener('click', () => {
      activeSectionId = null;
      renderDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    el.replayBtn?.addEventListener('click', openGate);

    el.themeBtn?.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyThemeAndAccent();
    });

    document.querySelectorAll('.swatch[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color;
        if (['gold', 'emerald', 'ocean'].includes(color)) {
          state.accent = color;
          saveState();
          applyThemeAndAccent();
        }
      });
    });

    el.adminBtn?.addEventListener('click', () => openAdminModal(activeAdminTab));
    el.closeAdminBtn?.addEventListener('click', closeAdminModal);

    el.adminModal?.addEventListener('click', (e) => {
      if (e.target === el.adminModal) closeAdminModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.adminModal && !el.adminModal.classList.contains('hidden')) {
        closeAdminModal();
      }
    });

    document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setAdminTab(btn.dataset.tab));
    });

    el.clearVisitorsBtn?.addEventListener('click', () => {
      state.visitors = [];
      saveState();
      renderAdminStats();
      renderVisitorsTab();
      showNotice('Visitor log cleared.');
    });

    el.photoFileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showNotice('Please pick an image file (PNG, JPG, WebP, or GIF).', true);
        return;
      }
      if (file.size > 1.5 * 1024 * 1024) {
        showNotice('Image is over 1.5 MB — local browser storage works best with smaller photos.', true);
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (safeImageUrl(result)) {
          state.profile.photoUrl = result;
          saveState();
          syncProfileForm();
          syncBrandTexts();
          renderDashboard();
          showNotice('Profile photo updated.');
        }
      };
      reader.readAsDataURL(file);
    });

    el.removePhotoBtn?.addEventListener('click', () => {
      state.profile.photoUrl = '';
      if (el.photoFileInput) el.photoFileInput.value = '';
      if (el.photoUrlInput) el.photoUrlInput.value = '';
      saveState();
      syncProfileForm();
      syncBrandTexts();
      renderDashboard();
      showNotice('Profile photo removed.');
    });

    el.profileForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.profile.displayName = (el.pName?.value || '').trim() || 'Your Name';
      state.profile.brandTitle = (el.pBrand?.value || '').trim() || "Arif's Portfolio";
      state.profile.role = (el.pRole?.value || '').trim() || 'Your Role / Tagline';
      state.profile.bio = (el.pBio?.value || '').trim();
      state.profile.link = (el.pLink?.value || '').trim();

      const pastedPhoto = (el.photoUrlInput?.value || '').trim();
      if (pastedPhoto) {
        const safe = safeImageUrl(pastedPhoto);
        if (!safe) {
          showNotice('Photo URL must start with https:// or http://', true);
          return;
        }
        state.profile.photoUrl = safe;
      }

      if (saveState()) {
        syncProfileForm();
        syncBrandTexts();
        renderDashboard();
        showNotice('Profile saved.');
      }
    });

    el.resetEntryBtn?.addEventListener('click', resetEntryForm);

    el.entryForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = (el.entryTitle?.value || '').trim();
      const section = el.entrySection?.value || SECTIONS[0].id;
      if (!title) {
        showNotice('Entry title is required.', true);
        el.entryTitle?.focus();
        return;
      }

      const rawLink = (el.entryLink?.value || '').trim();
      if (rawLink && !safeHttpUrl(rawLink)) {
        showNotice('External link must start with https:// or http://', true);
        return;
      }

      const existingId = (el.entryId?.value || '').trim();
      const payload = {
        id: existingId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
        section,
        subtitle: (el.entrySubtitle?.value || '').trim(),
        title,
        desc: (el.entryDesc?.value || '').trim(),
        link: rawLink,
        published: Boolean(el.entryPublished?.checked),
      };

      if (existingId) {
        state.items = state.items.map((item) => (item.id === existingId ? payload : item));
        showNotice('Entry updated.');
      } else {
        state.items.unshift(payload);
        showNotice('Entry added.');
      }

      saveState();
      resetEntryForm();
      renderAdminStats();
      renderEntriesList();
      renderDashboard();
    });
  }

  /* ── Init ── */
  applyThemeAndAccent();
  buildDialTicks();
  syncBrandTexts();
  bindEvents();
  startGateCanvas();
})();
