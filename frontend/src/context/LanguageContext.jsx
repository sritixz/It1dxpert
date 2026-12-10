import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { LANGUAGES, TRANSLATIONS } from "../i18n/translations.js";

const STORAGE_KEY = "t1dcare_lang";
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // ignore storage errors
    }
    return "en";
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

    function t(key, fallback) {
      return dict[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
    }

    return {
      language,
      setLanguage: setLanguageState,
      locale: currentLang.locale,
      languages: LANGUAGES,
      t,
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
