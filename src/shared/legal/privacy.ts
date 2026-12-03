import { pick, type Lang, type SiteConfig } from '../config';
import tools from '../tools.json';
import privacy from './privacy.json';

/**
 * Privacy policy of a site (docs/rechtstexte-pruefung.md 5.3): the shared approved text with the
 * site's own URL, the counter section only where the site counts, the USB sentence only where it
 * flashes devices, an optional site-specific section (Compile: data forwarding) after the counter, and
 * the choices a site stores in the browser (default: language and appearance).
 */
export function privacyHtml(site: SiteConfig, lang: Lang): string {
  const p = lang === 'de' ? privacy.de : privacy.en;
  const url = tools.find((t) => t.id === site.tool)?.url ?? '';
  const host = url.replace(/^https:\/\//, '').replace(/\/$/, '');
  return [
    p.title,
    p.controller,
    p.hosting.replace('{{site}}', host),
    site.counter ? p.counter : '',
    site.legal.privacyAddendum ? pick(site.legal.privacyAddendum, lang) : '',
    p.storage.replace('{{choices}}', site.legal.storageChoices ? pick(site.legal.storageChoices, lang) : p.storageChoices),
    p.noServices + (site.legal.webSerial ? p.webSerial : '') + '</p>',
    p.rights,
  ].join('');
}
