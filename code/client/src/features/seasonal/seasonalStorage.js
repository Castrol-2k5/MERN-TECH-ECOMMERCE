export const SEASONAL_THEMES = ['default', 'noel', 'tet'];
export const SEASONAL_EVENT = 'techone-seasonal-change';

const THEME_KEY = 'techone_storefront_theme';
const PREFS_KEY = 'techone_storefront_seasonal_prefs';
const DEFAULT_PREFS = { falling: true, flower: 'mai' };

function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function normalizeTheme(value) {
  return SEASONAL_THEMES.includes(value) ? value : 'default';
}

export function getSeasonalTheme() {
  if (!isBrowser()) return 'default';
  try {
    return normalizeTheme(window.localStorage.getItem(THEME_KEY));
  } catch {
    return 'default';
  }
}

export function getSeasonalPrefs() {
  if (!isBrowser()) return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      falling: typeof parsed?.falling === 'boolean' ? parsed.falling : true,
      flower: parsed?.flower === 'dao' ? 'dao' : 'mai',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function applySeasonalDocumentAttrs(theme, prefs) {
  if (!isBrowser()) return;
  const root = document.documentElement;
  const safeTheme = normalizeTheme(theme);
  if (safeTheme === 'default') {
    delete root.dataset.storeTheme;
    delete root.dataset.flower;
  } else {
    root.dataset.storeTheme = safeTheme;
    root.dataset.flower = prefs?.flower === 'dao' ? 'dao' : 'mai';
  }
}

export function clearSeasonalDocumentAttrs() {
  if (!isBrowser()) return;
  delete document.documentElement.dataset.storeTheme;
  delete document.documentElement.dataset.flower;
}

function emitSeasonalChange(theme, prefs) {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(SEASONAL_EVENT, { detail: { theme, prefs } }));
}

export function setSeasonalTheme(nextTheme) {
  const theme = normalizeTheme(nextTheme);
  const prefs = getSeasonalPrefs();
  if (isBrowser()) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
    applySeasonalDocumentAttrs(theme, prefs);
    emitSeasonalChange(theme, prefs);
  }
  return theme;
}

export function setSeasonalPrefs(patch = {}) {
  const current = getSeasonalPrefs();
  const next = {
    falling: typeof patch.falling === 'boolean' ? patch.falling : current.falling,
    flower: patch.flower === 'dao' ? 'dao' : patch.flower === 'mai' ? 'mai' : current.flower,
  };
  const theme = getSeasonalTheme();
  if (isBrowser()) {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    applySeasonalDocumentAttrs(theme, next);
    emitSeasonalChange(theme, next);
  }
  return next;
}

export function subscribeSeasonal(listener) {
  if (!isBrowser() || typeof listener !== 'function') return () => {};
  const handler = (e) => {
    const detail = e?.detail;
    listener({
      theme: detail?.theme ? normalizeTheme(detail.theme) : getSeasonalTheme(),
      prefs: detail?.prefs || getSeasonalPrefs(),
    });
  };
  window.addEventListener(SEASONAL_EVENT, handler);
  return () => window.removeEventListener(SEASONAL_EVENT, handler);
}
