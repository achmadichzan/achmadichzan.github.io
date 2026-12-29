import { setTheme, getStoredTheme } from './modules/theme.js';
import { setLanguage, getStoredLanguage } from './modules/i18n.js';
import { initStaticTelemetry, startTelemetryEngine, stopTelemetryEngine } from './modules/telemetry.js';
import { toggleCliDrawer, triggerHtmxNotification, initDraggableCli, initCliInput } from './modules/cli.js';
import {
  toggleMobileNav,
  closeMobileNav,
  initTerminalPreloader,
  initScrollAnimations,
  initServiceWorker
} from './modules/ui.js';
import {
  initSmoothScroll,
  scrollToTop,
  initHeaderScrollState,
  initScrollReveals
} from './modules/motion.js';
import { initRulerRail } from './modules/ruler.js';
import { initHeroIntro } from './modules/hero-intro.js';
import { initHeroGalaxy } from './modules/hero-galaxy.js';

window.addEventListener('error', (e) => {
  console.error('[SYS_ERROR]', e.message);
});
window.addEventListener('unhandledrejection', (e) => {
  console.error('[UNHANDLED_PROMISE]', e.reason);
});

document.addEventListener('DOMContentLoaded', () => {
  const currentLang = getStoredLanguage();
  setTheme(getStoredTheme(), false);
  setLanguage(currentLang, false);
  initSmoothScroll();
  initHeaderScrollState();
  initHeroIntro();
  initRulerRail();
  initHeroGalaxy();
  initScrollReveals();
  initTerminalPreloader();
  initDraggableCli();
  initStaticTelemetry();
  startTelemetryEngine();
  initScrollAnimations();
  initCliInput();
  initServiceWorker();

  const hamburgerBtn = document.getElementById('hamburgerBtn');
  if (hamburgerBtn) {
    hamburgerBtn.addEventListener('click', toggleMobileNav);
  }

  const navMenuWrapper = document.getElementById('navMenuWrapper');
  if (navMenuWrapper) {
    navMenuWrapper.querySelectorAll('.nav-links a, .nav-cta-btn').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
  }

  const navLogo = document.querySelector('.nav-logo');
  if (navLogo) {
    navLogo.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileNav();
      scrollToTop();
    });
  }

  document.addEventListener('click', function (e) {
    const nav = document.querySelector('.top-nav');
    if (nav && !nav.contains(e.target)) {
      closeMobileNav();
    }
  });

  const cliTriggerBtn = document.getElementById('cliTriggerBtn');
  if (cliTriggerBtn) {
    cliTriggerBtn.addEventListener('click', toggleCliDrawer);
  }

  const langToggleBtn = document.getElementById('langToggleBtn');
  if (langToggleBtn) {
    langToggleBtn.addEventListener('click', () => {
      const activeLang = document.documentElement.lang === 'id' ? 'en' : 'id';
      setLanguage(activeLang, true);
    });
  }

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = getStoredTheme();
      const nextTheme = current === 'dark' ? 'light' : 'dark';
      setTheme(nextTheme, true);
    });
  }

  const cliCloseBtn = document.getElementById('cliCloseBtn');
  if (cliCloseBtn) {
    cliCloseBtn.addEventListener('click', toggleCliDrawer);
  }

  document.addEventListener('keydown', function (e) {
    const drawer = document.getElementById('cliDrawer');
    const trigger = document.getElementById('cliTriggerBtn');
    const isDrawerOpen = drawer && drawer.classList.contains('open');

    if (e.key === 'Escape') {
      if (isDrawerOpen) {
        drawer.classList.remove('open');
        if (trigger) {
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus({ preventScroll: true });
        }
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleCliDrawer();
    } else if (
      e.key === '`' &&
      document.activeElement.tagName !== 'INPUT' &&
      document.activeElement.tagName !== 'TEXTAREA'
    ) {
      e.preventDefault();
      toggleCliDrawer();
    }
  });

  document.querySelectorAll('[data-notify]').forEach((link) => {
    link.addEventListener('click', function () {
      const msg = this.getAttribute('data-notify');
      if (msg) triggerHtmxNotification(msg);
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopTelemetryEngine();
    } else {
      startTelemetryEngine();
    }
  });
});
