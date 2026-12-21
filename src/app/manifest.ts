import { v2FileUrl } from '../core/buildRequestV2';
import { resultUrl, type BuildRecord } from './build';

/** the result files are not there (any more): the build repos delete them after 30 days (retention.yaml) */
export class ResultGoneError extends Error {}

/**
 * Manifest for ESP Web Tools. v2: blob: URL made from build-info.json, parts point to the result files;
 * legacy: the manifest file of the build, only checked for existence.
 */
export async function manifestUrl(r: BuildRecord): Promise<string> {
  const legacy = r.backend !== 'v2';
  const file = resultUrl(r, legacy ? 'manifest_file.json' : 'build-info.json');
  const res = await fetch(file, { cache: 'no-store', ...(legacy ? { method: 'HEAD' } : {}) });
  if (res.status === 404) throw new ResultGoneError(file);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  if (legacy) return file;
  const { validateBuildInfo } = await import('../core/firmware/buildInfo');
  const v = validateBuildInfo(await res.json());
  if (!v.ok) throw new Error(v.errors.join('; '));
  const info = v.value;
  const m = {
    name: `WLED (${info.chip}${info.product_name ? `, ${info.product_name}` : ''})`,
    version: info.version,
    new_install_prompt_erase: false,
    new_install_improv_wait_time: 10,
    builds: [
      {
        chipFamily: info.chip,
        parts: [...info.parts]
          .sort((a, b) => a.offset - b.offset)
          .map((p) => ({ path: v2FileUrl(p.file, r.date, r.ident, r.private), offset: p.offset })),
      },
    ],
  };
  return URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/json' }));
}
