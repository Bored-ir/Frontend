import { useEffect, useState } from 'react';
import { translations } from '../lib/translations';
import { RetrospectivePage } from '../components/RetrospectivePage';
import type { PreviewConfiguration } from '../types/retrospective';

const initialConfiguration: PreviewConfiguration = {
  theme: 'light',
  role: 'owner',
  pageState: 'normal',
  language: 'en',
};

export function RetrospectivePreview() {
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const copy = translations[configuration.language];

  useEffect(() => {
    const root = document.documentElement;
    const previous = {
      theme: root.dataset.theme,
      colorScheme: root.style.colorScheme,
      lang: root.lang,
      dir: root.dir,
      title: document.title,
    };
    root.dataset.theme = configuration.theme;
    root.style.colorScheme = configuration.theme;
    root.lang = configuration.language;
    root.dir = configuration.language === 'fa' ? 'rtl' : 'ltr';
    document.title = copy.title;
    return () => {
      if (previous.theme) root.dataset.theme = previous.theme;
      else delete root.dataset.theme;
      root.style.colorScheme = previous.colorScheme;
      root.lang = previous.lang;
      root.dir = previous.dir;
      document.title = previous.title;
    };
  }, [configuration.theme, configuration.language, copy.title]);

  function update<K extends keyof PreviewConfiguration>(key: K, value: PreviewConfiguration[K]) {
    setConfiguration((current) => ({ ...current, [key]: value }));
  }

  return (
    <div
      className="min-h-screen bg-bg text-text"
      data-testid="retrospective-preview"
      data-theme={configuration.theme}
      dir={configuration.language === 'fa' ? 'rtl' : 'ltr'}
      lang={configuration.language}
    >
      <details className="retro-preview-controls">
        <summary className="retro-preview-controls__trigger">{copy.preview}</summary>
        <div className="retro-preview-controls__panel">
          <PreviewSelect
            label={copy.theme}
            value={configuration.theme}
            onChange={(value) => update('theme', value as PreviewConfiguration['theme'])}
            options={[
              ['light', copy.light],
              ['dark', copy.dark],
            ]}
          />
          <PreviewSelect
            label={copy.role}
            value={configuration.role}
            onChange={(value) => update('role', value as PreviewConfiguration['role'])}
            options={[
              ['owner', copy.owner],
              ['developer', copy.developer],
            ]}
          />
          <PreviewSelect
            label={copy.pageState}
            value={configuration.pageState}
            onChange={(value) => update('pageState', value as PreviewConfiguration['pageState'])}
            options={[
              ['normal', copy.normal],
              ['empty', copy.emptyState],
              ['loading', copy.loadingState],
              ['forbidden', copy.forbiddenState],
            ]}
          />
          <PreviewSelect
            label={copy.language}
            value={configuration.language}
            onChange={(value) => update('language', value as PreviewConfiguration['language'])}
            options={[
              ['en', copy.english],
              ['fa', copy.persian],
            ]}
          />
        </div>
      </details>
      <RetrospectivePage {...configuration} />
    </div>
  );
}

function PreviewSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 min-w-28 rounded-control border border-border bg-bg px-2 text-sm text-text focus-visible:shadow-focus"
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
