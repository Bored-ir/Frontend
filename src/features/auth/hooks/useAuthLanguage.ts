import { useCallback, useEffect, useState } from 'react';

import {
  readPreferredLanguage,
  writePreferredLanguage,
  type Language,
} from '../../../shared/config/locale';

/**
 * Auth-page language preference. Persists with the shared `tak-ray-language` key
 * used by the product shell so login/signup match the rest of the app.
 */
export function useAuthLanguage() {
  const [language, setLanguageState] = useState<Language>(() => readPreferredLanguage());

  useEffect(() => {
    writePreferredLanguage(language);
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguageState((current) => (current === 'en' ? 'fa' : 'en'));
  }, []);

  return { language, setLanguage: setLanguageState, toggleLanguage };
}
