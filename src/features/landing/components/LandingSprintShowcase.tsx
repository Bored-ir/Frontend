import { useRef } from 'react';

import type { Language } from '../../../shared/config/locale';
import { SprintBoardHeader } from '../../boards/components/SprintBoardHeader';
import { SprintSummary } from '../../boards/components/SprintSummary';
import { useBoardFilters } from '../../boards/hooks/useBoardFilters';
import { useLandingDemoSprintBoard } from '../hooks/useLandingDemoSprintBoard';
import { createSprintBoardFixture } from '../../boards/lib/sprint-board-fixture';
import { landingCopy } from '../landing-copy';
import '../../../app/styles/sprint-board.css';

export function LandingSprintShowcase({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const board = useLandingDemoSprintBoard(createSprintBoardFixture);
  const filters = useBoardFilters();
  const mobileRef = useRef<HTMLDivElement>(null);

  return (
    <figure className="landing-showcase" aria-label={copy.sprintPreviewLabel}>
      <div className="landing-showcase-stage">
        <div className="sprint-board landing-product-board landing-sprint-board" lang={language}>
          <SprintBoardHeader
            overviewCollapsed={false}
            apiMode
            boardName={board.data.workspace}
            description={copy.sprintPreviewDescription}
            sprintDurationDays={14}
            sprintNumber={board.data.sprintNumber}
            currentSprintNumber={board.data.sprintNumber}
            filters={filters}
            locale={language}
            people={board.data.people}
          />
          <SprintSummary data={board.data} locale={language} mobileRef={mobileRef} />
        </div>
      </div>
    </figure>
  );
}
