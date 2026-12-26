import { useRef, useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { useTheme } from '../../../shared/hooks/useTheme';
import { RetrospectivePage } from '../../retrospectives/components/RetrospectivePage';
import { useLandingDemoPlayback } from '../hooks/useLandingDemoPlayback';
import { landingCopy } from '../landing-copy';

export function LandingRetrospectiveShowcase({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const { theme } = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const [sprintNumber, setSprintNumber] = useState<number | undefined>(9);
  const playback = useLandingDemoPlayback(rootRef, 3, 900);

  return (
    <figure className="landing-showcase" aria-label={copy.retrospectivePreviewLabel}>
      <div
        ref={rootRef}
        className={`landing-showcase-stage landing-retro-stage${
          playback.complete ? '' : ' landing-retro-enter'
        }`}
        onPointerDown={playback.pause}
        onKeyDown={playback.pause}
      >
        <RetrospectivePage
          theme={theme}
          role="owner"
          pageState="normal"
          language={language}
          sprintSelection={{ number: sprintNumber, onChange: setSprintNumber }}
        />
      </div>
    </figure>
  );
}
