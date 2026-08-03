/**
 * Server-safe translation shim for the marketing site.
 *
 * The marketing pages are server-rendered plain HTML; they can't use the
 * react-i18next `useTranslation` hook (that's a client concern). This shim gives
 * server components a `t(key, fallback)` signature that mirrors i18next so the
 * call sites are already shaped correctly.
 *
 * TODO: this currently just returns the English `fallback` string. To ship real
 * translations, back this with `@app/i18n` locale JSON (import the relevant
 * namespace and look up `key`, falling back to `fallback`). Keeping the fallback
 * inline means the generic template renders readable English out of the box.
 */

type Vars = Record<string, string | number>;

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    name in vars ? String(vars[name]) : `{{${name}}}`
  );
}

export type MarketingT = (key: string, fallback?: string, vars?: Vars) => string;

/**
 * Returns a `t(key, fallback, vars)` function. Today it returns the interpolated
 * fallback; wire it to real locale data as described above.
 */
export function getMarketingT(): MarketingT {
  return (_key: string, fallback = "", vars?: Vars) => interpolate(fallback, vars);
}
