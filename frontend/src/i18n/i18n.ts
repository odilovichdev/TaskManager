import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import "dayjs/locale/uz-latn";
import "dayjs/locale/en";

import en from "./locales/en.json";
import ru from "./locales/ru.json";
import uz from "./locales/uz.json";

// Map i18n language codes to dayjs locale codes
const DAYJS_LOCALE_MAP: Record<string, string> = {
  en: "en",
  ru: "ru",
  uz: "uz-latn",
};

const syncDayjsLocale = (lang: string) => {
  const dayjsLocale = DAYJS_LOCALE_MAP[lang] || "en";
  dayjs.locale(dayjsLocale);
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ru: { translation: ru },
      uz: { translation: uz },
    },
    fallbackLng: "ru",
    defaultNS: "translation",
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "taskflow_lang",
    },
    interpolation: {
      escapeValue: false,
    },
  })
  .then(() => syncDayjsLocale(i18n.language));

// Keep dayjs locale in sync with i18n language changes
i18n.on("languageChanged", syncDayjsLocale);

export default i18n;
export const languages = [
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
  { code: "uz", label: "O'zbekcha" },
];
