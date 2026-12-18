# 23 — The same sections in every look

Status: built 2026-12-18. Follows 21 (year-round worlds) and 22 (admin overhaul).

The homepage used to differ by look. Durga had a schedule, a lineup and a thali. Saraswati had a hard-coded rite list, a hard-coded bhog and hard-coded tiles. Boishakh and the planet had none. Now every look draws the same sections in the same order. Each section has a switch, and the three event sections are kept per event.

## The order on the homepage

1. Hero (the look's own)
2. **Schedule**: the day hour by hour (event's own)
3. **Programme**: what's on stage (event's own)
4. **Food**: the meals and dishes (event's own)
5. About (site-wide switch)
6. Events: this year's calendar (site-wide switch)
7. People: committee and stats (site-wide switch)
8. Magazine (site-wide switch)
9. Verse (site-wide switch)
10. Membership and Donate (two site-wide switches)

Sections 2–4 belong to the featured event:
- Classic looks (Durga, Kali): the active event if it is published, otherwise the next upcoming one.
- Festival looks (Saraswati, Boishakh): the event drawn in that look.
- The planet: the current event, otherwise the next.

Each of the three also shows on that event's own page (`/events/[slug]`).

## Storage

All three sections are `system_config` rows keyed by event id. Model: `lib/event-page/model.ts` (pure, client-safe). Server: `lib/event-page/server.ts`.

- `event_schedule:<id>`: the old schedule shape plus a title.
- `event_programme:<id>`: `{on, title, titleBn, intro, items[{bn, en, text, time}], posters, perform}`.
- `event_food:<id>`: `{on, title, titleBn, intro, meals[{date, label, bn, time, dishes[{name, bn, photo, plate, kids, star, about}]}], caterer, poster}`.
- `home_sections`: `{about, events, people, magazine, verse, membership, donate}`, each on by default.

The old global `pujo_schedule` row is no longer read. Migration job `2026-12-event-sections` (in `lib/data-migrations.ts`) moves it onto the event whose dates it covers, or onto `durga-pujo-<year>`. It also gives Durga Pujo 2026 the old Durga menu and a programme with posters. It runs once and never overwrites anything. Every other event starts with all three sections off, so nothing hard-coded shows.

## When each section shows

- Schedule: switched on, has at least one day, and the hide-after date hasn't passed.
- Programme: switched on and has items or posters.
- Food: switched on, has at least one dish, and the event hasn't ended.

## The admin

**Website → Schedule, programme and food** (`/admin/website/event/[id]`):
- Pick the event, then use the tabs Schedule, Programme and Food. Each tab shows an On, Off or Empty chip.
- Each tab can start from "The usual <kind>" (Durga, Kali, Saraswati, Boishakh, picnic, sports) or copy another event's section.
- Food dishes pick a photo from the 44-dish library (`public/menu/dishes`). A dish with no photo shows a leaf plate.
- Access: section key `pujo_schedule`, now labelled "Schedule, programme and food". Admins have it by default.

**Website → Homepage and look → Sections of the page** (super admin):
- The featured event's three switches, which save at once with Undo.
- The site-wide switches.
- The order on the page.

The event checklist step "Schedule, programme and food" links to the editor.

## Looks

The data is the same everywhere; each look draws it in its own style.
- Durga and Kali use the temple-wall schedule and the thali; Kali's is laid out at night.
- Saraswati and Boishakh use glass cards: an arc for one short day, otherwise day columns, then tiles and bowls.
- The planet uses kantha patches. Its camera has three new stops (day, stage, feast) over the featured event's plot.

Durga-only touches stay only where the data asks for them. The concert posters show only for `durga-pujo-2026` or an event with uploaded posters. The Pushpanjali wording appears only for Durga.
