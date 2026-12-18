/**
 * What the admin search box can find (spec/22-admin.md): every page this person
 * may open, every setting (for super admins), every event on the calendar and a
 * few actions. Built on the server per request, searched in the browser.
 */
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { getAllConfig } from "@/lib/system-config";
import { NAV_GROUPS, SECTIONS, type IconName, type SectionKey } from "@/lib/auth/sections";
import { SETTINGS, SETTINGS_ELSEWHERE, SETTING_SECTIONS, describeValue, settingHref } from "@/config/settings-catalog";
import { kindOf } from "@/config/year";
import { shortDates } from "@/lib/home";

export type FindItem = {
  id: string;
  kind: "page" | "setting" | "event" | "action";
  label: string;
  sub: string;
  href: string;
  words: string;
  icon: IconName;
  external?: boolean;
};

export async function buildSearchIndex(role: string, allowed: SectionKey[]): Promise<FindItem[]> {
  const out: FindItem[] = [];
  const can = (k: SectionKey) => allowed.includes(k);
  const area = (k: string) => NAV_GROUPS.find((g) => g.key === k)?.label ?? "";

  for (const s of SECTIONS.filter((x) => can(x.key))) {
    out.push({ id: `p:${s.key}`, kind: "page", label: s.label, sub: `${area(s.group)}: ${s.about}`, href: s.href, words: `${s.words ?? ""} ${area(s.group)}`, icon: s.icon });
  }

  if (role === "super_admin") {
    const cfg = await getAllConfig().catch(() => ({}) as Record<string, unknown>);
    for (const d of SETTINGS) {
      const sec = SETTING_SECTIONS.find((x) => x.key === d.section)!;
      const place = sec.page === "website" ? "Website" : "Settings";
      out.push({
        id: `s:${d.key}`,
        kind: "setting",
        label: d.label,
        sub: `${place}, ${sec.title}. Now: ${describeValue(d, (cfg as Record<string, unknown>)[d.key])}`,
        href: settingHref(d),
        words: `${d.words ?? ""} ${sec.title} ${d.help ?? ""}`,
        icon: d.kind === "switch" ? "switch" : "settings",
      });
    }
  }
  for (const e of SETTINGS_ELSEWHERE) {
    const target = SECTIONS.filter((s) => e.href.startsWith(s.href)).sort((a, b) => b.href.length - a.href.length)[0];
    if (target && can(target.key)) out.push({ id: `x:${e.label}`, kind: "setting", label: e.label, sub: e.where, href: e.href, words: e.words, icon: "settings" });
  }

  if (can("events")) {
    try {
      const events = await getDb().select().from(schema.events).orderBy(desc(schema.events.startsAt));
      const now = new Date();
      for (const e of events) {
        out.push({
          id: `e:${e.id}`,
          kind: "event",
          label: e.name,
          sub: `${shortDates(e, now)}${e.status === "published" ? "" : `, ${e.status === "draft" ? "hidden from the website" : e.status}`}`,
          href: `/admin/events/${e.id}`,
          words: `${kindOf(e.theme).en} ${e.nameBengali ?? ""} ${e.venueName ?? ""} event`,
          icon: "calendar",
        });
      }
    } catch {
      /* search still works without events */
    }
    out.push({ id: "a:add", kind: "action", label: "Add an event to the calendar", sub: "Calendar", href: "/admin/events?add=1", words: "new event create add", icon: "plus" });
  }
  out.push({ id: "a:site", kind: "action", label: "Open the website", sub: "In a new tab", href: "/", words: "public site homepage view", icon: "external", external: true });
  return out;
}
