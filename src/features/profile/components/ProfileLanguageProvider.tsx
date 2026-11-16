import type { ReactNode } from 'react';
import { ProfileLanguageContext, type ProfileLanguage } from './profile-language-context';

export function ProfileLanguageProvider({
  language,
  children,
}: {
  language: ProfileLanguage;
  children: ReactNode;
}) {
  return (
    <ProfileLanguageContext.Provider value={language}>{children}</ProfileLanguageContext.Provider>
  );
}
