/**
 * Visitor counter (G-23): one request per page view, no cookies and nothing stored on the device
 * (§ 25 TDDDG, docs/rechtstexte-pruefung.md 5.2 variant A). The server's rate limit catches quick
 * repeats. Never runs in development, tests or automated browsers (navigator.webdriver), so CI and
 * Playwright do not count, and not in previews under a base path (G-39): the counter only accepts
 * the production hosts anyway.
 */
import { isPreview } from './basePath';

export const COUNTER_URL = 'https://wled-api.myhome-control.de/counter-api/counter.php';
/** flag the legacy sites and earlier versions stored; removed so nothing stays on the device */
export const LEGACY_COUNTER_KEY = 'visit_counted';

export function shouldCount(env: { dev: boolean; mode: string; webdriver: boolean; preview?: boolean }): boolean {
  return !env.dev && env.mode !== 'test' && !env.webdriver && !env.preview;
}

export function countVisit(): void {
  try {
    localStorage.removeItem(LEGACY_COUNTER_KEY);
  } catch {
    /* storage blocked: nothing to clean up */
  }
  const preview = isPreview(import.meta.env.BASE_URL);
  if (!shouldCount({ dev: import.meta.env.DEV, mode: import.meta.env.MODE, webdriver: navigator.webdriver === true, preview })) return;
  void fetch(COUNTER_URL, { method: 'GET', mode: 'no-cors', keepalive: true }).catch(() => undefined);
}
