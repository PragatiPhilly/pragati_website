# 21 — Year-round worlds and the "event done" switch

Status: built 2026-12-17.

Three new looks join Durga and Kali, and the site now has somewhere to rest between festivals.

| Look (`site_theme` / `data-theme`) | World | When |
| --- | --- | --- |
| `yearround` | নকশি পৃথিবী, the stitched planet | no current event; picnics, sports, music nights, anything new |
| `saraswati` | মানস সরোবর, the lotus lake | current event is Saraswati Pujo |
| `boishakh` | বৈশাখী নদী, the first boat of the year | current event is Poila Boishakh |
| `durga`, `kali` | the classic pages, unchanged | current event is Durga / Kali Pujo |

## How the look is chosen

`lib/theme.ts → resolveTheme(site_theme, currentEvent.theme)`

1. A pinned look (Admin → Settings → Website look) wins.
2. Otherwise the current event's kind decides (`config/year.ts`).
3. No current event, or a kind with no look of its own → `yearround`. (Before this spec it was Durga.)

Ending an event, or starting the next one, always sets `site_theme` back to `auto`.

**Preview** puts a look on for one admin: a cookie (`pragati_look_preview`, 4 hours) that only counts while an admin is signed in on that browser.

## The switch

Admin → Events (and Settings → Website look) → **End this event**. `lib/seasons.ts → endCurrentEvent`:

1. files stray donations and dues under the event and freezes its numbers, exactly as "Close & start next" does (spec/19);
2. leaves no event current (`active_event_slug = ""`) and the look on automatic, so the planet comes on;
3. if the event's end time is still ahead, ends it now, so registration closes and it lists as past. The old end time is kept in the archive;
4. optionally turns "Pujo Sponsorship" back into "Donate".

Undo: **Make current again** on the event. Its end time comes back too. Nothing is ever deleted.
Money that arrives while nothing is current belongs to the next event that is started (unfiled = current, spec/19).
`/register` with nothing current says so instead of 404ing.

## One list for the year: `src/config/year.ts`

Each entry is a kind of event: what an admin can pick, which look it brings, which plot of the planet it owns, its words, its card picture. Stored in `events.theme`.

To add a kind (say, a film club):

1. add it to `YEAR`;
2. add a `Scene` at the same position in `src/worlds/planet/scenes.ts`, plus its month in `MONTHS` and colours in `PLOTS`;
3. add its sky to `DESK` in `src/worlds/planet/index.ts` (`"plot-9": near(9, …)`);
4. add a picture at `public/worlds/plot-<value>.webp` (800×600).

`tests/theme.test.ts` fails if the list and the scenes stop matching or a picture is missing. Events of kind "Something new" need none of this: they show on the last plot.

`FESTIVAL_DAYS` in the same file holds the dates the countdown uses before Pragati's own date exists. **Add 2028's.**

## Words

`src/config/festivals.ts` has every sentence of the two festival pages. `rites` (how the day usually runs) shows without times until a schedule is saved in Admin → Pujo schedule, which replaces it. `dishes` and `feastText` are general, not a menu.

## Code

```
src/worlds/            browser only; never import from a server component
  engine.ts            one loop, scroll and pointer, quality, clean-up, the camera walk
  water.ts             ripples, mirror, sky (three.js)
  lake.ts  river.ts    the two festival worlds
  folk.ts              shared drawings: people, owl, horse, dhak, kite, alpona…
  planet/              scenes (drawings) → sew (stitches) → gl (shaders) → index
  start.ts             loads one world and stops it
src/components/worlds/ FestivalHome, PlanetHome, WorldStage (the only client entry)
src/styles/worlds.css  skins; everything is under .world
```

- A section's `data-stop="name"` is a camera position in that world's `DESK` / `PHONE` table. Unknown names are skipped.
- `clearOpening` (`water.ts`) lifts the picture on short windows so the opening panel never covers the word on the water. If the word is moved or resized, update the two numbers passed to it.
- WebGL runs on the homepage only. Other pages, and browsers without WebGL2, get a still (`public/worlds/still-*.jpg`).
- The engine lowers its own resolution when frames run slow, stops in hidden tabs, and holds still for people who prefer reduced motion.
- three.js is loaded only by the two water worlds. The planet is plain WebGL2, because it is the page people land on most.
- Staff screens keep their own colours and type whatever the look is (`data-force-light`).

## Not done

- Not measured on a real phone or a real graphics card; checked in software rendering only.
- Bengali lines and the pranam mantra need a reader from the committee.
- Durga in this style is an idea for 2027, not built. The current Durga look stays until then.
