// Smooth scroll with Lenis and scroll reveals with GSAP, matching the ArtCraft motion system.

const REVEAL_FROM = { autoAlpha: 0, y: 28, filter: 'blur(8px)' };
const REVEAL_TO = {
  autoAlpha: 1,
  y: 0,
  filter: 'blur(0px)',
  duration: 0.9,
  ease: 'power3.out',
  overwrite: true,
  clearProps: 'all'
};

let lenisInstance = null;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initSmoothScroll() {
  if (prefersReducedMotion() || typeof window.Lenis !== 'function') return null;

  const gsap = window.gsap;
  const hasGsap = gsap && window.ScrollTrigger;

  lenisInstance = new window.Lenis({
    lerp: 0.12,
    anchors: true,
    autoRaf: !hasGsap
  });

  if (hasGsap) {
    lenisInstance.on('scroll', window.ScrollTrigger.update);
    const raf = (time) => lenisInstance.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
  }

  return lenisInstance;
}

export function scrollToY(target, options = {}) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, options);
    return;
  }
  window.scrollTo({
    top: target,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth'
  });
}

export function scrollToTop() {
  scrollToY(0);
}

export function initHeaderScrollState() {
  const header = document.querySelector('.top-nav');
  if (!header) return;

  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
}

export function initScrollReveals() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (prefersReducedMotion() || !gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const all = gsap.utils.toArray('[data-reveal]');
  if (!all.length) return;

  const heroEls = all.filter((el) => el.closest('#hero'));
  const scrollEls = all.filter((el) => !el.closest('#hero'));

  // Hold the reveal start state in CSS before the first paint, then move it inline.
  document.documentElement.classList.add('js', 'motion-ready');
  gsap.set(scrollEls, REVEAL_FROM);
  gsap.set(heroEls, REVEAL_FROM);
  document.documentElement.classList.remove('motion-ready', 'js');

  if (heroEls.length) {
    const heroTimeline = gsap.timeline({ delay: 0.15 });
    heroTimeline.to(heroEls, { ...REVEAL_TO, stagger: 0.08 }, 0);
  }

  scrollEls.forEach((el) => {
    if (el.closest('[data-reveal-group]')) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.to(el, REVEAL_TO)
    });
  });

  document.querySelectorAll('[data-reveal-group]').forEach((group) => {
    const items = Array.from(group.querySelectorAll('[data-reveal]')).filter(
      (el) => el.closest('[data-reveal-group]') === group
    );
    if (!items.length) return;

    const groupRect = group.getBoundingClientRect();
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const xRatio = groupRect.width > 0 ? (rect.left - groupRect.left) / groupRect.width : 0;
      const delay = Math.max(0, Math.min(0.18, xRatio * 0.18));

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => gsap.to(el, { ...REVEAL_TO, delay })
      });
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
