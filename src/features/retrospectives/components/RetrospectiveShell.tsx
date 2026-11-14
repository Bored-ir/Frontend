import type { ReactNode } from 'react';
import type { RetrospectiveLanguage } from '../types/retrospective';
import './retrospective.css';

type Props = {
  children: ReactNode;
  language: RetrospectiveLanguage;
  theme: 'light' | 'dark';
};

export function RetrospectiveShell({ children, language, theme }: Props) {
  const rtl = language === 'fa';

  return (
    <div className="retro-app-shell" data-theme={theme} dir={rtl ? 'rtl' : 'ltr'} lang={language}>
      <div
        aria-hidden="true"
        className="glass-showcase-backdrop pointer-events-none fixed inset-0"
      />
      <div className="retro-workspace">
        <div className="retro-page-content">{children}</div>
      </div>
    </div>
  );
}
