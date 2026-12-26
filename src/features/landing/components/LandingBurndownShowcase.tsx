import { useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { useTheme } from '../../../shared/hooks/useTheme';
import { BurndownPage } from '../../burndown/components/BurndownPage';
import { landingCopy } from '../landing-copy';

export function LandingBurndownShowcase({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const { theme } = useTheme();
  const [sprintNumber, setSprintNumber] = useState<number | undefined>(9);

  return (
    <figure className="landing-showcase" aria-label={copy.burndownPreviewLabel}>
      <div className="landing-showcase-stage landing-burndown-stage landing-chart-draw">
        <BurndownPage
          configuration={{
            theme,
            role: 'admin',
            pageState: 'normal',
            language,
          }}
          sprintSelection={{ number: sprintNumber, onChange: setSprintNumber }}
        />
      </div>
    </figure>
  );
}
