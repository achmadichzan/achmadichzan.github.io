import { showToast } from '../utils/dom.js';

export function toggleMobileNav(e) {
  if (e) e.stopPropagation();
  const btn = document.getElementById('hamburgerBtn');
  const menu = document.getElementById('navMenuWrapper');
  if (btn && menu) {
    const isOpen = menu.classList.toggle('open');
    btn.classList.toggle('active', isOpen);
    btn.setAttribute('aria-expanded', String(isOpen));
  }
}

export function closeMobileNav() {
  const btn = document.getElementById('hamburgerBtn');
  const menu = document.getElementById('navMenuWrapper');
  if (btn && menu) {
    btn.classList.remove('active');
    menu.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

export function initTerminalPreloader() {
  const preloader = document.getElementById('terminalPreloader');
  const spinner = document.getElementById('preloaderSpinner');
  const promptEl = preloader ? preloader.querySelector('.preloader-prompt') : null;
  const headerSpan = preloader ? preloader.querySelector('.preloader-header span') : null;
  if (!preloader || !spinner) return;

  if (headerSpan) {
    headerSpan.textContent = 'Loading';
  }
  if (promptEl) promptEl.textContent = 'Achmad Ichzan';

  const dismiss = () => {
    if (preloader.classList.contains('hide')) return;
    preloader.classList.add('hide');
    setTimeout(() => preloader.remove(), 320);
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    dismiss();
    return;
  }

  if (document.readyState === 'complete') {
    setTimeout(dismiss, 180);
  } else {
    window.addEventListener('load', () => setTimeout(dismiss, 180), { once: true });
    setTimeout(dismiss, 600);
  }
}

export function initScrollAnimations() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Metric count-up on the three figures the owner supplied.
  if (!prefersReducedMotion) {
    const metricVals = document.querySelectorAll('.metric-val');
    if (metricVals.length > 0) {
      const metricObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target;
              const raw = el.textContent.trim();
              const match = raw.match(/^(\d+)\+?(.*)/);
              if (match) {
                const target = parseInt(match[1], 10);
                const suffix = raw.replace(match[1], '');
                let current = 0;
                const step = Math.max(1, Math.floor(target / 10));
                const interval = setInterval(() => {
                  current += step;
                  if (current >= target) {
                    current = target;
                    clearInterval(interval);
                  }
                  el.textContent = current + suffix;
                }, 20);
              }
              metricObserver.unobserve(el);
            }
          });
        },
        { threshold: 0.5 }
      );
      metricVals.forEach((el) => metricObserver.observe(el));
    }
  }

  // Scrollspy for the four section links.
  const sections = document.querySelectorAll('main > section[id]');
  const navAnchors = document.querySelectorAll('.nav-links a');
  if (sections.length > 0 && navAnchors.length > 0) {
    const scrollSpyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navAnchors.forEach((link) => {
              if (link.getAttribute('href') === `#${id}`) {
                link.classList.add('active');
              } else {
                link.classList.remove('active');
              }
            });
          }
        });
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    sections.forEach((sec) => scrollSpyObserver.observe(sec));
  }
}

export function initServiceWorker() {
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      showToast('New version loaded');
    });
  }
}
