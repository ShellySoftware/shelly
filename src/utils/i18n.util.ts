import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { appApi } from "@/api/app.api";
import en from "@/locales/en.json";
import ru from "@/locales/ru.json";

export type Language = "en" | "ru";

const LANGUAGE_KEY = "shelly.language";
const LANGUAGES: Language[] = ["en", "ru"];

const storedLanguage = (): Language | null => {
	try {
		const value = localStorage.getItem(LANGUAGE_KEY);
		return LANGUAGES.find(language => language === value) ?? null;
	} catch {
		return null;
	}
}

const browserLanguage = (): Language => (/^(ru|uk|be)/i.test(navigator.language) ? "ru" : "en");

export const setLanguage = (language: Language): void => {
	try {
		localStorage.setItem(LANGUAGE_KEY, language);
	} catch {
		return;
	} finally {
		document.documentElement.lang = language;
		void i18n.changeLanguage(language);
		void appApi.setLanguage(language).catch(() => undefined);
	}
}

export const nextLanguage = (language: string): Language => LANGUAGES[(LANGUAGES.indexOf(language as Language) + 1) % LANGUAGES.length];

export const initI18n = (): void => {
	const stored = storedLanguage();
	const language = stored ?? browserLanguage();
	document.documentElement.lang = language;
	if (stored) void appApi.setLanguage(language).catch(() => undefined);
	else void appApi.language().then(saved => {
		const chosen = LANGUAGES.find(item => item === saved);
		if (chosen) setLanguage(chosen);
		else void appApi.setLanguage(language).catch(() => undefined);
	}, () => undefined);
	window.addEventListener("storage", event => {
		if (event.key !== LANGUAGE_KEY) return;
		const changed = storedLanguage();
		if (!changed || changed === i18n.language) return;
		document.documentElement.lang = changed;
		void i18n.changeLanguage(changed);
	});
	void i18n.use(initReactI18next).init({
		resources: { en: { translation: en }, ru: { translation: ru } },
		lng: language,
		fallbackLng: "en",
		interpolation: {
			escapeValue: false
		}
	});
}

export default i18n;