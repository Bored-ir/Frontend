import { useEffect, useState } from 'react';

import {
  readPreferredLanguage,
  writePreferredLanguage,
  type Language,
} from '../../shared/config/locale';
import { useTheme } from '../../shared/hooks/useTheme';
import { LandingClose } from './components/LandingClose';
import { LandingHero } from './components/LandingHero';
import { LandingNav } from './components/LandingNav';
import { LandingShowcases } from './components/LandingShowcases';
import { useLandingOverlayScrollClose } from './hooks/useLandingOverlayScrollClose';
import { landingCopy } from './landing-copy';
import './landing.css';

export function LandingPage() {
  const { theme, setTheme } = useTheme();
  const [language, setLanguage] = useState<Language>(() => readPreferredLanguage());
  const copy = landingCopy(language);
  useLandingOverlayScrollClose();

  useEffect(() => {
    writePreferredLanguage(language);
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    const twitterTitle = document.querySelector('meta[name="twitter:title"]');
    const twitterDescription = document.querySelector('meta[name="twitter:description"]');
    const previousDescription = description?.getAttribute('content') ?? '';
    const previousOgTitle = ogTitle?.getAttribute('content') ?? '';
    const previousOgDescription = ogDescription?.getAttribute('content') ?? '';
    const previousTwitterTitle = twitterTitle?.getAttribute('content') ?? '';
    const previousTwitterDescription = twitterDescription?.getAttribute('content') ?? '';
    document.title = copy.metaTitle;
    description?.setAttribute('content', copy.metaDescription);
    ogTitle?.setAttribute('content', copy.metaTitle);
    ogDescription?.setAttribute('content', copy.metaDescription);
    twitterTitle?.setAttribute('content', copy.metaTitle);
    twitterDescription?.setAttribute('content', copy.metaDescription);
    return () => {
      document.title = previousTitle;
      description?.setAttribute('content', previousDescription);
      ogTitle?.setAttribute('content', previousOgTitle);
      ogDescription?.setAttribute('content', previousOgDescription);
      twitterTitle?.setAttribute('content', previousTwitterTitle);
      twitterDescription?.setAttribute('content', previousTwitterDescription);
    };
  }, [copy.metaDescription, copy.metaTitle]);

  return (
    <div className="landing-page" id="top" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <a className="landing-skip" href="#content">
        {copy.skip}
      </a>
      <LandingNav
        language={language}
        theme={theme}
        onLanguage={setLanguage}
        onTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <main id="content">
        <LandingHero language={language} />
        <LandingShowcases language={language} />
        <LandingClose language={language} onLanguage={setLanguage} />
      </main>
    </div>
  );
}
