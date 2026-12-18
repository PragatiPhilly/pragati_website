# 22 — The admin overhaul and the yearly calendar

Status: built 2026-12-17. Designs: https://claude.ai/artifact/Fm5SPPuvfX1PZ2FQyKNWvu (concept A's structure, concept B's search, switchboard and Website desk).

Nothing a page or setting did before was removed; every old page keeps its logic and wears the new look.

## The shell

`app/admin/layout.tsx` → `components/admin/shell/AdminShell.tsx`, styles in `shell/admin.css` (all under `.adm`).

- Eight areas in the rail, from `NAV_GROUPS` in `lib/auth/sections.ts`: Home, Calendar, Event day, Money, People, Messages, Website, Settings. An area with more than one page gets tabs along the top.
- Phone (≤720px): a bottom tab bar with four areas and More. Tablet (≤1100px): an icon rail.
- Badges (`lib/admin/needs.ts → navBadges`): Zelle to confirm, Square checks, desk follow-ups, unanswered messages.
- Search (`/` or ⌘K): pages, every setting with its value (super admins), events, and actions. Built per role in `lib/admin/search-index.ts`; it only lists what the person may open.
- Live switches (`lib/admin/switchboard.ts`): registration, card payments, Zelle, card fee, homepage banner, thank-you card. Super admins flip them, with Undo; admins see them. Saving goes through `lib/admin/settings-save.ts`, which checks the catalog, saves only what changed and writes the activity log.
- The old page styles (festive-card, btn-primary, input…) are restyled under `.adm`; no page logic changed for this.

## Settings

`config/settings-catalog.ts` lists every setting once: its kind (switch, choice, money, number, date, text), where it lives, who sees it, and what it needs. Stored values never change type: switches stay "yes"/"no", money stays cents. `tests/settings-catalog.test.ts` checks every key the old page had is still here and that each default saves back unchanged.

- **Settings** (`/admin/settings`): payments, Zelle, membership, registration, walk-in desk, email, organization. The desk section adds four settings that could only be changed in the database before.
- **Homepage and look** (`/admin/website`, super admin only, new section `website`): a sketch of the homepage with numbered parts: the look, banner, box, schedule, caterer, thank-you card, Donate page.

## The calendar

`/admin/events` is the Calendar. Every entry is an ordinary event row; "show on the website" is `status = published`.

- Year switch, a year strip (`components/admin/calendar/YearRuler.tsx`), and a row per event with its countdown.
- **Add an event** (`?add=1` opens it): name, kind, one or several days, optional times, venue, show on website. Times left empty are stored as the whole day, 00:00 to 23:59 Eastern (`config/calendar-model.ts → calendarInstants`); the website then shows the date only (`lib/event-dates.ts → eventDateLine`).
- **Plan next year**: copies a year's events to the next, same weekday, hidden until checked, passes not copied.
- The current event's **End this event** and the next event's **Start** (spec/19, spec/21) are here, as before.

Each event has its own page (`/admin/events/[id]`) with two tabs:

- **Overview**: the getting-ready checklist (`lib/calendar.ts → eventReadiness`), show on website, online booking and each pass's switch, bookings and payments (opens them with the event lens), name/date/place, make current, take it off the calendar.
- **Details and passes**: the full event form, unchanged, with `#box` and `#passes` anchors. Saving returns to the overview.

Guards (`app/admin/events/calendar-actions.ts`):

- Dates of an event with passes move only on Details and passes, where the passes' days move with them.
- The current event can't be hidden or removed.
- An event with bookings or sold passes can't be removed.

## The public site follows the calendar

- Kinds (`config/year.ts`): Saraswati Pujo, Boishakhi Adda, Annual Picnic, Football Game, Durga Pujo, Kali Pujo, Another event. An old `music` or `home` theme reads as Another event.
- The year-round planet draws one scene per kind on the calendar (coming up, or celebrated in the last ten months) plus the open hoop for names (`worlds/planet/scenes.ts → pickScenes`; the page passes `data-plots`). Music and culture, Home, and the empty "Something new" plot are gone; so is the "thirteen festivals" heading.
- Countdowns use the calendar's dates only. The festival-day fallback (Vasant Panchami, 1 Boishakh) is gone.
- An event without passes is shown with its date but no Register button: the planet, the festival pages, `/events`, `/events/[slug]` and `/register` (which says tickets aren't on sale yet).
- The pujo homepage's hard-coded "coming soon" tablets are gone.

## Data

`lib/data-migrations.ts` job `2026-12-calendar-2027` puts the committee's 2027 calendar on the site once: six published events, dates only, no passes. It skips an event whose slug exists or whose kind already has an event in 2027.
