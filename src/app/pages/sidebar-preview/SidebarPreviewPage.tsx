import { useRef, useState } from 'react';

import { OverlayContainer } from '../../../shared/ui/overlays/overlay-context';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { Button } from '../../../shared/ui/primitives/Button';
import { Switch } from '../../../shared/ui/primitives/Switch';
import { ArrowRightIcon, CheckIcon, SidebarIcon } from '../../../shared/ui/primitives/icons';
import { PreviewCanvas } from './PreviewCanvas';
import { PreviewSidebar } from './PreviewSidebar';
import { useSidebarPreview } from './useSidebarPreview';
import { designs, previewWorkspaces } from './preview-data';
import './preview-stage.css';
import './preview-canvas.css';
import './sidebar-preview.css';

export function SidebarPreviewPage() {
  const { state, update } = useSidebarPreview();
  const [expanded, setExpanded] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const overlayRoot = useRef<HTMLDivElement>(null);
  const design = designs.find((item) => item.id === state.variant) ?? designs[0];
  const workspace =
    previewWorkspaces.find((item) => item.id === state.workspace) ?? previewWorkspaces[0];
  return (
    <div className="sidebar-studio" data-theme={state.theme} lang="en" dir="ltr">
      <OverlayContainer.Provider value={overlayRoot}>
        <a className="studio-skip" href="#sidebar-designs">
          Skip to designs
        </a>
        <header className="studio-header">
          <a href="/ui-kit" className="studio-wordmark">
            <span className="studio-brand-mark">
              <KarBoardMark className="size-7" />
            </span>
            KarBoard
            <span className="studio-header__divider" />
            <span className="studio-header__label">Design studio</span>
          </a>
          <div className="studio-header__actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => update({ theme: state.theme === 'light' ? 'dark' : 'light' })}
            >
              {state.theme === 'light' ? 'Dark mode' : 'Light mode'}
            </Button>
            <a className="studio-back" href="/ui-kit">
              Back to UI kit
              <ArrowRightIcon className="size-3.5" />
            </a>
          </div>
        </header>
        <main className="studio-main" id="sidebar-designs">
          <div className="studio-intro">
            <div>
              <p className="studio-eyebrow">
                <span />
                NAVIGATION EXPLORATIONS
              </p>
              <h1>
                Navigation, elevated<span>.</span>
              </h1>
              <p>Five full-height sidebar designs for your workspace.</p>
            </div>
            <div className="studio-edition">
              <span className="studio-edition__line" />
              <span>ONE PRODUCT. FIVE PERSPECTIVES.</span>
              <span className="studio-edition__count">01 — 05</span>
            </div>
          </div>
          <div className="studio-designs" role="group" aria-label="Sidebar designs">
            {designs.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                className="studio-design"
                aria-pressed={state.variant === item.id}
                onClick={() => update({ variant: item.id })}
              >
                <span className="studio-design__number">{item.number}</span>
                <span className="studio-design__copy">
                  <span>{item.name}</span>
                  <small>{item.short}</small>
                </span>
                <span className="studio-design__selected" aria-hidden="true">
                  {state.variant === item.id && <CheckIcon className="size-3" />}
                </span>
              </Button>
            ))}
          </div>
          <section className="studio-preview" aria-label="Interactive sidebar preview">
            <div className="studio-preview__toolbar">
              <span className="studio-live">
                <span />
                LIVE PREVIEW<span className="studio-live__divider">/</span>
                <span className="studio-live__name">{design.name}</span>
              </span>
              <div className="studio-preview__tools">
                <div className="studio-viewport" role="group" aria-label="Preview viewport">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-pressed={!state.mobile}
                    onClick={() => update({ mobile: false })}
                  >
                    Desktop
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-pressed={state.mobile}
                    onClick={() => update({ mobile: true })}
                  >
                    Mobile
                  </Button>
                </div>
                <Switch
                  label="Persian / RTL"
                  checked={state.rtl}
                  onCheckedChange={(rtl) => update({ rtl })}
                />
              </div>
            </div>
            <div className="studio-stage-wrap">
              <div className="studio-stage" data-device={state.mobile ? 'mobile' : 'desktop'}>
                {state.variant === 'glass' && (
                  <div
                    aria-hidden="true"
                    className="glass-showcase-backdrop pointer-events-none absolute inset-0"
                  />
                )}
                <div
                  className="preview-workspace"
                  dir={state.rtl ? 'rtl' : 'ltr'}
                  lang={state.rtl ? 'fa' : 'en'}
                >
                  <PreviewSidebar
                    state={state}
                    update={update}
                    expanded={expanded}
                    onExpandedChange={setExpanded}
                    onProfile={() => setProfileOpen(true)}
                  />
                  <PreviewCanvas view={state.view} workspace={workspace} rtl={state.rtl} />
                </div>
              </div>
            </div>
            <div className="studio-caption" aria-live="polite">
              <span className="studio-caption__index">{design.number} / 05</span>
              <span>{design.short}</span>
              <span className="studio-caption__hint">
                <SidebarIcon className="size-3.5" />
                {state.variant === 'compact'
                  ? 'Use the panel button to expand'
                  : 'Try the workspace and account menus'}
              </span>
            </div>
          </section>
          <section className="studio-details" aria-label="Design notes">
            <div>
              <p className="studio-eyebrow">THE APPROACH</p>
              <h2>{design.name}</h2>
              <p>{design.description}</p>
            </div>
            <ul>
              {design.details.map((detail) => (
                <li key={detail}>
                  <CheckIcon className="size-3.5" />
                  {detail}
                </li>
              ))}
            </ul>
          </section>
          <footer className="studio-footer">
            <span>
              KarBoard UI Kit <span>·</span> Graphite Sunset
            </span>
            <span>Isolated design exploration. Sample data; no server writes.</span>
          </footer>
        </main>
        <Modal
          open={profileOpen}
          surface={state.variant === 'glass' ? 'glass' : 'solid'}
          onClose={() => setProfileOpen(false)}
          title={state.rtl ? 'پروفایل نمونه' : 'Sample profile'}
          description={
            state.rtl
              ? 'هویت نمونه از مرجع طراحی؛ حساب واقعی نیست.'
              : 'Reference identity for design review; this is not an authenticated account.'
          }
        >
          <div className="flex items-center gap-3">
            <Avatar name="Sarah Chen" />
            <div>
              <p className="font-medium">Sarah Chen</p>
              <p className="text-sm text-text-muted">
                Lead Engineer · <bdi>{workspace.name}</bdi>
              </p>
            </div>
          </div>
        </Modal>
        <div ref={overlayRoot} dir={state.rtl ? 'rtl' : 'ltr'} lang={state.rtl ? 'fa' : 'en'} />
      </OverlayContainer.Provider>
    </div>
  );
}
