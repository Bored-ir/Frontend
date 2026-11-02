import { useEffect, useLayoutEffect, useState } from 'react';

import { applyTheme } from '../../../shared/config/theme';
import { previewHref, readPreviewState, type PreviewState } from './preview-data';

export function useSidebarPreview() {
  const [state, setState] = useState(readPreviewState);
  useEffect(() => {
    const restore = () => setState(readPreviewState());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  useLayoutEffect(() => {
    // Kit utilities and body-portaled dialogs resolve tokens at the document root.
    // Preview either theme without changing the saved preference.
    const root = document.documentElement;
    const previousTheme = root.dataset.theme;
    const previousScheme = root.style.colorScheme;
    applyTheme(state.theme);
    return () => {
      if (previousTheme === undefined) delete root.dataset.theme;
      else root.dataset.theme = previousTheme;
      root.style.colorScheme = previousScheme;
    };
  }, [state.theme]);

  function update(change: Partial<PreviewState>) {
    const next = { ...state, ...change };
    window.history.pushState({}, '', previewHref(next));
    setState(next);
  }
  return { state, update };
}
