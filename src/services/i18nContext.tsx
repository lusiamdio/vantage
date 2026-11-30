/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Global I18n Context Provider & Translation Hook
 */

import React, { createContext, useContext } from 'react';
import {
  SupportedLanguage,
  TranslationDictionary,
  getTranslator,
} from './i18n';

export interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
  tr: (en: string, fr: string, pt: string) => string;
}

const defaultTr = (en: string): string => en;

const I18nContext = createContext<I18nContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: getTranslator('en'),
  tr: defaultTr,
});

export const I18nProvider: React.FC<{
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  children: React.ReactNode;
}> = ({ language, onChangeLanguage, children }) => {
  const t = getTranslator(language);
  const tr = (en: string, fr: string, pt: string): string => {
    if (language === 'fr') return fr;
    if (language === 'pt') return pt;
    return en;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage: onChangeLanguage, t, tr }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
