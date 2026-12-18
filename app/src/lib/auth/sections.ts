/**
 * The admin section catalogue and how it is arranged (spec/22-admin.md).
 *
 * Deliberately a SEPARATE, DEPENDENCY-FREE module rather than part of
 * access.ts. Client components (the shell, the search box, the roles matrix)
 * need this data, and access.ts imports the session and the database —
 * importing a value from it in a "use client" file drags `fs`, `net` and `tls`
 * into the browser bundle and the page dies at runtime while `tsc` and
 * `next build` both stay silent.
 *
 * Rule: pure data and pure functions here; anything that touches the request or
 * the database stays in access.ts.
 *
 * Section KEYS never change: they are what Roles & access stores. Labels, areas
 * and icons can change freely.
 */
export type SectionKey =
  | "dashboard" | "payments" | "reconciliation" | "zelle" | "registrations" | "donations" | "members" | "events"
  | "checkin" | "scans" | "kitchen" | "foodline" | "coupons" | "live" | "announce" | "desk" | "desk_money" | "media" | "magazines" | "messages" | "emails"
  | "email_preview" | "roles" | "audit" | "settings" | "projections" | "pujo_schedule" | "website";

/**
 * The eight areas of the admin. Each is one entry in the side menu (one tab on a
 * phone) and holds the sections that answer the same question: "what is coming
 * up?" (Calendar), "it's the day" (Event day), "did the money come in?" (Money).
 */
export type NavGroupKey = "home" | "calendar" | "eventday" | "money" | "people" | "messages" | "website" | "settings";

export type IconName =
  | "home" | "calendar" | "scan" | "money" | "people" | "mail" | "website" | "settings" | "search" | "switch" | "plus"
  | "check" | "chevron" | "back" | "alert" | "lock" | "clock" | "pin" | "receipt" | "bowl" | "pot" | "coupon" | "chart"
  | "bank" | "gift" | "scale" | "hourglass" | "trend" | "ticket" | "family" | "megaphone" | "send" | "eye" | "photo"
  | "book" | "diya" | "key" | "log" | "more" | "close" | "copy" | "trash" | "spark" | "wifi" | "logout" | "external"
  | "up" | "down" | "stage";

export type NavGroup = {
  key: NavGroupKey;
  label: string;
  icon: IconName;
  /** One line under the area's name on its own page and in search. */
  about: string;
  /** Kept for older callers; every area is always shown. */
  defaultOpen: boolean;
};

export const NAV_GROUPS: NavGroup[] = [
  { key: "home", label: "Home", icon: "home", about: "What needs you, and what the website is doing now", defaultOpen: true },
  { key: "calendar", label: "Calendar", icon: "calendar", about: "This year's events, their dates, passes and prices", defaultOpen: true },
  { key: "eventday", label: "Event day", icon: "scan", about: "Everything used standing at the venue", defaultOpen: true },
  { key: "money", label: "Money", icon: "money", about: "Payments, Zelle, donations and cash still to bank", defaultOpen: true },
  { key: "people", label: "People", icon: "people", about: "Who booked, and who is a member", defaultOpen: true },
  { key: "messages", label: "Messages", icon: "mail", about: "Messages from the website, and emails we send", defaultOpen: true },
  { key: "website", label: "Website", icon: "website", about: "What visitors see: the look, the homepage, photos", defaultOpen: true },
  { key: "settings", label: "Settings", icon: "settings", about: "Rules for the whole year, the team and the log", defaultOpen: true },
];

export type Section = {
  key: SectionKey;
  label: string;
  href: string;
  icon: IconName;
  /** Which area it sits in. */
  group: NavGroupKey;
  /** What it is for, in a few plain words (search and the area tabs). */
  about: string;
  /** Other words people use for it, for search. */
  words?: string;
};

/** Every admin section, in the order shown inside each area. */
export const SECTIONS: Section[] = [
  { key: "dashboard", label: "Home", href: "/admin", icon: "home", group: "home", about: "What needs you today", words: "dashboard overview start health" },

  { key: "events", label: "Calendar", href: "/admin/events", icon: "calendar", group: "calendar", about: "Events, dates, passes, prices, start or end an event", words: "events tickets passes prices promo codes current event end event new event dates venue countdown" },

  // Pujo days at a glance: who's in, walk-ins, money, coupons, plates.
  { key: "live", label: "Right now", href: "/admin/live", icon: "chart", group: "eventday", about: "Who is in, desk money, plates served", words: "live numbers attendance" },
  { key: "checkin", label: "Scan tickets", href: "/admin/checkin", icon: "scan", group: "eventday", about: "Point the camera at a pass at the door", words: "scan desk check in qr entry gate" },
  { key: "desk", label: "Walk-in desk", href: "/admin/desk", icon: "receipt", group: "eventday", about: "Families without a booking, paying at the door", words: "walk in cash box door sale shifts follow ups offline notebook" },
  // Live plates per meal window (spec/18).
  { key: "foodline", label: "Food line", href: "/admin/food", icon: "bowl", group: "eventday", about: "Scan a pass, hand over the right plates", words: "food plates meals serving lunch dinner snacks" },
  { key: "coupons", label: "Coupons", href: "/admin/coupons", icon: "coupon", group: "eventday", about: "Food coupons each family is owed", words: "coupon desk" },
  { key: "kitchen", label: "Kitchen", href: "/admin/kitchen", icon: "pot", group: "eventday", about: "Plates booked for each meal", words: "kitchen report caterer counts" },
  { key: "scans", label: "Scan setup", href: "/admin/scans", icon: "settings", group: "eventday", about: "Which scans run, meal windows, plate colours", words: "scan setup windows meals colours colors breakfast lunch dinner snacks" },

  { key: "payments", label: "Payments", href: "/admin/payments", icon: "money", group: "money", about: "Every payment, card and Zelle", words: "ledger square card mark paid cancel" },
  { key: "zelle", label: "Zelle to confirm", href: "/admin/payments/pending-zelle", icon: "hourglass", group: "money", about: "People who say they sent a Zelle", words: "zelle queue pending verify" },
  { key: "reconciliation", label: "Square checks", href: "/admin/reconciliation", icon: "scale", group: "money", about: "Card payments that don't match our records", words: "reconciliation findings square mismatch" },
  { key: "donations", label: "Donations", href: "/admin/donations", icon: "gift", group: "money", about: "Gifts, in honour or memory, and sponsorships", words: "donate sponsorship gifts" },
  // Money the desk took that is NOT in the org account yet.
  { key: "desk_money", label: "To the bank", href: "/admin/desk/treasury", icon: "bank", group: "money", about: "Cash and cheques not yet banked, and who holds them", words: "treasury custody cash cheques deposit money to bank" },
  // The yearly budget model. Super-admin only (LOCKED_SECTIONS in access.ts).
  { key: "projections", label: "Budget", href: "/admin/projections", icon: "trend", group: "money", about: "The yearly budget and scenarios", words: "projections budget forecast p&l" },

  { key: "registrations", label: "Registrations", href: "/admin/registrations", icon: "ticket", group: "people", about: "Who booked, refunds and backups", words: "bookings tickets refund backup csv restore" },
  { key: "members", label: "Members", href: "/admin/members", icon: "family", group: "people", about: "Member families and their dues", words: "membership dues families" },

  { key: "messages", label: "Inbox", href: "/admin/messages", icon: "mail", group: "messages", about: "Messages sent from the website's contact form", words: "messages contact form questions" },
  // Email everyone coming on a day (parking, timings, changes).
  { key: "announce", label: "Email attendees", href: "/admin/announce", icon: "megaphone", group: "messages", about: "Email everyone coming on a day", words: "announce broadcast parking timings" },
  { key: "emails", label: "Sent emails", href: "/admin/emails", icon: "send", group: "messages", about: "Every email the site sent, and any that failed", words: "email log failed bounced" },
  { key: "email_preview", label: "Email previews", href: "/admin/emails/preview", icon: "eye", group: "messages", about: "See and test every email the site sends", words: "email templates test" },

  // The homepage parts and the look (super-admin only, like Settings).
  { key: "website", label: "Homepage and look", href: "/admin/website", icon: "website", group: "website", about: "The look, banner, thank-you card, caterer, Donate page", words: "homepage banner look theme thank you recap caterer donate donation wording countdown" },
  { key: "media", label: "Photos", href: "/admin/media", icon: "photo", group: "website", about: "Pictures for the homepage, events and the caterer logo", words: "photos images media gallery slideshow poster logo" },
  { key: "magazines", label: "Magazines", href: "/admin/magazines", icon: "book", group: "website", about: "The yearly magazine, by year", words: "magazine pdf" },
  // The homepage "Pujo, hour by hour" terracotta wall — timings + the flyer.
  { key: "pujo_schedule", label: "Schedule, programme and food", href: "/admin/website/event", icon: "diya", group: "website", about: "Each event's own sections: timings and flyer, who is on stage, the menu", words: "schedule nirghonto timings rituals flyer anjali programme stage food menu bhog thali" },

  { key: "settings", label: "Settings", href: "/admin/settings", icon: "settings", group: "settings", about: "Payments, membership, registration, desk rules, email", words: "settings config zelle card fee membership price pause registration email backup organization" },
  { key: "roles", label: "Team and access", href: "/admin/roles", icon: "key", group: "settings", about: "Who can sign in, and what each role can open", words: "roles access users invite password admin volunteer" },
  { key: "audit", label: "Activity log", href: "/admin/audit", icon: "log", group: "settings", about: "Who changed what, and when", words: "audit log history changes" },
];

/** Sections in `list`, arranged into their areas. Empty areas are dropped. */
export function groupSections(list: Section[]): { group: NavGroup; items: Section[] }[] {
  return NAV_GROUPS.map((group) => ({
    group,
    items: list.filter((s) => s.group === group.key),
  })).filter((g) => g.items.length > 0);
}

/** Longest matching href wins: /admin/payments/pending-zelle is Zelle, not Payments; /admin is only itself. */
export function sectionForPath(pathname: string, list: Section[] = SECTIONS): Section | null {
  return (
    list
      .filter((s) => (s.href === "/admin" ? pathname === "/admin" : pathname === s.href || pathname.startsWith(s.href + "/")))
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
