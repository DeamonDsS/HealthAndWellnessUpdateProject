// src/i18n.ts

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import { translations } from './hooks/translations';

i18n

  .use(LanguageDetector)

  .use(initReactI18next)

  .init({
 
    resources: translations,
    
    fallbackLng: 'th',

    ns: ['common', 'navbar', 'health'],
    defaultNS: 'common',

    interpolation: {
      escapeValue: false, 
    },

    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
