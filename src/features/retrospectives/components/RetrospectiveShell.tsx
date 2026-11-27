import type { ReactNode } from 'react';
import type { RetrospectiveLanguage } from '../types/retrospective';
import './retrospective.css';

type Props = {
  children: ReactNode;
  language: RetrospectiveLanguage;
  embedded?: boolean | undefined;
  theme: 'light' | 'dark';
};

export function RetrospectiveShell({ children, language, theme, embedded }: Props) {
  const rtl = language === 'fa';

  return (
    <div
      className={`retro-app-shell${embedded ? ' retro-app-shell--embedded' : ''}`}
      data-theme={theme}
      dir={rtl ? 'rtl' : 'ltr'}
      lang={language}
    >
      {!embedded && (
        <div
          aria-hidden="true"
          className="glass-showcase-backdrop pointer-events-none fixed inset-0"
        />
      )}
      <div className="retro-workspace">
        <div className="retro-page-content">{children}</div>
      </div>
    </div>
  );
}
