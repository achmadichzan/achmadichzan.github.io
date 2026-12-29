import { showToast } from '../utils/dom.js';

export const VALID_THEMES = ['light', 'dark'];

let themeAnimTimer = 0;

export function setTheme(theme, notify = false) {
  const validTheme = VALID_THEMES.includes(theme) ? theme : 'dark';
  const previousTheme = getStoredTheme();
  const root = document.documentElement;

  if (previousTheme !== validTheme) {
    root.classList.add('theme-anim');
    window.clearTimeout(themeAnimTimer);
    themeAnimTimer = window.setTimeout(() => {
      root.classList.remove('theme-anim');
      themeAnimTimer = 0;
    }, 450);
    root.offsetWidth;
  }

  const themeClasses = ['theme-dark', 'theme-light'];
  document.body.classList.remove(...themeClasses);
  document.documentElement.classList.remove(...themeClasses);
  document.body.classList.add(`theme-${validTheme}`);
  document.documentElement.classList.add(`theme-${validTheme}`);

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    const colors = { light: '#f2f1ee', dark: '#121316' };
    metaThemeColor.setAttribute('content', colors[validTheme] || '#f2f1ee');
  }

  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) {
    const nextTheme = validTheme === 'dark' ? 'light' : 'dark';
    themeBtn.setAttribute('title', `Switch to ${nextTheme} theme`);
    themeBtn.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
  }

  const cliHeaderTitle = document.querySelector('.cli-header span');
  if (cliHeaderTitle) {
    cliHeaderTitle.textContent = 'Terminal';
  }

  try {
    localStorage.setItem('portfolio_theme', validTheme);
  } catch (e) {}

  document.dispatchEvent(new CustomEvent('portfolio:themechange', { detail: { theme: validTheme } }));

  if (notify) {
    showToast(validTheme === 'light' ? 'Light theme enabled' : 'Dark theme enabled');
  }
}

export function getStoredTheme() {
  try {
    const saved = localStorage.getItem('portfolio_theme');
    if (saved && VALID_THEMES.includes(saved)) {
      return saved;
    }
    if (saved === 'matrix' || saved === 'win95') {
      localStorage.setItem('portfolio_theme', 'dark');
      return 'dark';
    }
  } catch (e) {}
  return 'dark';
}
