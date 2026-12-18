"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/admin/Icon";
import CommandPalette from "./CommandPalette";
import Switchboard from "./Switchboard";
import { NAV_GROUPS, sectionForPath, type NavGroupKey, type Section } from "@/lib/auth/sections";
import type { FindItem } from "@/lib/admin/search-index";
import type { SwitchboardView } from "@/lib/admin/switchboard";

export type ShellSection = Section & { badge?: number };

const ROLE_WORDS: Record<string, string> = { super_admin: "Super admin", admin: "Admin", volunteer: "Volunteer", member: "Member" };
/** On a phone, these areas get a tab of their own (if the person can open them); the rest are under More. */
const PHONE_FIRST: NavGroupKey[] = ["home", "calendar", "eventday", "money", "people", "messages", "website", "settings"];

/**
 * The admin around every page (spec/22-admin.md):
 *  - computer: the eight areas down the left, the area's pages as tabs on top
 *  - tablet: the same menu folded to icons
 *  - phone: four areas in a bar at the bottom, the rest under More
 * plus the search box ("/" or Ctrl/⌘-K) and the live switches, everywhere.
 */
export default function AdminShell({
  sections,
  user,
  index,
  switchboard,
  canFlip,
  logout,
  children,
}: {
  sections: ShellSection[];
  user: { name: string; email: string; role: string };
  index: FindItem[];
  switchboard: SwitchboardView | null;
  canFlip: boolean;
  logout: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const [palette, setPalette] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const here = sectionForPath(pathname, sections);
  const areas = useMemo(
    () =>
      NAV_GROUPS.map((g) => {
        const items = sections.filter((s) => s.group === g.key);
        return { ...g, items, href: items[0]?.href, badge: items.reduce((n, s) => n + (s.badge ?? 0), 0) };
      }).filter((a) => a.items.length > 0),
    [sections],
  );
  const area = areas.find((a) => a.key === here?.group) ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPalette(true);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setPalette(true);
      } else if (e.key === "Escape") {
        setDrawer(false);
        setMore(false);
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  useEffect(() => {
    setMore(false);
    setDrawer(false);
  }, [pathname]);

  const phoneTabs = PHONE_FIRST.map((k) => areas.find((a) => a.key === k)).filter(Boolean).slice(0, 4) as typeof areas;
  const underMore = areas.filter((a) => !phoneTabs.includes(a));
  const initials = (user.name || user.email || "?").trim().charAt(0);

  return (
    <div className="a-shell">
      <nav className="a-rail" aria-label="Admin areas">
        <Link className="a-brand" href={areas[0]?.href ?? "/admin"} aria-label="Pragati admin, home">
          <b>Pragati</b>
          <span>প্রগতি</span>
        </Link>
        <div className="a-nav">
          {areas.map((a) => (
            <Link key={a.key} href={a.href!} aria-current={a.key === area?.key ? "page" : undefined} title={a.about}>
              <Icon name={a.icon} />
              <span>{a.label}</span>
              {a.badge > 0 && <span className="a-badge" aria-label={`${a.badge} waiting`}>{a.badge}</span>}
            </Link>
          ))}
        </div>
        <div className="a-me">
          <span className="a-av" aria-hidden>{initials}</span>
          <div style={{ minWidth: 0 }}>
            <b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name || user.email}</b>
            <small>{ROLE_WORDS[user.role] ?? user.role}</small>
          </div>
          <form action={logout}>
            <button className="a-iconbtn" type="submit" aria-label="Sign out" title="Sign out"><Icon name="logout" size={18} /></button>
          </form>
        </div>
      </nav>

      <div className="a-col">
        <header className="a-top" data-scrolled={scrolled ? "1" : "0"}>
          <span className="a-where">
            {area && <Icon name={area.icon} />}
            <span>{area?.label ?? "Admin"}</span>
          </span>
          <button type="button" className="a-find" onClick={() => setPalette(true)} aria-label="Find a page, a setting or an event">
            <Icon name="search" size={18} />
            <span>Find a page, a setting or an event</span>
            <kbd className="a-kbd">/</kbd>
          </button>
          {switchboard && (
            <button type="button" className="a-pillbtn" onClick={() => setDrawer(true)} aria-label="Live switches">
              <Icon name="switch" size={18} />
              <span className="a-lbl">Live switches</span>
            </button>
          )}
          <a className="a-iconbtn" href="/" target="_blank" rel="noopener" aria-label="Open the website in a new tab" title="Open the website">
            <Icon name="external" size={18} />
          </a>
        </header>

        {area && area.items.length > 1 && (
          <nav className="a-tabs" aria-label={`${area.label} pages`}>
            {area.items.map((s) => (
              <Link key={s.key} href={s.href} aria-current={s.key === here?.key ? "page" : undefined}>
                {s.label}
                {(s.badge ?? 0) > 0 && <span className="a-badge">{s.badge}</span>}
              </Link>
            ))}
          </nav>
        )}

        <main className="a-main" key={here?.key ?? pathname}>
          {children}
        </main>
      </div>

      <nav className="a-tabbar" aria-label="Admin areas">
        {phoneTabs.map((a) => (
          <Link key={a.key} href={a.href!} aria-current={a.key === area?.key ? "page" : undefined}>
            <Icon name={a.icon} size={22} />
            {a.label}
            {a.badge > 0 && <span className="a-badge">{a.badge}</span>}
          </Link>
        ))}
        {(
          <button type="button" onClick={() => setMore(true)} aria-expanded={more} aria-current={underMore.some((a) => a.key === area?.key) ? "page" : undefined}>
            <Icon name="more" size={22} />
            More
            {underMore.reduce((n, a) => n + a.badge, 0) > 0 && <span className="a-badge">{underMore.reduce((n, a) => n + a.badge, 0)}</span>}
          </button>
        )}
      </nav>

      {more && (
        <>
          <div className="a-sheet-scrim" onClick={() => setMore(false)} />
          <div className="a-sheet" role="dialog" aria-modal="true" aria-label="Everything in the admin">
            <span className="a-grab" />
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span className="a-av" aria-hidden>{initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{user.name || user.email}</b>
                <p className="a-sm" style={{ margin: 0 }}>{ROLE_WORDS[user.role] ?? user.role}</p>
              </div>
              <form action={logout}><button className="a-btn sm" type="submit">Sign out</button></form>
            </div>
            {areas.map((a) => (
              <div key={a.key} style={{ marginTop: 14 }}>
                <p className="a-sm" style={{ fontWeight: 700, margin: "0 0 6px" }}>{a.label}</p>
                <div className="a-card a-list">
                  {a.items.map((s) => (
                    <Link key={s.key} href={s.href} className="a-set" style={{ padding: "12px 14px", textDecoration: "none", color: "inherit" }} aria-current={s.key === here?.key ? "page" : undefined}>
                      <Icon name={s.icon} />
                      <span className="a-what"><b>{s.label}</b></span>
                      {(s.badge ?? 0) > 0 && <span className="a-badge">{s.badge}</span>}
                      <Icon name="chevron" size={16} />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {drawer && switchboard && (
        <>
          <div className="a-sheet-scrim" onClick={() => setDrawer(false)} />
          <aside className="a-drawer" role="dialog" aria-modal="true" aria-label="Live switches">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <h2 className="a-h2" style={{ flex: 1 }}>Live switches</h2>
              <button type="button" className="a-iconbtn" onClick={() => setDrawer(false)} aria-label="Close"><Icon name="close" size={18} /></button>
            </div>
            <p className="a-sub" style={{ margin: "0 0 14px" }}>
              {switchboard.sentence.map((p, i) => (p.strong ? <b key={i}>{p.text}</b> : <span key={i}>{p.text}</span>))}
            </p>
            <Switchboard view={switchboard} canFlip={canFlip} compact />
          </aside>
        </>
      )}

      <CommandPalette items={index} open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
