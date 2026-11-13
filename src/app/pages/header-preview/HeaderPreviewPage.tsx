import { useEffect, useState } from 'react';
import {
  applyTheme,
  readInitialTheme,
  themeStorageKey,
  type Theme,
} from '../../../shared/config/theme';
import { Button } from '../../../shared/ui/primitives/Button';
import { Header } from '../../../shared/ui/navigation/Header';
import type { HeaderLanguage } from '../../../shared/ui/navigation/header-types';
import { PreviewCanvas } from '../sidebar-preview/PreviewCanvas';
import { PreviewSidebar } from '../sidebar-preview/PreviewSidebar';
import { designs, previewWorkspaces, type PreviewState } from '../sidebar-preview/preview-data';
import '../sidebar-preview/preview-stage.css';
import '../sidebar-preview/preview-canvas.css';
import './header-preview.css';

const languageStorageKey = 'tak-ray-language';
const workspace = previewWorkspaces[0];

export function HeaderPreviewPage() {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const [language, setLanguage] = useState<HeaderLanguage>(() =>
    window.localStorage.getItem(languageStorageKey) === 'fa' ? 'fa' : 'en',
  );
  const [mobile, setMobile] = useState(false);
  const [glass, setGlass] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
    window.localStorage.setItem(languageStorageKey, language);
  }, [language]);

  function updatePreview() {
    // The gallery demonstrates the controls without navigating away from the comparison.
  }

  return (
    <main className="header-studio" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <header className="header-studio__topbar">
        <a href="/ui-kit" className="header-studio__brand">
          Tak-Ray <span>Header studio</span>
        </a>
        <div className="header-studio__top-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLanguage((value) => (value === 'en' ? 'fa' : 'en'))}
          >
            {language === 'en' ? 'فارسی' : 'English'}
          </Button>
        </div>
      </header>

      <section className="header-studio__intro">
        <div>
          <p className="header-studio__eyebrow">UI KIT / NAVIGATION</p>
          <h1>Headers beside their matching sidebars.</h1>
          <p>Compare all five navigation pairs in the same workspace layout.</p>
        </div>
        <div className="header-studio__toggles">
          <Button
            size="sm"
            variant={glass ? 'secondary' : 'ghost'}
            aria-pressed={glass}
            onClick={() => setGlass((value) => !value)}
          >
            Glass surface
          </Button>
          <Button
            size="sm"
            variant={!mobile ? 'secondary' : 'ghost'}
            aria-pressed={!mobile}
            onClick={() => setMobile(false)}
          >
            Desktop
          </Button>
          <Button
            size="sm"
            variant={mobile ? 'secondary' : 'ghost'}
            aria-pressed={mobile}
            onClick={() => setMobile(true)}
          >
            Mobile
          </Button>
        </div>
      </section>

      <section className="header-studio__examples" aria-label="Header and sidebar comparisons">
        {designs.map((design) => {
          const state: PreviewState = {
            variant: design.id,
            theme,
            view: 'board',
            workspace: workspace.id,
            rtl: language === 'fa',
            mobile,
          };

          return (
            <article className="header-studio__sample" key={design.id}>
              <div className="header-studio__sample-heading">
                <span>{design.number}</span>
                <div>
                  <h2>{design.name}</h2>
                  <p>{design.short}</p>
                </div>
                <span className="header-studio__sample-description">{design.description}</span>
              </div>
              <div
                className="header-studio__stage"
                data-device={mobile ? 'mobile' : 'desktop'}
                data-glass={glass || design.id === 'glass'}
              >
                {design.id === 'glass' && (
                  <div
                    aria-hidden="true"
                    className="glass-showcase-backdrop pointer-events-none absolute inset-0"
                  />
                )}
                <div
                  className="preview-workspace header-studio__workspace"
                  dir={state.rtl ? 'rtl' : 'ltr'}
                  lang={state.rtl ? 'fa' : 'en'}
                >
                  <PreviewSidebar
                    state={state}
                    update={updatePreview}
                    expanded={expanded}
                    onExpandedChange={setExpanded}
                    onProfile={() => undefined}
                  />
                  <div className="header-studio__main-panel">
                    <Header
                      variant={design.id}
                      surface={glass || design.id === 'glass' ? 'glass' : 'solid'}
                      theme={theme}
                      onThemeToggle={() =>
                        setTheme((value) => (value === 'light' ? 'dark' : 'light'))
                      }
                      language={language}
                      onLanguageToggle={() =>
                        setLanguage((value) => (value === 'en' ? 'fa' : 'en'))
                      }
                      user={{ name: 'Sarah Chen' }}
                    />
                    <PreviewCanvas view="board" workspace={workspace} rtl={state.rtl} />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className="header-studio__footer">
        Shared UI Kit <span>•</span> Header and sidebar design comparison
      </footer>
    </main>
  );
}
