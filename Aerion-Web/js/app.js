 
(function () {
  'use strict';

  var CONFIG = window.AERION_CONFIG || {
    downloadUrl: 'YOUR_DOWNLOAD_LINK',
    logoSrc: './assets/logo.png',
    splashHoldMs: 2500,
    splashReducedHoldMs: 220,
    screenExitMs: 220,
    skeletonDurationMs: 320,
  };

  var VALID_SCREENS = ['splash', 'q1', 'q2', 'download', 'knowledge'];
  var THEME_STORAGE_KEY = 'aerion-theme';
  var SCREEN_ORDER = {
    splash: 0,
    q1: 1,
    q2: 2,
    download: 3,
    knowledge: 4,
  };
  var HEADER_SCREENS = {
    download: true,
    knowledge: true,
  };
  var FOOTER_SCREENS = {
    q1: true,
    q2: true,
    download: true,
    knowledge: true,
  };

  var state = {
    currentScreen: 'splash',
    isTransitioning: false,
    splashTimer: null,
    splashRaf: null,
    splashVeilAnim: null,
    splashMoverAnim: null,
    exitTimer: null,
    skeletonTimer: null,
    morphTimer: null,
    counterRaf: null,
    scrollRaf: null,
    activePopover: null,
    activeTrigger: null,
    popoverHideTimer: null,
    popoverSwitchTimer: null,
  };

  var elements = {
    header: document.getElementById('site-header'),
    footer: document.getElementById('site-footer'),
    elasticStage: document.getElementById('elastic-stage'),
    particleLayer: document.getElementById('particle-layer'),
    pillBackdrop: document.getElementById('pill-backdrop'),
    splashVeil: document.getElementById('splash-black-veil'),
    splashMover: document.getElementById('splash-logo-mover'),
    q1LogoBadge: document.getElementById('q1-logo-badge'),
    splashParts: {
      aLegClipRect: document.getElementById('splash-leg-clip-rect'),
      aCrossbar: document.getElementById('splash-a-crossbar'),
      inhalerPivot: document.getElementById('splash-inhaler-pivot'),
      inhalerCap: document.getElementById('splash-inhaler-cap'),
      mistPuff: document.getElementById('splash-mist-puff'),
      cloudClipCircle: document.getElementById('splash-cloud-clip-circle'),
    },
    screens: {},
    navLinks: document.querySelectorAll('[data-nav-target]'),
    actionButtons: document.querySelectorAll('[data-go]'),
    particleTriggers: document.querySelectorAll('[data-particles]'),
    pillTriggers: document.querySelectorAll('[data-pill-trigger]'),
    pillCloseButtons: document.querySelectorAll('[data-pill-close]'),
    popovers: {
      about: document.getElementById('popover-about'),
      contact: document.getElementById('popover-contact'),
    },
    downloadCta: document.getElementById('download-app-cta'),
    downloadNotice: document.getElementById('download-placeholder-notice'),
    themeToggles: document.querySelectorAll('[data-theme-toggle]'),
    logoImages: document.querySelectorAll('[data-aerion-logo]'),
    skeletons: {
      download: document.getElementById('download-skeleton'),
      knowledge: document.getElementById('knowledge-skeleton'),
    },
    contents: {
      download: document.getElementById('download-content'),
      knowledge: document.getElementById('knowledge-content'),
    },
    counters: document.querySelectorAll('[data-counter-target]'),
  };

  VALID_SCREENS.forEach(function (id) {
    var el = document.getElementById('screen-' + id);
    if (el) {
      elements.screens[id] = el;
    }
  });

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function isDarkTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function syncThemeToggleUi(isDark) {
    elements.themeToggles.forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', 'Toggle dark mode');
      btn.setAttribute(
        'title',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
    });
  }

  function applyThemeState(nextTheme) {
    var dark = nextTheme === 'dark';
    if (dark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      window.sessionStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (err) {
      // Ignore storage access restrictions
    }
    syncThemeToggleUi(dark);
  }

  function toggleThemeWithOrigin(triggerEl) {
    var nextTheme = isDarkTheme() ? 'light' : 'dark';

    if (prefersReducedMotion()) {
      applyThemeState(nextTheme);
      return;
    }

    if (typeof document.startViewTransition !== 'function') {
      document.documentElement.classList.add('is-theme-fading');
      applyThemeState(nextTheme);
      window.setTimeout(function () {
        document.documentElement.classList.remove('is-theme-fading');
      }, 260);
      return;
    }

    var rect = triggerEl
      ? triggerEl.getBoundingClientRect()
      : {
          left: window.innerWidth / 2,
          top: window.innerHeight / 2,
          width: 0,
          height: 0,
        };
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    var transition = document.startViewTransition(function () {
      applyThemeState(nextTheme);
    });

    transition.ready
      .then(function () {
        document.documentElement.animate(
          {
            clipPath: [
              'circle(0px at ' + x + 'px ' + y + 'px)',
              'circle(' + endRadius + 'px at ' + x + 'px ' + y + 'px)',
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(function () {
        // Ignore interrupted view-transition errors
      });
  }

  function syncConfiguredAssets() {
    if (CONFIG.logoSrc) {
      elements.logoImages.forEach(function (img) {
        var currentAttr = img.getAttribute('src');
        if (!currentAttr || currentAttr === './assets/logo.png') {
          img.setAttribute('src', CONFIG.logoSrc);
        }
      });
    }

    if (elements.downloadCta) {
      var htmlHref = elements.downloadCta.getAttribute('href');
      if (
        CONFIG.downloadUrl &&
        CONFIG.downloadUrl !== 'YOUR_DOWNLOAD_LINK' &&
        (!htmlHref || htmlHref === 'YOUR_DOWNLOAD_LINK')
      ) {
        elements.downloadCta.setAttribute('href', CONFIG.downloadUrl);
      }
    }
  }

  
  function spawnParticles(originX, originY) {
    if (!elements.particleLayer || prefersReducedMotion()) {
      return;
    }

    var colors = isDarkTheme()
      ? [
          'rgba(155, 194, 229, 0.85)',
          'rgba(235, 217, 168, 0.85)',
          'rgba(230, 232, 235, 0.40)',
        ]
      : [
          'rgba(168, 207, 240, 0.92)',
          'rgba(255, 236, 181, 0.95)',
          'rgba(0, 0, 0, 0.35)',
        ];
    var count = 10;

    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      dot.className = 'feedback-particle';
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      var distance = 20 + Math.random() * 28;
      var tx = Math.cos(angle) * distance;
      var ty = Math.sin(angle) * distance;
      var size = 4 + Math.random() * 3.5;

      dot.style.left = originX + 'px';
      dot.style.top = originY + 'px';
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.backgroundColor = colors[i % colors.length];
      dot.style.setProperty('--tx', tx.toFixed(1) + 'px');
      dot.style.setProperty('--ty', ty.toFixed(1) + 'px');

      elements.particleLayer.appendChild(dot);

      (function (el) {
        setTimeout(function () {
          if (el.parentNode) {
            el.parentNode.removeChild(el);
          }
        }, 560);
      })(dot);
    }
  }

  function handleParticleClick(trigger, event) {
    var rect = trigger.getBoundingClientRect();
    var hasPointerCoords =
      event &&
      typeof event.clientX === 'number' &&
      typeof event.clientY === 'number' &&
      (event.clientX !== 0 || event.clientY !== 0);

    var x = hasPointerCoords ? event.clientX : rect.left + rect.width / 2;
    var y = hasPointerCoords ? event.clientY : rect.top + rect.height / 2;
    spawnParticles(x, y);
  }

   
  function formatCounterValue(value, useCommas, suffix) {
    var rounded = Math.round(value);
    var str = useCommas ? rounded.toLocaleString('en-US') : String(rounded);
    return str + (suffix || '');
  }

  function runNumberCounters() {
    if (state.counterRaf) {
      cancelAnimationFrame(state.counterRaf);
      state.counterRaf = null;
    }

    var reduced = prefersReducedMotion();
    var items = [];

    elements.counters.forEach(function (el) {
      var target = Number(el.getAttribute('data-counter-target') || 0);
      var suffix = el.getAttribute('data-counter-suffix') || '';
      var useCommas = el.getAttribute('data-counter-comma') === 'true';

      if (reduced) {
        el.textContent = formatCounterValue(target, useCommas, suffix);
        return;
      }

      el.textContent = formatCounterValue(0, useCommas, suffix);
      items.push({
        el: el,
        target: target,
        suffix: suffix,
        useCommas: useCommas,
      });
    });

    if (reduced || items.length === 0) {
      return;
    }

    var duration = 950;
    var startTime = null;

    function step(timestamp) {
      if (!startTime) {
        startTime = timestamp;
      }
      var elapsed = timestamp - startTime;
      var progress = Math.min(1, elapsed / duration);
      // Cubic ease-out matching Aerion reveal feel
      var eased = 1 - Math.pow(1 - progress, 3);

      items.forEach(function (item) {
        item.el.textContent = formatCounterValue(
          item.target * eased,
          item.useCommas,
          item.suffix,
        );
      });

      if (progress < 1) {
        state.counterRaf = requestAnimationFrame(step);
      } else {
        state.counterRaf = null;
      }
    }

    state.counterRaf = requestAnimationFrame(step);
  }

   
  function computeOriginFlip(popover, trigger) {
    var triggerRect = trigger.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var safeMargin = vw <= 560 ? 12 : 16;

    var popWidth = popover.offsetWidth || Math.min(410, vw - safeMargin * 2);
    var popHeight = popover.offsetHeight || 220;

    // Align popup's right edge cleanly with the trigger button's right edge
    var left = triggerRect.right - popWidth;
    left = Math.max(
      safeMargin,
      Math.min(left, vw - popWidth - safeMargin),
    );

    var top = triggerRect.top - popHeight - 12;
    if (top < safeMargin) {
      top = Math.max(safeMargin, vh - popHeight - safeMargin);
    }

    popover.style.left = Math.round(left) + 'px';
    popover.style.top = Math.round(top) + 'px';

    var popCenterX = left + popWidth / 2;
    var popCenterY = top + popHeight / 2;
    var triggerCenterX = triggerRect.left + triggerRect.width / 2;
    var triggerCenterY = triggerRect.top + triggerRect.height / 2;

    return {
      dx: triggerCenterX - popCenterX,
      dy: triggerCenterY - popCenterY,
      sx: Math.max(0.26, Math.min(0.92, triggerRect.width / popWidth)),
      sy: Math.max(0.16, Math.min(0.85, triggerRect.height / popHeight)),
    };
  }

  function positionPopoverAbovePill(popover, trigger) {
    if (!popover || !trigger) {
      return;
    }
    computeOriginFlip(popover, trigger);
  }

  function closeActivePopover(instant) {
    if (state.popoverSwitchTimer) {
      clearTimeout(state.popoverSwitchTimer);
      state.popoverSwitchTimer = null;
    }

    if (!state.activePopover) {
      return;
    }

    var popover = state.activePopover;
    var trigger = state.activeTrigger;

    if (state.popoverHideTimer) {
      clearTimeout(state.popoverHideTimer);
      state.popoverHideTimer = null;
    }

    var immediate = Boolean(instant) || prefersReducedMotion();

    if (!immediate && trigger) {
      var flip = computeOriginFlip(popover, trigger);
      popover.classList.add('is-animating');
      popover.classList.remove('is-open');
      popover.style.transform =
        'translate3d(' +
        flip.dx.toFixed(1) +
        'px, ' +
        flip.dy.toFixed(1) +
        'px, 0) scale(' +
        flip.sx.toFixed(3) +
        ', ' +
        flip.sy.toFixed(3) +
        ')';
      popover.style.borderRadius = '56px';
      popover.style.opacity = '0';
    } else {
      popover.classList.remove('is-animating', 'is-open');
      popover.style.transform = '';
      popover.style.borderRadius = '';
      popover.style.opacity = '';
    }

    if (elements.pillBackdrop) {
      elements.pillBackdrop.classList.remove('is-open');
    }
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
    }

    state.activePopover = null;
    state.activeTrigger = null;

    var delay = immediate ? 0 : 350;
    state.popoverHideTimer = setTimeout(function () {
      popover.setAttribute('hidden', '');
      popover.classList.remove('is-animating');
      popover.style.transform = '';
      popover.style.borderRadius = '';
      popover.style.opacity = '';
    }, delay);
  }

  function performOpenPopover(popover, trigger) {
    if (state.popoverHideTimer) {
      clearTimeout(state.popoverHideTimer);
      state.popoverHideTimer = null;
    }

    popover.classList.remove('is-animating', 'is-open');
    popover.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
    popover.style.borderRadius = '28px';
    popover.style.opacity = '';
    popover.removeAttribute('hidden');

    var flip = computeOriginFlip(popover, trigger);

    if (prefersReducedMotion()) {
      popover.classList.add('is-open');
      popover.style.opacity = '1';
    } else {
      // Invert: position at origin pill with smooth 56px corners (no clamping snap)
      popover.style.transform =
        'translate3d(' +
        flip.dx.toFixed(1) +
        'px, ' +
        flip.dy.toFixed(1) +
        'px, 0) scale(' +
        flip.sx.toFixed(3) +
        ', ' +
        flip.sy.toFixed(3) +
        ')';
      popover.style.borderRadius = '56px';
      popover.style.opacity = '0.2';
      void popover.offsetWidth;

      // Play: single unified curve to resting 28px popup
      popover.classList.add('is-animating', 'is-open');
      popover.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
      popover.style.borderRadius = '28px';
      popover.style.opacity = '';
    }

    if (elements.pillBackdrop) {
      elements.pillBackdrop.classList.add('is-open');
    }
    trigger.setAttribute('aria-expanded', 'true');

    state.activePopover = popover;
    state.activeTrigger = trigger;
  }

  function openPillPopover(key, trigger) {
    var popover = elements.popovers[key];
    if (!popover) {
      return;
    }

    if (state.activePopover === popover) {
      closeActivePopover(false);
      return;
    }

    if (state.activePopover) {
      // Animated sequential switch: close active popup smoothly, then expand the next
      closeActivePopover(false);
      var switchDelay = prefersReducedMotion() ? 0 : 280;
      state.popoverSwitchTimer = setTimeout(function () {
        state.popoverSwitchTimer = null;
        performOpenPopover(popover, trigger);
      }, switchDelay);
      return;
    }

    performOpenPopover(popover, trigger);
  }

   
  function scrollToElementCenter(el) {
    if (!el) {
      return;
    }
    if (state.scrollRaf) {
      cancelAnimationFrame(state.scrollRaf);
      state.scrollRaf = null;
    }

    var rect = el.getBoundingClientRect();
    var startY = window.scrollY || window.pageYOffset || 0;
    var headerOffset = elements.header ? elements.header.offsetHeight : 0;
    var visibleHeight = Math.max(200, window.innerHeight - headerOffset);
    var docTargetCenter = startY + rect.top + rect.height / 2;
    var rawTargetY = docTargetCenter - (headerOffset + visibleHeight / 2);
    var maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    var targetY = Math.max(0, Math.min(rawTargetY, maxScroll));

    if (prefersReducedMotion()) {
      window.scrollTo(0, targetY);
      return;
    }

    var distance = targetY - startY;
    var duration = 640;
    var startTime = null;

    function step(timestamp) {
      if (!startTime) {
        startTime = timestamp;
      }
      var progress = Math.min(1, (timestamp - startTime) / duration);
      var eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        state.scrollRaf = requestAnimationFrame(step);
      } else {
        state.scrollRaf = null;
      }
    }

    state.scrollRaf = requestAnimationFrame(step);
  }

  
  function setupElasticOverscroll() {
    var stage = elements.elasticStage;
    if (!stage) {
      return;
    }

    var pullY = 0;
    var wheelReleaseTimer = null;
    var touchStartY = null;

    function applyPull(offset) {
      if (prefersReducedMotion()) {
        return;
      }
      pullY = offset;
      stage.classList.remove('is-overscroll-releasing');
      stage.style.transform = 'translate3d(0, ' + offset.toFixed(1) + 'px, 0)';
    }

    function releasePull() {
      if (pullY === 0) {
        return;
      }
      pullY = 0;
      stage.classList.add('is-overscroll-releasing');
      stage.style.transform = 'translate3d(0, 0, 0)';
    }

    function isAtTop() {
      return (window.scrollY || window.pageYOffset || 0) <= 1;
    }

    function isAtBottom() {
      var scrollTop = window.scrollY || window.pageYOffset || 0;
      var docHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      );
      return scrollTop + window.innerHeight >= docHeight - 2;
    }

    window.addEventListener(
      'wheel',
      function (e) {
        if (prefersReducedMotion() || state.currentScreen === 'splash') {
          return;
        }
        if (e.deltaY < 0 && isAtTop()) {
          var nextUp = Math.min(26, pullY + Math.abs(e.deltaY) * 0.18);
          applyPull(nextUp);
          clearTimeout(wheelReleaseTimer);
          wheelReleaseTimer = setTimeout(releasePull, 130);
        } else if (e.deltaY > 0 && isAtBottom()) {
          var nextDown = Math.max(-26, pullY - Math.abs(e.deltaY) * 0.18);
          applyPull(nextDown);
          clearTimeout(wheelReleaseTimer);
          wheelReleaseTimer = setTimeout(releasePull, 130);
        } else if (pullY !== 0) {
          releasePull();
        }
      },
      {passive: true},
    );

    window.addEventListener(
      'touchstart',
      function (e) {
        if (e.touches && e.touches.length === 1) {
          touchStartY = e.touches[0].clientY;
        }
      },
      {passive: true},
    );

    window.addEventListener(
      'touchmove',
      function (e) {
        if (
          prefersReducedMotion() ||
          touchStartY === null ||
          !e.touches ||
          e.touches.length !== 1 ||
          state.currentScreen === 'splash'
        ) {
          return;
        }
        var dy = e.touches[0].clientY - touchStartY;
        if (dy > 0 && isAtTop()) {
          applyPull(Math.min(28, Math.sqrt(dy) * 2.4));
        } else if (dy < 0 && isAtBottom()) {
          applyPull(Math.max(-28, -Math.sqrt(-dy) * 2.4));
        }
      },
      {passive: true},
    );

    window.addEventListener('touchend', function () {
      touchStartY = null;
      releasePull();
    });
    window.addEventListener('touchcancel', function () {
      touchStartY = null;
      releasePull();
    });
  }


  function revealPageWithSkeleton(screenId, skipSkeleton) {
    var skeleton = elements.skeletons[screenId];
    var content = elements.contents[screenId];

    if (state.skeletonTimer) {
      clearTimeout(state.skeletonTimer);
      state.skeletonTimer = null;
    }

    if (!skeleton || !content) {
      return;
    }

    var reduced = prefersReducedMotion() || Boolean(skipSkeleton);
    if (reduced) {
      skeleton.setAttribute('hidden', '');
      content.removeAttribute('hidden');
      content.classList.add('is-revealed');
      if (screenId === 'download') {
        runNumberCounters();
      }
      return;
    }

    content.setAttribute('hidden', '');
    content.classList.remove('is-revealed');
    skeleton.removeAttribute('hidden');

    state.skeletonTimer = setTimeout(function () {
      skeleton.setAttribute('hidden', '');
      content.removeAttribute('hidden');
      void content.offsetWidth;
      content.classList.add('is-revealed');
      triggerItemStaggers(elements.screens[screenId]);

      if (screenId === 'download') {
        runNumberCounters();
      }
    }, CONFIG.skeletonDurationMs);
  }

  function updateChromeState(screenId) {
    var showHeader = Boolean(HEADER_SCREENS[screenId]);
    var showFooter = Boolean(FOOTER_SCREENS[screenId]);

    if (elements.header) {
      elements.header.classList.toggle('is-visible', showHeader);
      elements.header.setAttribute('aria-hidden', showHeader ? 'false' : 'true');
    }

    if (elements.footer) {
      if (showFooter) {
        elements.footer.removeAttribute('hidden');
      } else {
        elements.footer.setAttribute('hidden', '');
      }
    }

    elements.navLinks.forEach(function (pill) {
      var target = pill.getAttribute('data-nav-target');
      var isActive = target === screenId;
      pill.classList.toggle('is-active', isActive);
      if (isActive) {
        pill.setAttribute('aria-current', 'page');
      } else {
        pill.removeAttribute('aria-current');
      }
    });
  }

  function triggerItemStaggers(screenEl) {
    if (!screenEl) {
      return;
    }
    var items = screenEl.querySelectorAll('.stagger-item');
    items.forEach(function (item) {
      item.style.animation = 'none';
      void item.offsetWidth;
      item.style.animation = '';
    });
  }

  function focusIncomingScreen(screenEl) {
    var target = screenEl.querySelector('h1, h2');
    if (target) {
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({preventScroll: true});
    }
  }

  function clearTransitionClasses(el) {
    el.classList.remove(
      'is-entering-forward',
      'is-entering-backward',
      'is-exiting-forward',
      'is-exiting-backward',
    );
  }


  function navigateTo(nextScreenId, options) {
    var opts = options || {};
    if (
      VALID_SCREENS.indexOf(nextScreenId) === -1 ||
      (nextScreenId === state.currentScreen && !opts.force) ||
      state.isTransitioning
    ) {
      return;
    }

    closeActivePopover(true);

    if (state.splashTimer) {
      clearTimeout(state.splashTimer);
      state.splashTimer = null;
    }
    if (state.exitTimer) {
      clearTimeout(state.exitTimer);
      state.exitTimer = null;
    }
    if (state.skeletonTimer) {
      clearTimeout(state.skeletonTimer);
      state.skeletonTimer = null;
    }

    var currentEl = elements.screens[state.currentScreen];
    var nextEl = elements.screens[nextScreenId];
    if (!nextEl) {
      return;
    }

    if (elements.downloadNotice && nextScreenId !== 'download') {
      elements.downloadNotice.hidden = true;
    }

    var currentOrder = SCREEN_ORDER[state.currentScreen] || 0;
    var nextOrder = SCREEN_ORDER[nextScreenId] || 0;
    var direction =
      opts.direction || (nextOrder >= currentOrder ? 'forward' : 'backward');

    var reduced = prefersReducedMotion() || Boolean(opts.instant);
    var exitDelay = reduced ? 0 : CONFIG.screenExitMs;

    state.isTransitioning = true;
    updateChromeState(nextScreenId);

    if (currentEl && currentEl !== nextEl) {
      currentEl.classList.remove('is-active');
      clearTransitionClasses(currentEl);
      if (!reduced) {
        currentEl.classList.add(
          direction === 'backward'
            ? 'is-exiting-backward'
            : 'is-exiting-forward',
        );
      }
    }

    state.exitTimer = setTimeout(function () {
      if (currentEl && currentEl !== nextEl) {
        clearTransitionClasses(currentEl);
        currentEl.setAttribute('hidden', '');
      }

      window.scrollTo({top: 0, behavior: 'auto'});

      nextEl.removeAttribute('hidden');
      clearTransitionClasses(nextEl);
      nextEl.classList.add('is-active');

      if (!reduced) {
        void nextEl.offsetWidth;
        nextEl.classList.add(
          direction === 'backward'
            ? 'is-entering-backward'
            : 'is-entering-forward',
        );
        triggerItemStaggers(nextEl);
      }

      if (nextScreenId === 'download' || nextScreenId === 'knowledge') {
        revealPageWithSkeleton(nextScreenId, opts.instant);
      }

      state.currentScreen = nextScreenId;
      state.isTransitioning = false;

      if (opts.updateHash !== false) {
        try {
          if (HEADER_SCREENS[nextScreenId]) {
            window.history.replaceState(null, '', '#' + nextScreenId);
          } else {
            window.history.replaceState(
              null,
              '',
              window.location.pathname + window.location.search
            );
          }
        } catch (err) {
          
        }
      }

      if (nextScreenId !== 'splash') {
        focusIncomingScreen(nextEl);
      } else {
        scheduleSplashExit();
      }
    }, exitDelay);
  }

  function finishSplashImmediately() {
    if (state.splashTimer) {
      clearTimeout(state.splashTimer);
      state.splashTimer = null;
    }
    if (state.splashRaf) {
      cancelAnimationFrame(state.splashRaf);
      state.splashRaf = null;
    }
    if (state.splashVeilAnim) {
      try {
        state.splashVeilAnim.cancel();
      } catch (e) {}
      state.splashVeilAnim = null;
    }
    if (state.splashMoverAnim) {
      try {
        state.splashMoverAnim.cancel();
      } catch (e) {}
      state.splashMoverAnim = null;
    }
    document.body.classList.remove('is-splash-active');
    if (elements.screens.q1) {
      elements.screens.q1.classList.remove('is-splash-docking');
    }
    if (elements.screens.splash) {
      elements.screens.splash.classList.remove('is-active', 'is-fading-out');
      elements.screens.splash.setAttribute('hidden', '');
    }
  }

  function scheduleSplashExit() {
    var splashEl = elements.screens.splash;
    var q1El = elements.screens.q1;
    var parts = elements.splashParts;

    if (!splashEl || !q1El || !elements.splashVeil || !elements.splashMover) {
      navigateTo('q1', {instant: true, direction: 'forward'});
      return;
    }

    document.body.classList.add('is-splash-active');

    function clamp01(v) {
      return Math.max(0, Math.min(1, v));
    }

    function seg(t, start, end) {
      return clamp01((t - start) / (end - start));
    }

    function easeOutCubic(p) {
      return 1 - Math.pow(1 - p, 3);
    }

    function easeInOutCubic(p) {
      return p < 0.5
        ? 4 * p * p * p
        : 1 - Math.pow(-2 * p + 2, 3) / 2;
    }

    function easeOutBack(p) {
      var c1 = 1.4;
      var c3 = c1 + 1;
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    }

    function applyCompletedEmblemState() {
      if (parts.aLegClipRect) {
        parts.aLegClipRect.setAttribute('height', '126');
      }
      if (parts.aCrossbar) {
        parts.aCrossbar.setAttribute('transform', 'translate(141, 0) scale(1, 1) translate(-141, 0)');
      }
      if (parts.inhalerPivot) {
        parts.inhalerPivot.setAttribute('opacity', '1');
        parts.inhalerPivot.setAttribute('transform', '');
      }
      if (parts.inhalerCap) {
        parts.inhalerCap.setAttribute('transform', 'translate(0, 0)');
      }
      if (parts.mistPuff) {
        parts.mistPuff.setAttribute('opacity', '0');
      }
      if (parts.cloudClipCircle) {
        parts.cloudClipCircle.setAttribute('r', '165');
      }
    }

    function finalizeDockToQ1() {
      if (state.currentScreen !== 'splash') {
        return;
      }
      q1El.classList.remove('is-splash-docking');
      splashEl.classList.add('is-fading-out');
      state.currentScreen = 'q1';
      state.isTransitioning = false;
      document.body.classList.remove('is-splash-active');

      try {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        );
      } catch (err) {
        // Ignore replaceState restriction on restricted origins
      }

      focusIncomingScreen(q1El);

      state.splashTimer = setTimeout(function () {
        finishSplashImmediately();
      }, 110);
    }

    if (prefersReducedMotion()) {
      applyCompletedEmblemState();
      q1El.removeAttribute('hidden');
      clearTransitionClasses(q1El);
      q1El.classList.add('is-active');
      updateChromeState('q1');
      state.splashTimer = setTimeout(finalizeDockToQ1, CONFIG.splashReducedHoldMs);
      return;
    }

    // Center mover horizontally & vertically prior to iris flight
    function syncIdleCenterTransform() {
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      elements.splashMover.style.transform =
        'translate3d(' + (vw / 2 - 68) + 'px, ' + (vh / 2 - 68) + 'px, 0) scale(1)';
    }
    syncIdleCenterTransform();

    function startIrisDockToQ1() {
      if (state.currentScreen !== 'splash') {
        return;
      }

      // Mount stationary Q1 underneath with its circular logo hidden until handoff
      q1El.classList.add('is-splash-docking', 'is-active');
      clearTransitionClasses(q1El);
      q1El.removeAttribute('hidden');
      updateChromeState('q1');
      window.scrollTo({top: 0, behavior: 'auto'});

      // Force layout read of exact resting badge target on Q1
      var targetRect = elements.q1LogoBadge
        ? elements.q1LogoBadge.getBoundingClientRect()
        : {left: 24, top: 40, width: 40, height: 40};
      var innerWidth =
        elements.q1LogoBadge && elements.q1LogoBadge.clientWidth
          ? elements.q1LogoBadge.clientWidth
          : targetRect.width;

      var tx = targetRect.left + targetRect.width / 2;
      var ty = targetRect.top + targetRect.height / 2;
      var targetRadius = innerWidth / 2;
      var targetScale = (innerWidth * 0.84) / 136;

      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var sx = vw / 2;
      var sy = vh / 2;
      var startRadius = Math.hypot(Math.max(sx, vw - sx), Math.max(sy, vh - sy));

      var midX = sx + (tx - sx) * 0.38;
      var midY = sy + (ty - sy) * 0.38;
      var midRadius = Math.max(innerWidth * 3.6, Math.min(vw, vh) * 0.34);
      var midScale = 1 + (targetScale - 1) * 0.38;

      var irisTiming = {
        duration: 620,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      };

      if (
        typeof elements.splashVeil.animate === 'function' &&
        typeof elements.splashMover.animate === 'function'
      ) {
        state.splashVeilAnim = elements.splashVeil.animate(
          [
            {
              clipPath: 'circle(' + startRadius + 'px at ' + sx + 'px ' + sy + 'px)',
              offset: 0,
            },
            {
              clipPath: 'circle(' + midRadius + 'px at ' + midX + 'px ' + midY + 'px)',
              offset: 0.38,
            },
            {
              clipPath: 'circle(' + targetRadius + 'px at ' + tx + 'px ' + ty + 'px)',
              offset: 1,
            },
          ],
          irisTiming
        );

        state.splashMoverAnim = elements.splashMover.animate(
          [
            {
              transform:
                'translate3d(' + (sx - 68) + 'px, ' + (sy - 68) + 'px, 0) scale(1)',
              offset: 0,
            },
            {
              transform:
                'translate3d(' +
                (midX - 68) +
                'px, ' +
                (midY - 68) +
                'px, 0) scale(' +
                midScale +
                ')',
              offset: 0.38,
            },
            {
              transform:
                'translate3d(' +
                (tx - 68) +
                'px, ' +
                (ty - 68) +
                'px, 0) scale(' +
                targetScale +
                ')',
              offset: 1,
            },
          ],
          irisTiming
        );

        state.splashMoverAnim.finished
          .then(finalizeDockToQ1)
          .catch(finalizeDockToQ1);
      } else {
        finalizeDockToQ1();
      }
    }

    
    var startTime = null;
    var dockTriggerMs = 2000;

    function tickSplash(now) {
      if (state.currentScreen !== 'splash') {
        return;
      }
      if (startTime === null) {
        startTime = now;
      }
      var t = now - startTime;
      syncIdleCenterTransform();

      // 1) Blue "A" diagonal leg sweeps down
      if (parts.aLegClipRect) {
        var pLeg = easeOutCubic(seg(t, 140, 360));
        parts.aLegClipRect.setAttribute('height', String(126 * pLeg));
      }

      // 2) Blue "A" crossbar extends leftward
      if (parts.aCrossbar) {
        var pBar = easeOutCubic(seg(t, 340, 540));
        parts.aCrossbar.setAttribute(
          'transform',
          'translate(141, 0) scale(' + pBar + ', 1) translate(-141, 0)'
        );
      }

      // 3 & 4) Upright inhaler appears vertically, then tilts clockwise & docks into A
      if (parts.inhalerPivot) {
        var pEnter = easeOutCubic(seg(t, 520, 860));
        var pTilt = easeInOutCubic(seg(t, 860, 1180));
        parts.inhalerPivot.setAttribute('opacity', String(pEnter));

        var baseOffsetX = -17 * (1 - pTilt);
        var baseOffsetY = -2 * (1 - pTilt) + 14 * (1 - pEnter);
        var angle = -13.5 * (1 - pTilt);

        parts.inhalerPivot.setAttribute(
          'transform',
          'translate(' +
            baseOffsetX +
            ', ' +
            baseOffsetY +
            ') rotate(' +
            angle +
            ' 84 125)'
        );
      }

      // 5 & 6) Deep actuation cap press-down (-7 -> +10.5), then spring back cleanly to 0
      if (parts.inhalerCap) {
        var pDown = easeInOutCubic(seg(t, 1180, 1380));
        var pUp = easeOutBack(seg(t, 1420, 1800));
        var capY = -7 + 17.5 * pDown - 10.5 * pUp;
        parts.inhalerCap.setAttribute('transform', 'translate(0, ' + capY + ')');
      }

      // 6a) Wide soft nozzle vapor spray puff blowing left from mouthpiece
      if (parts.mistPuff) {
        var pMistIn = easeOutCubic(seg(t, 1340, 1470));
        var pMistOut = easeInOutCubic(seg(t, 1500, 1740));
        var mistOpacity = Math.max(0, pMistIn * (1 - pMistOut) * 0.96);
        var pMistMove = easeOutCubic(seg(t, 1340, 1740));
        parts.mistPuff.setAttribute('opacity', String(mistOpacity));
        parts.mistPuff.setAttribute('cx', String(27 - 24 * pMistMove));
        parts.mistPuff.setAttribute('rx', String(9 + 25 * pMistMove));
        parts.mistPuff.setAttribute('ry', String(5 + 14 * pMistMove));
      }

      // 6b) White 3-lobe cloud emerges smoothly out behind inhaler & "A"
      if (parts.cloudClipCircle) {
        var pCloud = easeOutCubic(seg(t, 1410, 1880));
        parts.cloudClipCircle.setAttribute('r', String(165 * pCloud));
      }

      if (t >= dockTriggerMs) {
        applyCompletedEmblemState();
        state.splashRaf = null;
        startIrisDockToQ1();
        return;
      }

      state.splashRaf = requestAnimationFrame(tickSplash);
    }

    state.splashRaf = requestAnimationFrame(tickSplash);
  }

  function bindEvents() {
    elements.particleTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        handleParticleClick(trigger, event);
      });
    });

    elements.themeToggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleThemeWithOrigin(btn);
      });
    });

    elements.actionButtons.forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        var targetScreen = trigger.getAttribute('data-go');
        if (!targetScreen) {
          return;
        }
        event.preventDefault();

        if (
          trigger.hasAttribute('data-scroll-top-if-active') &&
          state.currentScreen === targetScreen
        ) {
          closeActivePopover(false);
          window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          });
          return;
        }

       
        if (
          trigger.getAttribute('data-nav-target') === 'download' &&
          state.currentScreen === 'download'
        ) {
          closeActivePopover(false);
          scrollToElementCenter(elements.downloadCta);
          return;
        }

        navigateTo(targetScreen);
      });
    });

    if (elements.downloadCta) {
      elements.downloadCta.addEventListener('click', function (event) {
        // Trigger SVG download -> checkmark icon morph
        elements.downloadCta.classList.add('is-morphed');
        if (state.morphTimer) {
          clearTimeout(state.morphTimer);
        }
        state.morphTimer = setTimeout(function () {
          elements.downloadCta.classList.remove('is-morphed');
        }, 1800);

        var href = elements.downloadCta.getAttribute('href') || '';
        if (href === 'YOUR_DOWNLOAD_LINK' || href.trim() === '') {
          event.preventDefault();
          if (elements.downloadNotice) {
            elements.downloadNotice.hidden = false;
          }
        }
      });
    }

    elements.pillTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var key = trigger.getAttribute('data-pill-trigger');
        openPillPopover(key, trigger);
      });
    });

    elements.pillCloseButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeActivePopover();
      });
    });

    if (elements.pillBackdrop) {
      elements.pillBackdrop.addEventListener('click', function () {
        closeActivePopover(false);
      });
    }

    if (elements.footer) {
      elements.footer.addEventListener('click', function (event) {
        if (
          state.activePopover &&
          !event.target.closest('[data-pill-trigger]')
        ) {
          closeActivePopover(false);
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.activePopover) {
        var triggerToRestore = state.activeTrigger;
        closeActivePopover();
        if (triggerToRestore) {
          triggerToRestore.focus();
        }
      }
    });

    window.addEventListener('resize', function () {
      if (state.activePopover && state.activeTrigger) {
        positionPopoverAbovePill(state.activePopover, state.activeTrigger);
      }
    });
  }

  function init() {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch (err) {
      // Ignore storage access restrictions
    }
    var savedSessionTheme = null;
    try {
      savedSessionTheme = window.sessionStorage.getItem(THEME_STORAGE_KEY);
    } catch (err) {
      // Ignore storage access restrictions
    }
    if (savedSessionTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    syncThemeToggleUi(isDarkTheme());
    syncConfiguredAssets();
    setupElasticOverscroll();
    bindEvents();

    
    var initialHash = (window.location.hash || '').replace(/^#/, '');
    if (HEADER_SCREENS[initialHash]) {
      finishSplashImmediately();
      navigateTo(initialHash, {instant: true, force: true, updateHash: false});
      return;
    }

    if (initialHash) {
      try {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        );
      } catch (err) {
        // Ignore replaceState restriction on restricted origins
      }
    }

    updateChromeState('splash');
    scheduleSplashExit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
