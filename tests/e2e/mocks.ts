import { readFileSync } from 'node:fs';
import type { Page, Route } from '@playwright/test';

/**
 * Network of the page in the E2E tests: GitHub (branch and release lists, platformio.ini) and the legacy
 * backend are answered from fixtures; the real services are never called (AGENTS.md, CMP-05).
 */

const pio = (dir: string) => readFileSync(`tests/fixtures/pio/${dir}/platformio.ini`, 'utf8');

const GH = {
  'wled/WLED': {
    branches: ['main', '16_x', '0_15_x', 'feature-x'],
    releases: [
      { tag_name: 'v16.0.1', prerelease: false },
      { tag_name: 'v16.0.0-b1', prerelease: true },
      { tag_name: 'v0.15.3', prerelease: false },
      { tag_name: 'v0.15.2', prerelease: false },
      { tag_name: 'v0.14.4', prerelease: false },
    ],
    files: {
      'refs/tags/v16.0.1': 'wled-16.0.1',
      'refs/heads/16_x': 'wled-16.0.1',
      'refs/heads/main': 'wled-main',
      'refs/tags/v0.15.3': 'wled-0.15.3',
      'refs/tags/v0.14.4': 'wled-0.14.4',
      'refs/heads/feature-x': 'wled-main',
    } as Record<string, string>,
  },
  'MoonModules/WLED-MM': {
    branches: ['mdev', 'main'],
    releases: [{ tag_name: 'v14.7.0', prerelease: false }],
    files: {} as Record<string, string>,
  },
  'moonmodules/WLED-MM': {
    branches: [],
    releases: [],
    files: { 'refs/heads/mdev': 'mm-mdev', 'refs/heads/main': 'mm-mdev' } as Record<string, string>,
  },
};

export interface MockOptions {
  /** GitHub API answers 403 with exhausted rate limit */
  rateLimit?: boolean;
  /** answer of validate.php */
  ticket?: 'OK' | 'EXPIRED' | 'ERROR';
  /** what the result files say: undefined = not there yet */
  result?: () => 'done' | 'failed' | undefined;
}

export interface MockLog {
  gate: { url: string; body: string }[];
  api: string[];
}

const cors = { 'access-control-allow-origin': '*' };

export async function mockNetwork(page: Page, opts: MockOptions = {}): Promise<MockLog> {
  const log: MockLog = { gate: [], api: [] };
  await page.route('https://api.github.com/**', (route: Route) => {
    const url = new URL(route.request().url());
    log.api.push(url.pathname);
    if (opts.rateLimit)
      return route.fulfill({
        status: 403,
        headers: {
          ...cors,
          'access-control-expose-headers': 'X-RateLimit-Remaining, X-RateLimit-Reset',
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': '1999999999',
        },
        body: '{}',
      });
    const m = /^\/repos\/([^/]+\/[^/]+)\/(branches|releases)$/.exec(url.pathname);
    const repo = m ? GH[m[1] as keyof typeof GH] : undefined;
    if (!m || !repo) return route.fulfill({ status: 404, headers: cors, body: '{}' });
    const body =
      m[2] === 'branches'
        ? repo.branches.map((name) => ({ name }))
        : repo.releases.map((r) => ({ ...r, zipball_url: `https://api.github.com/repos/${m[1]}/zipball/${r.tag_name}` }));
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  });
  await page.route('https://raw.githubusercontent.com/**', (route: Route) => {
    const url = new URL(route.request().url());
    const res = /^\/wled-compile1\/myrepo1\/refs\/heads\/main\/\d{8}\/\w+\/(log\.txt|wled\.bin|manifest_file\.json)$/.exec(url.pathname);
    if (res) {
      const r = opts.result?.();
      if (!r || (r === 'failed' && res[1] !== 'log.txt')) return route.fulfill({ status: 404, headers: cors, body: '404: Not Found' });
      const body =
        res[1] === 'log.txt'
          ? r === 'failed'
            ? 'Compiling src/FX.cpp.o\nwled00/const.h:412:2: error: #error "Max segments"\n*** Error 1\n'
            : 'SUCCESS\n'
          : 'x';
      return route.fulfill({ status: 200, headers: cors, body });
    }
    const m = /^\/([^/]+\/[^/]+)\/(refs\/(?:heads|tags)\/[^/]+)\/(.+)$/.exec(url.pathname);
    const repo = m ? GH[m[1] as keyof typeof GH] : undefined;
    const dir = repo?.files[m![2]!];
    if (m && dir && m[3] === 'platformio.ini') return route.fulfill({ status: 200, headers: cors, body: pio(dir) });
    return route.fulfill({ status: 404, headers: cors, body: '404: Not Found' });
  });
  await page.route('https://wled-api.myhome-control.de/**', (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.endsWith('/validate.php')) return route.fulfill({ status: 200, headers: cors, body: opts.ticket ?? 'ERROR' });
    if (url.pathname.endsWith('/gate_post2.php')) {
      log.gate.push({ url: req.url(), body: req.postData() ?? '' });
      const priv = url.pathname.includes('/cs-api/');
      return route.fulfill({
        status: 200,
        headers: cors,
        body: priv ? `20261204;0120261204102030AbCdEfGhIj${'0'.repeat(64)}` : '20261204;20261204102030AbCdEfGhIj',
      });
    }
    return route.fulfill({ status: 404, headers: cors, body: '' });
  });
  return log;
}
