export type Preferences = {
  appearance: "system" | "light" | "dark";
  length: "5" | "10" | "20" | "all";
  order: "sheet" | "shuffle";
};

export const defaults: Preferences = { appearance: "system", length: "10", order: "sheet" };
export const preferencesEvent = "btl-preferences";

export function readLocal<T>(key: string, fallback: T): T {
  try { return JSON.parse(window.localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

export function writeLocal(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The current tab still works when storage is unavailable. */ }
}

export function readPreferences(): Preferences {
  const stored = readLocal<Partial<Preferences>>("btl-prefs", {});
  const appearance = stored.appearance === "dark" || stored.appearance === "light"
    ? stored.appearance : defaults.appearance;
  const length = stored.length === "5" || stored.length === "20" || stored.length === "all"
    ? stored.length : defaults.length;
  return { appearance, length, order: stored.order === "shuffle" ? "shuffle" : "sheet" };
}
