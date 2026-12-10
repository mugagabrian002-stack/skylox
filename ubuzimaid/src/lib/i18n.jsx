import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { translations } from "@/lib/translations";

const LanguageContext = createContext(null);
const STORAGE_KEY = "ubuzima-language";
const LANGS = ["en", "rw", "fr"];

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState("en");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (LANGS.includes(stored)) {
        setLang(stored);
        document.documentElement.lang = stored;
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setLanguage = useCallback((next) => {
    setLang(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      /* storage unavailable */
    }
  }, []);

  const t = useCallback(
    (key) => translations[lang]?.[key] ?? translations.en[key] ?? key,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  return {
    lang: "en",
    setLanguage: () => {},
    t: (key) => translations.en[key] ?? key
  };
}