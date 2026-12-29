/* ============================================================================
   Santhosh Babu — 3D Antigravity Portfolio Interactions
   - Unified requestAnimationFrame loop for spring-damped parallax & 3D tilt
   - 3D projected particle & constellation canvas with antigravity drift
   - Interactive project detail modal + live Railway Acoustic Signal Simulator
   - Accessible mobile menu, sliding nav/filter indicators, copy-to-clipboard
   ============================================================================ */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchLike = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  let motionEnabled = !prefersReducedMotion;

  // Global mouse state (normalized -1 to 1)
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollY = window.scrollY || 0;

  // DOM References
  const siteHeader = document.getElementById('siteHeader');
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  const timelineRailFill = document.getElementById('timelineRailFill');
  const timelineEl = document.querySelector('.timeline');
  const portraitStage = document.getElementById('portraitStage');
  const floatAnchors = Array.from(document.querySelectorAll('.float-anchor'));
  const tiltCards = Array.from(document.querySelectorAll('.tilt-card'));
  const motionToggle = document.getElementById('motionToggle');
  const navLinksWrap = document.getElementById('navLinks');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const navIndicator = document.getElementById('navIndicator');
  const navBurger = document.getElementById('navBurger');
  const mobileMenu = document.getElementById('mobileMenu');
  const toastEl = document.getElementById('toast');

  // --------------------------------------------------------------------------
  // Toast helper
  // --------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  // --------------------------------------------------------------------------
  // Motion Toggle (Antigravity float pause/resume)
  // --------------------------------------------------------------------------
  if (prefersReducedMotion) {
    document.body.classList.add('motion-paused');
    if (motionToggle) motionToggle.setAttribute('aria-pressed', 'true');
  }

  if (motionToggle) {
    motionToggle.addEventListener('click', () => {
      motionEnabled = !motionEnabled;
      document.body.classList.toggle('motion-paused', !motionEnabled);
      motionToggle.setAttribute('aria-pressed', String(!motionEnabled));
      showToast(motionEnabled ? 'Antigravity motion resumed' : 'Antigravity motion paused');
    });
  }

  // --------------------------------------------------------------------------
  // Mobile Menu Toggle
  // --------------------------------------------------------------------------
  function setMobileMenu(open) {
    if (!navBurger || !mobileMenu) return;
    navBurger.setAttribute('aria-expanded', String(open));
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
  }

  if (navBurger && mobileMenu) {
    navBurger.addEventListener('click', () => {
      const expanded = navBurger.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!expanded);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });

    document.addEventListener('click', (e) => {
      if (
        mobileMenu.classList.contains('is-open') &&
        !mobileMenu.contains(e.target) &&
        !navBurger.contains(e.target)
      ) {
        setMobileMenu(false);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Sliding Active Nav Indicator + Scroll Spy
  // --------------------------------------------------------------------------
  function updateNavIndicator(activeLink) {
    if (!navIndicator || !navLinksWrap || !activeLink) return;
    const wrapRect = navLinksWrap.getBoundingClientRect();
    if (wrapRect.width === 0) return;
    const rect = activeLink.getBoundingClientRect();
    navIndicator.style.width = `${rect.width}px`;
    navIndicator.style.transform = `translateX(${rect.left - wrapRect.left}px)`;
    navIndicator.style.opacity = '1';
  }

  const sections = navLinks
    .map((l) => document.getElementById(l.dataset.section))
    .filter(Boolean);

  function syncActiveNav() {
    const marker = scrollY + window.innerHeight * 0.34;
    let current = sections[0];
    for (const sec of sections) {
      if (sec.offsetTop <= marker) current = sec;
    }
    if (!current) return;
    navLinks.forEach((link) => {
      const active = link.dataset.section === current.id;
      link.classList.toggle('is-active', active);
      if (active) updateNavIndicator(link);
    });
  }

  window.addEventListener('resize', () => {
    const active = navLinks.find((l) => l.classList.contains('is-active')) || navLinks[0];
    updateNavIndicator(active);
    updateFilterIndicator();
  });

  // --------------------------------------------------------------------------
  // Scroll Reveals (IntersectionObserver)
  // --------------------------------------------------------------------------
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // --------------------------------------------------------------------------
  // Project Category Filter with Sliding Pill
  // --------------------------------------------------------------------------
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const filterIndicator = document.getElementById('filterIndicator');
  const projectCards = Array.from(document.querySelectorAll('.project-card'));

  function updateFilterIndicator() {
    if (!filterIndicator) return;
    const active = filterBtns.find((b) => b.classList.contains('is-active'));
    if (!active) return;
    filterIndicator.style.width = `${active.offsetWidth}px`;
    filterIndicator.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      updateFilterIndicator();

      projectCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !show);
        if (show) card.classList.add('is-visible');
      });
    });
  });

  // --------------------------------------------------------------------------
  // Interactive 3D Tilt Cards (Spring-Damped)
  // --------------------------------------------------------------------------
  const tiltStates = new Map();
  if (!isTouchLike) {
    tiltCards.forEach((card) => {
      const maxTilt = parseFloat(card.dataset.tiltMax || '8');
      const state = {
        rx: 0, ry: 0, trx: 0, try: 0,
        tz: 0, ttz: 0,
        glareX: 50, glareY: 50,
        layers: Array.from(card.querySelectorAll('.card__layer')),
      };
      tiltStates.set(card, state);

      card.addEventListener('pointerenter', () => {
        card.classList.add('is-hovered');
      });

      card.addEventListener('pointermove', (e) => {
        if (!motionEnabled) return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        state.try = (px - 0.5) * 2 * maxTilt;
        state.trx = -(py - 0.5) * 2 * maxTilt;
        state.ttz = 10;
        state.glareX = px * 100;
        state.glareY = py * 100;
        card.style.setProperty('--glare-x', `${state.glareX}%`);
        card.style.setProperty('--glare-y', `${state.glareY}%`);
      });

      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-hovered');
        state.trx = 0;
        state.try = 0;
        state.ttz = 0;
      });
    });
  }

  // Track mouse for global 3D parallax
  if (!isTouchLike) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  window.addEventListener(
    'scroll',
    () => {
      scrollY = window.scrollY || 0;
      if (siteHeader) siteHeader.classList.toggle('is-scrolled', scrollY > 28);

      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      if (scrollProgressBar) scrollProgressBar.style.width = `${pct}%`;

      if (timelineEl && timelineRailFill) {
        const rect = timelineEl.getBoundingClientRect();
        const progress = (window.innerHeight * 0.7 - rect.top) / (rect.height + 80);
        const clamped = Math.max(0, Math.min(1, progress));
        timelineRailFill.style.height = `${clamped * 100}%`;
      }

      syncActiveNav();
    },
    { passive: true }
  );

  // --------------------------------------------------------------------------
  // Ambient 3D Projected Particle Constellation Canvas (Antigravity Rise)
  // --------------------------------------------------------------------------
  const bgCanvas = document.getElementById('bgCanvas');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  let canvasW = 0;
  let canvasH = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const particleCount = window.innerWidth < 720 ? 28 : 54;
  const particles = Array.from({ length: particleCount }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    z: Math.random() * 1.4 + 0.35,
    vy: Math.random() * 0.00055 + 0.0002,
    r: Math.random() * 2.6 + 1.1,
    phase: Math.random() * Math.PI * 2,
  }));

  function resizeBgCanvas() {
    if (!bgCanvas || !bgCtx) return;
    canvasW = window.innerWidth;
    canvasH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = canvasW * dpr;
    bgCanvas.height = canvasH * dpr;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeBgCanvas();
  window.addEventListener('resize', resizeBgCanvas);

  function drawParticles(time) {
    if (!bgCtx) return;
    bgCtx.clearRect(0, 0, canvasW, canvasH);

    const projected = [];
    for (const p of particles) {
      if (motionEnabled) {
        p.y -= p.vy;
        if (p.y < -1.18) {
          p.y = 1.18;
          p.x = Math.random() * 2 - 1;
        }
      }
      const driftX = motionEnabled ? Math.sin(time * 0.00045 + p.phase) * 0.015 : 0;
      const px = (p.x + driftX - pointer.x * 0.06 / p.z) * (canvasW * 0.55) + canvasW * 0.5;
      const py = (p.y - pointer.y * 0.05 / p.z - (scrollY * 0.00018) / p.z) * (canvasH * 0.55) + canvasH * 0.5;
      const wrappedY = ((py % (canvasH + 80)) + (canvasH + 80)) % (canvasH + 80) - 40;
      const size = p.r / p.z * 1.15;
      const alpha = Math.min(0.85, Math.max(0.18, 0.72 / p.z));
      projected.push({ x: px, y: wrappedY, size, alpha });
    }

    // Subtle crisp white/blue connecting lines
    for (let i = 0; i < projected.length; i++) {
      for (let j = i + 1; j < projected.length; j++) {
        const a = projected[i];
        const b = projected[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 145) {
          const lineAlpha = (1 - dist / 145) * 0.28;
          bgCtx.strokeStyle = `rgba(255, 255, 255, ${lineAlpha.toFixed(3)})`;
          bgCtx.lineWidth = 1;
          bgCtx.beginPath();
          bgCtx.moveTo(a.x, a.y);
          bgCtx.lineTo(b.x, b.y);
          bgCtx.stroke();
        }
      }
    }

    // Draw floating spheres/nodes
    for (const pt of projected) {
      bgCtx.beginPath();
      bgCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      bgCtx.fillStyle = `rgba(176, 214, 255, ${pt.alpha.toFixed(3)})`;
      bgCtx.fill();
      bgCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, pt.alpha + 0.2).toFixed(3)})`;
      bgCtx.lineWidth = 1;
      bgCtx.stroke();
    }
  }

  // --------------------------------------------------------------------------
  // Mini Acoustic Wave Preview Canvas (Featured Project Card)
  // --------------------------------------------------------------------------
  const miniWaveCanvas = document.getElementById('miniWaveCanvas');
  const miniCtx = miniWaveCanvas ? miniWaveCanvas.getContext('2d') : null;

  function sizeCanvasToDisplay(canvas) {
    if (!canvas) return { w: 0, h: 0 };
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(60, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h, ctx };
  }

  function drawMiniWave(time) {
    if (!miniWaveCanvas || !miniCtx) return;
    const { w, h, ctx } = sizeCanvasToDisplay(miniWaveCanvas);
    ctx.clearRect(0, 0, w, h);

    const midY = h / 2;
    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const t = motionEnabled ? time * 0.0028 : 1.2;

    // Raw subtle wave
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.35)';
    ctx.lineWidth = 1.6;
    for (let x = 0; x <= w; x += 3) {
      const nx = x / w;
      const env = Math.sin(nx * Math.PI);
      const y =
        midY +
        (Math.sin(nx * 24 - t * 2.2) * 14 + Math.cos(nx * 46 + t * 3.1) * 7) * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Filtered acoustic envelope with periodic gentle spike
    ctx.beginPath();
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 2.4;
    for (let x = 0; x <= w; x += 2) {
      const nx = x / w;
      const spikePos = (t * 0.14) % 1;
      const d = Math.abs(nx - spikePos);
      const spike = Math.exp(-(d * d) / 0.0022) * 32;
      const y =
        midY +
        Math.sin(nx * 18 - t * 2.6) * (10 + spike) +
        Math.sin(nx * 36 - t * 1.4) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // --------------------------------------------------------------------------
  // Modal Acoustic Simulation Canvas
  // --------------------------------------------------------------------------
  const simCanvas = document.getElementById('simCanvas');
  const simStatus = document.getElementById('simStatus');
  const simStatusText = document.getElementById('simStatusText');
  const simAlertStep = document.getElementById('simAlertStep');
  const simNormalBtn = document.getElementById('simNormalBtn');
  const simDefectBtn = document.getElementById('simDefectBtn');
  let simDefectMode = false;

  function setSimMode(defect) {
    simDefectMode = defect;
    if (simNormalBtn) simNormalBtn.classList.toggle('is-active', !defect);
    if (simDefectBtn) simDefectBtn.classList.toggle('is-active', defect);
    if (simStatus) simStatus.classList.toggle('is-alert', defect);
    if (simAlertStep) simAlertStep.classList.toggle('is-flagged', defect);
    if (simStatusText) {
      simStatusText.textContent = defect
        ? 'Abnormal Vibration Spike Detected'
        : 'Normal Track Acoustics';
    }
  }

  if (simNormalBtn) simNormalBtn.addEventListener('click', () => setSimMode(false));
  if (simDefectBtn) simDefectBtn.addEventListener('click', () => setSimMode(true));

  function drawSimWave(time) {
    if (!simCanvas || simCanvas.closest('[hidden]')) return;
    const { w, h, ctx } = sizeCanvasToDisplay(simCanvas);
    ctx.clearRect(0, 0, w, h);

    const midY = h / 2;
    const threshold = 38;

    // Detection threshold lines
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = simDefectMode ? 'rgba(194, 65, 12, 0.6)' : 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, midY - threshold);
    ctx.lineTo(w, midY - threshold);
    ctx.moveTo(0, midY + threshold);
    ctx.lineTo(w, midY + threshold);
    ctx.stroke();
    ctx.restore();

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = simDefectMode ? '#c2410c' : '#4c5b70';
    ctx.fillText('THRESHOLD', 10, midY - threshold - 6);

    const t = motionEnabled ? time * 0.0036 : 2.1;

    ctx.beginPath();
    ctx.strokeStyle = simDefectMode ? '#c2410c' : '#090d12';
    ctx.lineWidth = 2.4;

    for (let x = 0; x <= w; x += 2) {
      const nx = x / w;
      let amp = Math.sin(nx * 20 - t * 2.4) * 11 + Math.cos(nx * 39 + t * 1.9) * 5;
      if (simDefectMode) {
        const spikeCenter = 0.5 + Math.sin(t * 0.35) * 0.2;
        const d = Math.abs(nx - spikeCenter);
        const burst = Math.exp(-(d * d) / 0.0035) * 48;
        amp += Math.sin(nx * 90 - t * 7.5) * burst;
      }
      const y = midY + amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // --------------------------------------------------------------------------
  // Interactive Project Detail Modal
  // --------------------------------------------------------------------------
  const PROJECT_DATA = {
    'railway-acoustic': {
      badge: 'Academic Flagship · ECE',
      title: 'Railway Track Acoustic System',
      subtitle: 'Real-time sound & vibration monitoring for track fault detection',
      showSim: true,
      body: `
        <p>Designed an acoustic-based railway track monitoring system that analyzes sound and vibration signatures to identify track defects and abnormal operating conditions early.</p>
        <ul>
          <li><strong>Real-Time Acquisition:</strong> Utilizes sensors and signal processing techniques to capture, filter, and examine acoustic data streams continuously.</li>
          <li><strong>Noise Reduction:</strong> Applies filtering strategies to isolate meaningful vibration patterns from ambient rail noise.</li>
          <li><strong>Pattern Analysis:</strong> Flags abnormal spikes to support early fault identification, railway safety, and proactive maintenance efficiency.</li>
        </ul>
      `,
      chips: ['Embedded Systems', 'Signal Processing', 'Sensor Interfacing', 'Data Acquisition', 'Noise Reduction', 'Pattern Analysis'],
    },
    'uiux-practice': {
      badge: 'Design Practice · UI/UX',
      title: 'User-Centered UI/UX & Prototypes',
      subtitle: 'Wireframes, interactive flows, and visual assets grounded in usability',
      showSim: false,
      body: `
        <p>Alongside electronics and communication engineering, I design clear, intuitive interfaces guided by usability principles and structured design thinking.</p>
        <ul>
          <li><strong>Wireframing &amp; Flows:</strong> Translating functional requirements into clean low- and high-fidelity screen architectures.</li>
          <li><strong>Interactive Prototyping:</strong> Building testable flows in <strong>Figma</strong> and <strong>Adobe XD</strong> to validate navigation and user clarity before implementation.</li>
          <li><strong>Visual Editing:</strong> Crafting crisp supporting graphics and layout assets with <strong>Photoshop</strong>.</li>
        </ul>
      `,
      chips: ['Figma', 'Adobe XD', 'Photoshop', 'Wireframing', 'Prototyping', 'Design Thinking', 'Usability Principles'],
    },
    'codealpha-gamedev': {
      badge: 'Internship · Dec 2025 – Jan 2026',
      title: 'Game Development Internship',
      subtitle: 'CodeAlpha — Interactive logic & creative engineering experience',
      showSim: false,
      body: `
        <p>Completed a dedicated game development internship at <strong>CodeAlpha</strong> (December 2025 – January 2026), bridging programming fundamentals with interactive user experience.</p>
        <ul>
          <li>Applied structured programming concepts and analytical problem solving to interactive tasks.</li>
          <li>Reinforced iterative design thinking by pairing functional logic with player-friendly usability.</li>
          <li>Built confidence collaborating under timeline-driven internship milestones.</li>
        </ul>
      `,
      chips: ['CodeAlpha', 'Game Development', 'C / C++', 'Python', 'Problem Solving', 'Interactive Design'],
    },
  };

  const modal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalBadge = document.getElementById('modalBadge');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const modalBody = document.getElementById('modalBody');
  const modalChips = document.getElementById('modalChips');
  const acousticSimPanel = document.getElementById('acousticSimPanel');
  let lastFocusedEl = null;

  function openProjectModal(projectId) {
    const data = PROJECT_DATA[projectId];
    if (!data || !modal) return;
    lastFocusedEl = document.activeElement;
    modalBadge.textContent = data.badge;
    modalTitle.textContent = data.title;
    modalSubtitle.textContent = data.subtitle;
    modalBody.innerHTML = data.body;
    modalChips.innerHTML = data.chips
      .map((chip) => `<span class="tech-chip">${chip}</span>`)
      .join('');
    acousticSimPanel.hidden = !data.showSim;
    if (data.showSim) setSimMode(false);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') lastFocusedEl.focus();
  }

  projectCards.forEach((card) => {
    card.addEventListener('click', () => openProjectModal(card.dataset.projectId));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProjectModal(card.dataset.projectId);
      }
    });
  });

  if (modalClose) modalClose.addEventListener('click', closeProjectModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeProjectModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeProjectModal();
  });

  // --------------------------------------------------------------------------
  // Copy Email / Phone Buttons
  // --------------------------------------------------------------------------
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        const prev = btn.textContent;
        btn.textContent = 'Copied';
        showToast(`Copied ${value}`);
        setTimeout(() => (btn.textContent = prev), 1800);
      } catch {
        // Fallback for non-HTTPS file:// contexts
        const temp = document.createElement('textarea');
        temp.value = value;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
        showToast(`Copied ${value}`);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Contact Form (Opens pre-filled mailto draft truthfully)
  // --------------------------------------------------------------------------
  
document.getElementById("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("senderName").value.trim();
    const email = document.getElementById("senderEmail").value.trim();
    const message = document.getElementById("senderMessage").value.trim();

    if (!this.reportValidity()) return;

    // Replace with your WhatsApp number
    const phoneNumber = "919578188941";

    const whatsappMessage =
        `Hello Santhosh! 👋\n\n` +
        `Name: ${name}\n` +
        `Email: ${email}\n\n` +
        `Message: ${message}`;

    const whatsappURL =
        `https://wa.me/${phoneNumber}?text=${encodeURIComponent(whatsappMessage)}`;

    window.open(whatsappURL, "_blank");
});


  // --------------------------------------------------------------------------
  // Unified Smooth Animation Loop
  // --------------------------------------------------------------------------
  function animate(time) {
    // Smoothly interpolate global pointer
    pointer.x += (pointer.tx - pointer.x) * 0.065;
    pointer.y += (pointer.ty - pointer.y) * 0.065;

    // Parallax 3D floating geometry anchors
    if (motionEnabled && !isTouchLike) {
      for (const el of floatAnchors) {
        const px = parseFloat(el.dataset.parallax || '0.04');
        const speed = parseFloat(el.dataset.scrollSpeed || '0');
        const tx = pointer.x * px * 560;
        const ty = pointer.y * px * 380 + scrollY * speed * 0.25;
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      // Hero 3D portrait stage subtle mouse tilt
      if (portraitStage) {
        const ry = pointer.x * 7.5;
        const rx = -pointer.y * 6;
        const floatY = Math.sin(time * 0.0014) * 7;
        portraitStage.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
    } else if (portraitStage && !motionEnabled) {
      portraitStage.style.transform = 'none';
    }

    // Spring-damped 3D tilt cards + depth layers
    if (!isTouchLike) {
      tiltStates.forEach((st, card) => {
        st.rx += (st.trx - st.rx) * 0.11;
        st.ry += (st.try - st.ry) * 0.11;
        st.tz += (st.ttz - st.tz) * 0.11;
        if (Math.abs(st.rx) > 0.01 || Math.abs(st.ry) > 0.01 || Math.abs(st.tz) > 0.01) {
          card.style.transform = `perspective(1050px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) translateZ(${st.tz.toFixed(2)}px)`;
        } else if (card.style.transform) {
          card.style.transform = '';
        }

        if (st.layers.length) {
          if (Math.abs(st.rx) > 0.02 || Math.abs(st.ry) > 0.02) {
            for (const layer of st.layers) {
              const d = parseFloat(layer.dataset.depth || '14');
              layer.style.transform = `translateZ(${d}px)`;
            }
          } else if (st.layers[0].style.transform) {
            for (const layer of st.layers) {
              layer.style.transform = '';
            }
          }
        }
      });
    }

    drawParticles(time);
    drawMiniWave(time);
    drawSimWave(time);

    requestAnimationFrame(animate);
  }

  // Initial sync
  window.addEventListener('load', () => {
    syncActiveNav();
    updateFilterIndicator();
  });
  syncActiveNav();
  updateFilterIndicator();
  requestAnimationFrame(animate);
})();
