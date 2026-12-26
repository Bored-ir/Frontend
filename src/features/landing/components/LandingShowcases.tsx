import type { Language } from '../../../shared/config/locale';
import { landingCopy } from '../landing-copy';
import { landingSectionIds } from '../landing-sections';
import { LandingBurndownShowcase } from './LandingBurndownShowcase';
import { LandingCollaborationShowcase } from './LandingCollaborationShowcase';
import { LandingFaq } from './LandingFaq';
import { LandingReveal } from './LandingReveal';
import { LandingRetrospectiveShowcase } from './LandingRetrospectiveShowcase';
import { LandingSectionCopy } from './LandingSectionCopy';
import { LandingSprintShowcase } from './LandingSprintShowcase';
import { LandingTaskShowcase } from './LandingTaskShowcase';
import { LandingWorkspaceShowcase } from './LandingWorkspaceShowcase';

export function LandingShowcases({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const capabilities = [
    { title: copy.workspaceEyebrow, body: copy.workspacePoint1Body },
    { title: copy.tasksEyebrow, body: copy.tasksPoint1Body },
    { title: copy.sprintsEyebrow, body: copy.sprintsPoint2Body },
    { title: copy.collaborationEyebrow, body: copy.collaborationPoint1Body },
  ];

  return (
    <>
      <section
        className="landing-section landing-band-surface"
        id={landingSectionIds.product}
        aria-labelledby="landing-product-title"
      >
        <LandingReveal className="landing-wrap">
          <LandingSectionCopy
            className="landing-copy-centered"
            eyebrow={copy.productEyebrow}
            title={copy.productTitle}
            titleId="landing-product-title"
            body={copy.productBody}
          />
          <ul className="landing-capability-grid">
            {capabilities.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.body}</span>
              </li>
            ))}
          </ul>
        </LandingReveal>
      </section>

      <section
        className="landing-section"
        id={landingSectionIds.workspace}
        aria-labelledby="landing-workspace-title"
      >
        <LandingReveal className="landing-wrap">
          <div className="landing-editorial landing-editorial-align-points">
            <LandingSectionCopy
              eyebrow={copy.workspaceEyebrow}
              title={copy.workspaceTitle}
              titleId="landing-workspace-title"
              body={copy.workspaceBody}
            />
            <ul className="landing-points landing-points-stack">
              <li>
                <strong>{copy.workspacePoint1Title}</strong>
                <span>{copy.workspacePoint1Body}</span>
              </li>
              <li>
                <strong>{copy.workspacePoint2Title}</strong>
                <span>{copy.workspacePoint2Body}</span>
              </li>
              <li>
                <strong>{copy.workspacePoint3Title}</strong>
                <span>{copy.workspacePoint3Body}</span>
              </li>
            </ul>
          </div>
          <div className="landing-preview-wide">
            <LandingWorkspaceShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <section
        className="landing-section landing-band-surface"
        id={landingSectionIds.tasks}
        aria-labelledby="landing-tasks-title"
      >
        <LandingReveal className="landing-wrap landing-split landing-split-reverse">
          <LandingSectionCopy
            eyebrow={copy.tasksEyebrow}
            title={copy.tasksTitle}
            titleId="landing-tasks-title"
            body={copy.tasksBody}
            points={[
              { title: copy.tasksPoint1Title, body: copy.tasksPoint1Body },
              { title: copy.tasksPoint2Title, body: copy.tasksPoint2Body },
              { title: copy.tasksPoint3Title, body: copy.tasksPoint3Body },
            ]}
          />
          <div className="landing-preview-compact">
            <LandingTaskShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <section
        className="landing-section"
        id={landingSectionIds.sprints}
        aria-labelledby="landing-sprints-title"
      >
        <LandingReveal className="landing-wrap landing-split">
          <LandingSectionCopy
            eyebrow={copy.sprintsEyebrow}
            title={copy.sprintsTitle}
            titleId="landing-sprints-title"
            body={copy.sprintsBody}
            points={[
              { title: copy.sprintsPoint1Title, body: copy.sprintsPoint1Body },
              { title: copy.sprintsPoint2Title, body: copy.sprintsPoint2Body },
              { title: copy.sprintsPoint3Title, body: copy.sprintsPoint3Body },
            ]}
          />
          <div className="landing-preview-standard">
            <LandingSprintShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <section
        className="landing-section landing-band-surface"
        id={landingSectionIds.burndown}
        aria-labelledby="landing-burndown-title"
      >
        <LandingReveal className="landing-wrap">
          <div className="landing-editorial landing-editorial-align-points">
            <LandingSectionCopy
              eyebrow={copy.burndownEyebrow}
              title={copy.burndownTitle}
              titleId="landing-burndown-title"
              body={copy.burndownBody}
            />
            <ul className="landing-points landing-points-stack">
              <li>
                <strong>{copy.burndownPoint1Title}</strong>
                <span>{copy.burndownPoint1Body}</span>
              </li>
              <li>
                <strong>{copy.burndownPoint2Title}</strong>
                <span>{copy.burndownPoint2Body}</span>
              </li>
              <li>
                <strong>{copy.burndownPoint3Title}</strong>
                <span>{copy.burndownPoint3Body}</span>
              </li>
            </ul>
          </div>
          <div className="landing-preview-wide">
            <LandingBurndownShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <section
        className="landing-section landing-band-lilac"
        id={landingSectionIds.collaboration}
        aria-labelledby="landing-collaboration-title"
      >
        <LandingReveal className="landing-wrap">
          <div className="landing-editorial landing-editorial-align-points">
            <LandingSectionCopy
              eyebrow={copy.collaborationEyebrow}
              title={copy.collaborationTitle}
              titleId="landing-collaboration-title"
              body={copy.collaborationBody}
            />
            <ul className="landing-points landing-points-stack">
              <li>
                <strong>{copy.collaborationPoint1Title}</strong>
                <span>{copy.collaborationPoint1Body}</span>
              </li>
              <li>
                <strong>{copy.collaborationPoint2Title}</strong>
                <span>{copy.collaborationPoint2Body}</span>
              </li>
              <li>
                <strong>{copy.collaborationPoint3Title}</strong>
                <span>{copy.collaborationPoint3Body}</span>
              </li>
            </ul>
          </div>
          <div className="landing-preview-wide landing-preview-layered">
            <LandingCollaborationShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <section
        className="landing-section"
        id={landingSectionIds.retrospective}
        aria-labelledby="landing-retrospective-title"
      >
        <LandingReveal className="landing-wrap">
          <div className="landing-editorial landing-editorial-align-points">
            <LandingSectionCopy
              eyebrow={copy.retrospectiveEyebrow}
              title={copy.retrospectiveTitle}
              titleId="landing-retrospective-title"
              body={copy.retrospectiveBody}
            />
            <ul className="landing-points landing-points-stack">
              <li>
                <strong>{copy.retrospectivePoint1Title}</strong>
                <span>{copy.retrospectivePoint1Body}</span>
              </li>
              <li>
                <strong>{copy.retrospectivePoint2Title}</strong>
                <span>{copy.retrospectivePoint2Body}</span>
              </li>
              <li>
                <strong>{copy.retrospectivePoint3Title}</strong>
                <span>{copy.retrospectivePoint3Body}</span>
              </li>
            </ul>
          </div>
          <div className="landing-preview-wide">
            <LandingRetrospectiveShowcase language={language} />
          </div>
        </LandingReveal>
      </section>

      <LandingFaq language={language} />
    </>
  );
}
