import { useTranslation } from 'react-i18next';
import { AppFooter, AppHeader, pick, RainbowTitle, type Lang } from '../shared';
import { site, titleColors } from './site';

/** Compile page; the build UI follows in K5 (docs/04-roadmap.md "Phase 4 Compile"). */
export function App() {
  const { t, i18n } = useTranslation();
  return (
    <>
      <AppHeader site={site} />
      <main id="main" className="container">
        <RainbowTitle text={pick(site.title, i18n.language as Lang)} colors={titleColors} />
        <p className="text-body-secondary">{t('app.subtitle')}</p>
        <div className="alert alert-info">{t('app.wip')}</div>
      </main>
      <AppFooter site={site} />
    </>
  );
}
