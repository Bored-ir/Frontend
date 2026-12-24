import { QueryClientProvider } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

import { tr, type Language } from '../../../shared/config/locale';
import { createQueryClient } from '../../../shared/api/query-client';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { Button } from '../../../shared/ui/primitives/Button';
import { ActivityLogsPage } from '../../activity-logs/ActivityLogsPage';
import { BoardCollaboratorsModal } from '../../boards/components/settings/BoardCollaboratorsModal';
import { LandingBoardMembers } from './LandingBoardMembers';
import { LandingNotificationPopover } from './LandingNotificationPopover';
import { useLandingDemoPlayback } from '../hooks/useLandingDemoPlayback';
import { useLandingNotifications } from '../hooks/useLandingNotifications';
import { landingCopy } from '../landing-copy';
import {
  landingActivityEntries,
  landingBoardId,
  landingBoardMembers,
  landingBoardName,
  landingIncomingNotification,
} from '../landing-collaboration-fixture';
import '../../../app/styles/sprint-board.css';

function ignoreRetry() {}

export function LandingCollaborationShowcase({ language }: { language: Language }) {
  const client = useMemo(() => createQueryClient(), []);

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <LandingCollaborationDemo language={language} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

function LandingCollaborationDemo({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const rootRef = useRef<HTMLDivElement>(null);
  const playback = useLandingDemoPlayback(rootRef, 5, 1100);
  const includeIncoming = playback.complete || playback.step >= 1;
  const autoReadId =
    !playback.skipMotion && !playback.paused && playback.step >= 4
      ? landingIncomingNotification.id
      : null;
  const notifications = useLandingNotifications(includeIncoming, autoReadId);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [collaboratorsOpen, setCollaboratorsOpen] = useState(false);
  const roster = useMemo(
    () => ({
      data: landingBoardMembers,
      isPending: false,
      isError: false,
      refetch: ignoreRetry,
    }),
    [],
  );

  const visibleActivity = playback.complete
    ? landingActivityEntries
    : landingActivityEntries.slice(0, Math.max(1, playback.step + 1));

  function pauseDemo() {
    playback.pause();
  }

  return (
    <figure className="landing-showcase" aria-label={copy.collaborationPreviewLabel}>
      <div
        ref={rootRef}
        className="landing-showcase-stage landing-collab-stage"
        onPointerDown={pauseDemo}
        onKeyDown={pauseDemo}
      >
        <div className="landing-collab-toolbar">
          <div className="landing-collab-members">
            <LandingBoardMembers roster={roster} canInvite language={language} />
            <Button size="sm" variant="outline" onClick={() => setCollaboratorsOpen(true)}>
              {tr(language, 'Collaborators', 'همکاران برد')}
            </Button>
          </div>
          <LandingNotificationPopover
            language={language}
            surface="solid"
            data={showAllNotifications ? notifications.data : notifications.popoverData}
            open={popoverOpen}
            showAll={showAllNotifications}
            onOpenChange={(open) => {
              pauseDemo();
              setPopoverOpen(open);
              if (!open) setShowAllNotifications(false);
            }}
            onViewAll={() => {
              pauseDemo();
              setShowAllNotifications(true);
              setPopoverOpen(true);
            }}
          />
        </div>

        <div className="landing-collab-panel landing-activity-enter">
          <p className="landing-collab-access">
            {tr(
              language,
              'Activity logs require board owner or admin access.',
              'مشاهدهٔ گزارش فعالیت‌ها به دسترسی مالک یا مدیر برد نیاز دارد.',
            )}
          </p>
          <ActivityLogsPage
            locale={language}
            boardName={landingBoardName}
            boardHref={undefined}
            filters={null}
            filtered={false}
            invalid={false}
            entries={visibleActivity}
            loading={false}
            page={1}
            busy={false}
            error={false}
            last={1}
            onPageChange={ignoreRetry}
            onRetry={ignoreRetry}
          />
        </div>
      </div>
      {collaboratorsOpen && (
        <BoardCollaboratorsModal
          boardId={landingBoardId}
          ownerId={1}
          isOwner
          apiMode={false}
          isArchived={false}
          roster={roster}
          language={language}
          onClose={() => setCollaboratorsOpen(false)}
        />
      )}
    </figure>
  );
}
