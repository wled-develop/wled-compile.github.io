import type { SiteConfig } from '../shared';

export const site: SiteConfig = {
  tool: 'compile',
  title: { de: 'WLED online compiler', en: 'WLED online compiler' },
  languages: ['de', 'en'],
  // flashing over USB (ESP Web Tools, CMP-04); the compile section (privacyAddendum) follows with the
  // retention periods of the backend (docs/rechtstexte-pruefung.md 5.4) and needs the owner's approval
  legal: { webSerial: true },
  counter: true,
};

/** legacy colour sequence of the title "WLED online compiler" (one per letter); "darkmagemnta" corrected (G-35) */
export const titleColors = [
  'red',
  'orange',
  'darkblue',
  'lightpink',
  'mediumblue',
  'brown',
  'hotpink',
  'lightcoral',
  'red',
  'seagreen',
  'crimson',
  'darkgreen',
  'darkmagenta',
  'darkblue',
  'red',
  'darksalmon',
  'lightpink',
  'red',
] as const;
