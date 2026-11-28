export type Preferences = {
  length: "5" | "10" | "20" | "all";
  order: "sheet" | "shuffle";
};

export const defaults: Preferences = { length: "10", order: "sheet" };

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
  const length = stored.length === "5" || stored.length === "20" || stored.length === "all"
    ? stored.length : defaults.length;
  return { length, order: stored.order === "shuffle" ? "shuffle" : "sheet" };
}
