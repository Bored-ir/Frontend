import { createContext } from 'react';

export type ProfileLanguage = 'en' | 'fa';
export const ProfileLanguageContext = createContext<ProfileLanguage>('en');
