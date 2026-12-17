/**
 * Which look the public site wears (spec/17-kali-theme.md, spec/21-year-round-worlds.md)
 *
 *   site_theme = auto    → the current event's own look; the year-round look when
 *                          there is no current event, or when it is a picnic, a
 *                          sports day or anything else without a look of its own
 *              = a theme → wear that look, whatever the current event is
 *
 * Staff can preview a look without changing the site: Admin → Website look sets
 * a cookie that only counts while a staff member is signed in on that browser.
 *
 * Staff screens (admin, print, the gate page) always stay on the light palette
 * (see `data-force-light` in styles/globals.css).
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { site, type ThemeName } from "@/config/site";
import { kindOf } from "@/config/year";
import { getConfig } from "@/lib/system-config";
import { getActiveEvent } from "@/lib/queries/events";

export const THEMES: readonly ThemeName[] = site.themes;

export function isTheme(v: unknown): v is ThemeName {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/** Pure rule, unit-tested: a forced setting wins, else the event's look, else year-round. */
export function resolveTheme(setting: unknown, eventTheme: unknown): ThemeName {
  const s = String(setting ?? "").trim().toLowerCase();
  if (isTheme(s)) return s;
  return typeof eventTheme === "string" ? kindOf(eventTheme).look : site.defaultTheme;
}

export const PREVIEW_COOKIE = "pragati_look_preview";

/** The look a signed-in staff member is previewing on this browser, if any. */
export const getLookPreview = cache(async (): Promise<ThemeName | null> => {
  let want: string | undefined;
  try {
    want = (await cookies()).get(PREVIEW_COOKIE)?.value;
  } catch {
    return null; // outside a request
  }
  if (!isTheme(want)) return null;
  const { getSession } = await import("@/lib/auth/session");
  const session = await getSession().catch(() => null);
  return session && ["admin", "super_admin"].includes(session.role) ? want : null;
});

/** What visitors see right now, previews aside. */
export const getLiveTheme = cache(async (): Promise<ThemeName> => {
  try {
    const [setting, event] = await Promise.all([getConfig<string>("site_theme"), getActiveEvent()]);
    return resolveTheme(setting, event?.theme);
  } catch {
    return site.defaultTheme;
  }
});

/** The look for this request (cached: layout and pages both ask). */
export const getSiteTheme = cache(async (): Promise<ThemeName> => (await getLookPreview()) ?? (await getLiveTheme()));
