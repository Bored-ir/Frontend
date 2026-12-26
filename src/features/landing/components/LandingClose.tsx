import type { Language } from '../../../shared/config/locale';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { useNearViewport } from '../hooks/useNearViewport';
import { landingCopy } from '../landing-copy';
import { landingFooterProductLinks, landingSectionIds } from '../landing-sections';
import { LandingButton } from './LandingButton';
import { LandingReveal } from './LandingReveal';

export function LandingClose({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
}) {
  const { ref, ready } = useNearViewport<HTMLButtonElement>();
  const copy = landingCopy(language);
  const year = new Date().getFullYear();
  const nextLanguage = language === 'fa' ? 'en' : 'fa';

  return (
    <>
      <section
        className="landing-cta"
        id={landingSectionIds.cta}
        aria-labelledby="landing-cta-title"
      >
        <LandingReveal className="landing-wrap">
          <h2 id="landing-cta-title">{copy.ctaTitle}</h2>
          <p>{copy.ctaBody}</p>
          <div className="landing-cta-actions">
            <LandingButton href="/signup" variant="ghost">
              {copy.getStarted}
            </LandingButton>
            <LandingButton href="/sprint-board?mode=demo" variant="secondary">
              {copy.exploreDemo}
            </LandingButton>
          </div>
        </LandingReveal>
      </section>

      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-grid">
          <div>
            <a className="landing-brand" href="#top">
              <KarBoardMark className="size-8" />
              <span>{copy.brandName}</span>
            </a>
            <p>{copy.footerBody}</p>
          </div>
          <nav aria-label={copy.footerProduct}>
            <h2>{copy.footerProduct}</h2>
            {landingFooterProductLinks.map((item) => (
              <a key={item.href} href={item.href}>
                {copy[item.labelKey]}
              </a>
            ))}
            <a href="/sprint-board?mode=demo">{copy.exploreDemo}</a>
          </nav>
          <nav aria-label={copy.footerAccount}>
            <h2>{copy.footerAccount}</h2>
            <a href="/login">{copy.logIn}</a>
            <a href="/signup">{copy.signUp}</a>
          </nav>
          <div>
            <h2>{copy.footerLanguage}</h2>
            <button
              type="button"
              ref={ref}
              data-near={ready}
              lang={nextLanguage}
              dir={nextLanguage === 'fa' ? 'rtl' : 'ltr'}
              className="landing-footer-language"
              onClick={() => onLanguage(nextLanguage)}
            >
              {language === 'fa' ? 'English' : 'فارسی'}
            </button>
          </div>
        </div>
        <div className="landing-wrap landing-copyright">
          <p>
            © {year} {copy.copyright}
          </p>
        </div>
      </footer>
    </>
  );
}
