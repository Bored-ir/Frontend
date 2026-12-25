import { tr, type Language } from '../../config/locale';
export function LoadingStatus({ language }: { language: Language }) {
  return (
    <span
      role="status"
      className="fixed bottom-4 start-4 z-50 rounded-lg bg-surface px-4 py-2 text-sm text-text shadow-md"
    >
      {tr(language, 'Loading…', 'در حال بارگذاری…')}
    </span>
  );
}
