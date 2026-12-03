import type { Ref, Source } from './types';

/**
 * Build request for the legacy endpoints (CMP-29: the new page uses them until the v2 backend is live).
 * Mirrors GeneratorJob() of the legacy page: POST <base>gate_post2.php?[ticket params&]repo=…[&hacks=…],
 * body = env text with newlines written as the two characters "\n". Interface: docs/compile-backend.md.
 */

export const LEGACY_BASE_PUBLIC = 'https://wled-api.myhome-control.de/';
export const LEGACY_BASE_PRIVATE = 'https://wled-api.myhome-control.de/cs-api/';

/** the archive of a branch or release, without scheme (legacy `repo` parameter) */
export function legacyRepoParam(src: Pick<Source, 'owner' | 'repo'>, ref: Ref, zipballUrl?: string): string {
  // releases: the page used zipball_url of the GitHub API (canonical owner/repo spelling)
  const url =
    ref.type === 'release'
      ? (zipballUrl ?? `https://api.github.com/repos/${src.owner}/${src.repo}/zipball/${ref.name}`)
      : `https://github.com/${src.owner}/${src.repo}/archive/refs/heads/${ref.name}.zip`;
  return url.replace('https://', '').replace('http://', '');
}

export interface LegacyBuildRequest {
  url: string;
  body: string;
}

export function legacyBuildRequest(opts: {
  source: Pick<Source, 'owner' | 'repo'>;
  ref: Ref;
  zipballUrl?: string;
  envText: string;
  hacks: readonly number[];
  /** query string of the ticket link (private mode, CMP-18); undefined = public */
  ticketQuery?: string;
  base?: string;
}): LegacyBuildRequest {
  const priv = opts.ticketQuery !== undefined;
  const base = opts.base ?? (priv ? LEGACY_BASE_PRIVATE : LEGACY_BASE_PUBLIC);
  const gate = priv ? `${base}gate_post2.php?${opts.ticketQuery}&` : `${base}gate_post2.php?`;
  const hacks = opts.hacks.length ? `&hacks=${encodeURIComponent(opts.hacks.join(';'))}` : '';
  return {
    url: `${gate}repo=${encodeURIComponent(legacyRepoParam(opts.source, opts.ref, opts.zipballUrl))}${hacks}`,
    body: opts.envText.replaceAll('\n', '\\n'),
  };
}
