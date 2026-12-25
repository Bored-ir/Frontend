import { tr, type Language } from '../../../shared/config/locale';
import { AppSidebar } from '../../../app/layouts/AppSidebar';
import { FavoritesProvider } from '../../favorites/favorites';
import { LandingHomeDashboard } from './LandingHomeDashboard';
import { landingCopy } from '../landing-copy';
import {
  landingBoards,
  landingHomeBoards,
  landingHomeWorkspaces,
  landingWorkspaces,
} from '../landing-workspace-fixture';
import '../../catalog/catalog.css';
import '../../../app/layouts/catalog-shell.css';

const sampleNow = new Date(2026, 10, 10, 12, 0, 0);
const starredIds = [11, 31];

function ignoreAction() {}

function LandingWorkspaceShowcaseBoard({ language }: { language: Language }) {
  const copy = landingCopy(language);

  return (
    <figure className="landing-showcase" aria-label={copy.workspacePreviewLabel}>
      <div className="landing-showcase-stage landing-workspace-stage" inert>
        <AppSidebar
          language={language}
          currentWorkspaceName={undefined}
          workspaces={landingWorkspaces}
          account={{
            name: 'Aria Chen',
            description: tr(language, 'Staff Engineer · Sample', 'مهندس ارشد · نمونه'),
          }}
          activeId="/home"
          onNavigate={ignoreAction}
          onCreateWorkspace={ignoreAction}
          onProfile={ignoreAction}
        />
        <div className="landing-workspace-main catalog-shell-main min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <LandingHomeDashboard
              language={language}
              displayName="Aria Chen"
              now={sampleNow}
              shortcuts={{
                workspaceCount: landingWorkspaces.length,
                boardCount: landingBoards.length,
                starredCount: starredIds.length,
              }}
              recents={{
                workspaces: landingHomeWorkspaces,
                boards: landingHomeBoards(starredIds),
              }}
              onAction={ignoreAction}
              onCreateWorkspace={ignoreAction}
              onToggleStar={ignoreAction}
            />
          </div>
        </div>
      </div>
    </figure>
  );
}

export function LandingWorkspaceShowcase({ language }: { language: Language }) {
  return (
    <FavoritesProvider accountId={null}>
      <LandingWorkspaceShowcaseBoard language={language} />
    </FavoritesProvider>
  );
}
