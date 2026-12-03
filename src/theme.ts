/** Appearance: system (default) | light | dark. Stored on this phone only. */
export type Theme = 'system' | 'light' | 'dark';
const KEY = 'theme';

export function getTheme(): Theme {
  const t = localStorage.getItem(KEY);
  return t === 'light' || t === 'dark' || t === 'system' ? t : 'system';
}

export function resolvedTheme(): 'light' | 'dark' {
  const t = getTheme();
  if (t === 'light' || t === 'dark') return t;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme() {
  const t = getTheme();
  document.documentElement.dataset.theme = t;
  const resolved = resolvedTheme();
  document.documentElement.style.colorScheme = resolved;
  const meta = document.querySelectorAll('meta[name="theme-color"]');
  const color = resolved === 'dark' ? '#161311' : '#f6f1ea';
  meta.forEach(m => m.setAttribute('content', color));
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  applyTheme();
}

export function bootTheme() {
  applyTheme();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getTheme() === 'system') applyTheme();
  });
}
