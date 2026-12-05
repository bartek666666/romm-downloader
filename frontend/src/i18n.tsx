import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { GetLanguage, SetLanguage, SetUILanguage } from "../wailsjs/go/main/App";

export type Lang = "en" | "pl";
/** Saved preference: "" = follow system language. */
export type LangPref = "" | Lang;

const en = {
  "tab.browse": "Browse",
  "tab.downloads": "Downloads",
  "tab.settings": "Settings",

  "common.back": "← Back",
  "common.remove": "Remove",
  "common.download": "Download",
  "common.queued": "Queued",

  "servers.title": "RomM servers",
  "servers.add": "+ Add server",
  "servers.cancel": "Cancel",
  "servers.name": "Name (optional)",
  "servers.url": "URL (e.g. http://romm.local:8080)",
  "servers.username": "Username",
  "servers.password": "Password",
  "servers.test": "Test connection",
  "servers.testing": "Testing...",
  "servers.submit": "Add",
  "servers.fillAll": "Fill in all fields",
  "servers.connectionOk": "Connection OK!",
  "servers.empty": "No servers yet. Add your first RomM server.",

  "platforms.title": "{server} — Platforms",
  "platforms.loading": "Loading platforms...",

  "games_one": "{n} game",
  "games_other": "{n} games",

  "roms.search": "Search titles...",
  "roms.searchButton": "Search",
  "roms.clear": "Clear",
  "roms.loading": "Loading ROMs...",
  "roms.prev": "← Previous",
  "roms.next": "Next →",
  "roms.page": "Page {page} of {pages}",

  "detail.loading": "Loading details...",

  "queue.title": "Downloads",
  "queue.refresh": "Refresh",
  "queue.empty": "Queue is empty. Pick some games to download.",
  "queue.pause": "Pause",
  "queue.resume": "Resume",
  "status.pending": "Pending",
  "status.active": "Downloading",
  "status.paused": "Paused",
  "status.completed": "Done",
  "status.failed": "Error",

  "settings.title": "Settings",
  "settings.downloadDir": "Download directory",
  "settings.change": "Change",
  "settings.speedLimit": "Download speed limit",
  "settings.noLimit": "Unlimited",
  "settings.language": "Language",
  "settings.languageAuto": "Automatic (system)",
};

export type Key = keyof typeof en;

const pl: Record<Key, string> & Record<string, string> = {
  "tab.browse": "Przeglądaj",
  "tab.downloads": "Pobieranie",
  "tab.settings": "Ustawienia",

  "common.back": "← Wstecz",
  "common.remove": "Usuń",
  "common.download": "Pobierz",
  "common.queued": "W kolejce",

  "servers.title": "Serwery RomM",
  "servers.add": "+ Dodaj serwer",
  "servers.cancel": "Anuluj",
  "servers.name": "Nazwa (opcjonalnie)",
  "servers.url": "URL (np. http://romm.local:8080)",
  "servers.username": "Użytkownik",
  "servers.password": "Hasło",
  "servers.test": "Test połączenia",
  "servers.testing": "Testuję...",
  "servers.submit": "Dodaj",
  "servers.fillAll": "Wypełnij wszystkie pola",
  "servers.connectionOk": "Połączenie OK!",
  "servers.empty": "Brak serwerów. Dodaj pierwszy serwer RomM.",

  "platforms.title": "{server} — Platformy",
  "platforms.loading": "Ładowanie platform...",

  "games_one": "{n} gra",
  "games_few": "{n} gry",
  "games_many": "{n} gier",
  "games_other": "{n} gry",

  "roms.search": "Szukaj tytułu...",
  "roms.searchButton": "Szukaj",
  "roms.clear": "Wyczyść",
  "roms.loading": "Ładowanie ROM-ów...",
  "roms.prev": "← Poprzednia",
  "roms.next": "Następna →",
  "roms.page": "Strona {page} z {pages}",

  "detail.loading": "Ładowanie szczegółów...",

  "queue.title": "Pobieranie",
  "queue.refresh": "Odśwież",
  "queue.empty": "Kolejka pusta. Wybierz gry do pobrania.",
  "queue.pause": "Pauza",
  "queue.resume": "Wznów",
  "status.pending": "Oczekuje",
  "status.active": "Pobieranie",
  "status.paused": "Pauza",
  "status.completed": "Gotowe",
  "status.failed": "Błąd",

  "settings.title": "Ustawienia",
  "settings.downloadDir": "Katalog pobierania",
  "settings.change": "Zmień",
  "settings.speedLimit": "Limit prędkości pobierania",
  "settings.noLimit": "Bez limitu",
  "settings.language": "Język",
  "settings.languageAuto": "Automatycznie (systemowy)",
};

const dictionaries: Record<Lang, Record<string, string>> = { en, pl };

type Vars = Record<string, string | number>;

function systemLang(): Lang {
  return navigator.language.toLowerCase().startsWith("pl") ? "pl" : "en";
}

function format(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

interface LangContext {
  lang: Lang;
  pref: LangPref;
  setPref: (p: LangPref) => void;
  t: (key: Key, vars?: Vars) => string;
  /** Plural form: tn("games", 5) looks up games_one / games_few / games_many / games_other. */
  tn: (base: string, n: number) => string;
}

const Ctx = createContext<LangContext | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<LangPref>("");
  const lang: Lang = pref || systemLang();

  useEffect(() => {
    GetLanguage()
      .then((p) => setPrefState(p === "en" || p === "pl" ? p : ""))
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    SetUILanguage(lang).catch(() => {});
  }, [lang]);

  const setPref = (p: LangPref) => {
    setPrefState(p);
    SetLanguage(p).catch(console.error);
  };

  const dict = dictionaries[lang];
  const t = (key: Key, vars?: Vars) => format(dict[key] ?? en[key] ?? key, vars);
  const tn = (base: string, n: number) => {
    const form = new Intl.PluralRules(lang).select(n);
    const text = dict[`${base}_${form}`] ?? dict[`${base}_other`] ?? base;
    return format(text, { n });
  };

  return <Ctx.Provider value={{ lang, pref, setPref, t, tn }}>{children}</Ctx.Provider>;
}

export function useT(): LangContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useT must be used inside <LangProvider>");
  return ctx;
}
