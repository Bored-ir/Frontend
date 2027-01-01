import { useEffect, useRef, useState } from 'react';
import type { Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { Button } from '../../../shared/ui/primitives/Button';
import { burndownApi } from '../api/burndown-api';
import type { BurndownFilters } from '../api/burndown-schemas';
import { burndownApiCopy } from '../lib/translations';
import { CsvIcon } from './BurndownIcons';

export function BurndownCsvButton({
  board,
  sprint,
  filters,
  language,
  disabled,
}: {
  board: number;
  sprint: number;
  filters: BurndownFilters;
  language: Language;
  disabled: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const download = useRef<AbortController | null>(null);
  useEffect(() => () => download.current?.abort(), []);
  const copy = burndownApiCopy[language];

  async function exportCsv() {
    if (download.current || disabled) return;
    const controller = new AbortController();
    download.current = controller;
    setBusy(true);
    setError(null);
    try {
      const csv = await burndownApi.exportCsv(board, sprint, filters, controller.signal);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(csv);
      const link = document.createElement('a');
      link.href = url;
      link.download = `burndown-${board}-sprint-${sprint}.csv`;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure);
    } finally {
      download.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="burndown-api-export">
      <Tooltip content={copy.downloadCsv}>
        <Button
          variant="ghost"
          size="md"
          className="burndown-csv-field burndown-api-solid-field"
          aria-label={copy.downloadCsv}
          leadingIcon={<CsvIcon className="burndown-csv-icon" />}
          loading={busy}
          disabled={disabled}
          onClick={() => {
            void exportCsv();
          }}
        >
          <span className="burndown-api-export-label">{copy.downloadCsv}</span>
        </Button>
      </Tooltip>
      <SprintRequestError language={language} error={error} prefix={copy.csvFailed} />
    </div>
  );
}
