import { useEffect, useState } from 'react';

import { BurndownPage } from '../components/BurndownPage';
import { burndownCopy } from '../lib/translations';
import type { BurndownPreviewConfiguration } from '../types/burndown';

const initialConfiguration: BurndownPreviewConfiguration = {
  theme: 'light',
  role: 'admin',
  pageState: 'normal',
  language: 'en',
};

export function BurndownPreview() {
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const copy = burndownCopy[configuration.language];

  useEffect(() => {
    const root = document.documentElement;
    const previous = {
      theme: root.dataset.theme,
      colorScheme: root.style.colorScheme,
      language: root.lang,
      direction: root.dir,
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
      root.lang = previous.language;
      root.dir = previous.direction;
      document.title = previous.title;
    };
  }, [configuration.language, configuration.theme, copy.title]);

  return (
    <div
      className="burndown-preview min-h-screen bg-bg text-text"
      data-theme={configuration.theme}
      dir={configuration.language === 'fa' ? 'rtl' : 'ltr'}
      lang={configuration.language}
    >
      <div
        aria-hidden="true"
        className="glass-showcase-backdrop pointer-events-none fixed inset-0"
      />
      <div className="relative z-10">
        <PreviewToolbar configuration={configuration} onChange={setConfiguration} copy={copy} />
        <BurndownPage configuration={configuration} />
      </div>
    </div>
  );
}

function PreviewToolbar({
  configuration,
  onChange,
  copy,
}: {
  configuration: BurndownPreviewConfiguration;
  onChange: (next: BurndownPreviewConfiguration) => void;
  copy: (typeof burndownCopy)[keyof typeof burndownCopy];
}) {
  return (
    <details className="burndown-preview-controls">
      <summary className="burndown-preview-controls__trigger">{copy.preview}</summary>
      <div className="burndown-preview-controls__panel">
        <ToolbarSelect
          label={copy.theme}
          value={configuration.theme}
          onChange={(value) =>
            onChange({ ...configuration, theme: value === 'dark' ? 'dark' : 'light' })
          }
          options={[
            ['light', copy.light],
            ['dark', copy.dark],
          ]}
        />
        <ToolbarSelect
          label={copy.role}
          value={configuration.role}
          onChange={(value) =>
            onChange({ ...configuration, role: value === 'member' ? 'member' : 'admin' })
          }
          options={[
            ['admin', copy.owner],
            ['member', copy.developer],
          ]}
        />
        <ToolbarSelect
          label={copy.pageState}
          value={configuration.pageState}
          onChange={(value) =>
            onChange({
              ...configuration,
              pageState:
                value === 'empty' || value === 'loading' || value === 'forbidden'
                  ? value
                  : 'normal',
            })
          }
          options={[
            ['normal', copy.normal],
            ['empty', copy.empty],
            ['loading', copy.loadingState],
            ['forbidden', copy.forbiddenState],
          ]}
        />
        <ToolbarSelect
          label={copy.language}
          value={configuration.language}
          onChange={(value) =>
            onChange({ ...configuration, language: value === 'fa' ? 'fa' : 'en' })
          }
          options={[
            ['en', copy.english],
            ['fa', copy.persian],
          ]}
        />
      </div>
    </details>
  );
}

function ToolbarSelect({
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
