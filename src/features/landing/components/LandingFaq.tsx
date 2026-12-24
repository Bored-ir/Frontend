import { useId, useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { landingCopy } from '../landing-copy';
import { landingSectionIds } from '../landing-sections';
import { LandingReveal } from './LandingReveal';
import { LandingSectionCopy } from './LandingSectionCopy';

export function LandingFaq({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(`${baseId}-0`);
  const items = [
    { question: copy.faq1Q, answer: copy.faq1A },
    { question: copy.faq2Q, answer: copy.faq2A },
    { question: copy.faq3Q, answer: copy.faq3A },
    { question: copy.faq4Q, answer: copy.faq4A },
    { question: copy.faq5Q, answer: copy.faq5A },
    { question: copy.faq6Q, answer: copy.faq6A },
    { question: copy.faq7Q, answer: copy.faq7A },
  ];

  return (
    <section
      className="landing-section landing-band-surface"
      id={landingSectionIds.faq}
      aria-labelledby="landing-faq-title"
    >
      <LandingReveal className="landing-wrap landing-faq">
        <LandingSectionCopy
          eyebrow={copy.faqEyebrow}
          title={copy.faqTitle}
          titleId="landing-faq-title"
          body={copy.faqBody}
        />
        <div className="landing-faq-list">
          {items.map((item, index) => {
            const panelId = `${baseId}-${index}`;
            const buttonId = `${panelId}-button`;
            const expanded = openId === panelId;
            return (
              <div key={item.question} className="landing-faq-item">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenId(expanded ? null : panelId)}
                  >
                    {item.question}
                  </button>
                </h3>
                <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!expanded}>
                  <p>{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </LandingReveal>
    </section>
  );
}
