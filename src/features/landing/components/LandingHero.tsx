import type { Language } from '../../../shared/config/locale';
import { landingCopy } from '../landing-copy';
import { landingSectionIds } from '../landing-sections';
import { LandingButton } from './LandingButton';
import { LandingKanbanPreview } from './LandingKanbanPreview';

export function LandingHero({ language }: { language: Language }) {
  const copy = landingCopy(language);

  return (
    <section
      className="landing-hero"
      id={landingSectionIds.hero}
      aria-labelledby="landing-hero-title"
    >
      <div className="landing-wrap landing-hero-grid">
        <div className="landing-hero-copy">
          <p className="landing-hero-eyebrow">{copy.heroEyebrow}</p>
          <h1 id="landing-hero-title">
            <span>{copy.heroLead}</span>
            <span className="landing-hero-accent">{copy.heroAccent}</span>
          </h1>
          <p className="landing-lead">{copy.heroBody}</p>
          <div className="landing-hero-actions">
            <LandingButton href="/signup">{copy.getStarted}</LandingButton>
            <LandingButton href="/sprint-board?mode=demo" variant="secondary">
              {copy.exploreDemo}
            </LandingButton>
          </div>
        </div>
        <div className="landing-hero-visual">
          <LandingKanbanPreview language={language} />
        </div>
      </div>
    </section>
  );
}
