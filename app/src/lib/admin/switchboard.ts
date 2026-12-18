/**
 * The switchboard (spec/22-admin.md): the few settings people flip in a hurry,
 * and what the website is doing because of them, read in one go.
 */
import { getAllConfig } from "@/lib/system-config";
import { getActiveEvent } from "@/lib/queries/events";
import { getLiveTheme, isTheme } from "@/lib/theme";
import { eventHasEnded } from "@/lib/season-model";
import { LOOKS } from "@/config/year";
import { describeValue, settingByKey, shownValue, type SettingDef } from "@/config/settings-catalog";

/** Keys the switchboard may change. Everything else goes through Settings or the Website desk. */
export const SWITCH_KEYS = [
  "registration_paused",
  "payments_square_enabled",
  "payments_zelle_enabled",
  "card_fee_enabled",
  "home_banner_enabled",
  "post_event_mode",
] as const;

export type SwitchView = {
  key: string;
  label: string;
  help: string;
  kind: "switch" | "choice";
  value: string;
  says: string;
  options?: [string, string][];
};

export type SwitchboardView = {
  items: SwitchView[];
  look: { name: string; pinned: boolean; why: string };
  current: { id: string; name: string; over: boolean } | null;
  /** "The website is wearing the Kali Pujo look. Online registration is open…" */
  sentence: { text: string; strong?: boolean; href?: string }[];
};

const HELP: Record<string, string> = {
  registration_paused: "Every new online booking, all events",
  payments_square_enabled: "Square, online and at the desk",
  payments_zelle_enabled: "Bank transfers, checked by the treasurer",
  card_fee_enabled: "Added to card payments",
  home_banner_enabled: "The strip at the top of the homepage",
  post_event_mode: "Shown instead of Register after an event",
};

const SHORT: Record<string, [string, string][]> = {
  post_event_mode: [["auto", "By itself"], ["on", "Now"], ["off", "Never"]],
};

export async function loadSwitchboard(): Promise<SwitchboardView> {
  const [cfg, active, live] = await Promise.all([getAllConfig(), getActiveEvent().catch(() => null), getLiveTheme()]);
  const items: SwitchView[] = SWITCH_KEYS.map((key) => {
    const def = settingByKey(key) as SettingDef;
    return {
      key,
      label: key === "card_fee_enabled" ? `Card processing fee (${cfg.card_fee_percent ?? 3}%)` : key === "home_banner_enabled" ? "Homepage banner" : key === "post_event_mode" ? "Thank-you card" : def.label.replace(" (Square)", ""),
      help: HELP[key],
      kind: def.kind === "choice" ? "choice" : "switch",
      value: shownValue(def, cfg[key]),
      says: describeValue(def, cfg[key]),
      options: SHORT[key] ?? def.options,
    };
  });
  const pinned = isTheme(String(cfg.site_theme ?? ""));
  const lookName = LOOKS.find((l) => l.value === live)?.name ?? "Year-round";
  const current = active ? { id: active.id, name: active.name, over: eventHasEnded(active) } : null;
  const v = (k: string) => items.find((i) => i.key === k)!;
  const sentence: SwitchboardView["sentence"] = [
    { text: "The website is wearing the " },
    { text: lookName, strong: true, href: "/admin/website?part=look" },
    { text: pinned ? " look, pinned by hand. " : " look. " },
    { text: "Online registration is " },
    { text: v("registration_paused").value === "on" ? (current && !current.over ? "open" : "open, with nothing on sale") : "paused", strong: true, href: "/admin/settings#registration_paused" },
    { text: ". Card payments are " },
    { text: v("payments_square_enabled").value === "on" ? "on" : "off", strong: true, href: "/admin/settings#payments_square_enabled" },
    { text: " and Zelle is " },
    { text: v("payments_zelle_enabled").value === "on" ? "on" : "off", strong: true, href: "/admin/settings#payments_zelle_enabled" },
    { text: ". The homepage banner is " },
    { text: v("home_banner_enabled").value === "on" ? "showing" : "off", strong: true, href: "/admin/website?part=banner" },
    { text: "." },
  ];
  return {
    items,
    look: {
      name: lookName,
      pinned,
      why: pinned ? "Pinned by hand" : current ? `Follows the current event, ${current.name}` : "No event is current",
    },
    current,
    sentence,
  };
}
