/**
 * spec/21 — the "event is done" switch: archives the current event, leaves none
 * current, and lands the site on the year-round look; undone by making the
 * event current again.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

process.env.PGLITE_DIR = "memory://end-event-tests";
process.env.APP_ENV = "test";
process.env.PAYMENTS_MODE = "test";
process.env.EMAIL_PROVIDER = "console";
process.env.TEST_EMAIL_OVERRIDE = "sayantankundu93@gmail.com";
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

import { getDb, schema } from "../src/db/client";
import { createTestSchema } from "./helpers/schema";
import { getConfig, setConfig } from "../src/lib/system-config";
import { getActiveEvent } from "../src/lib/queries/events";
import { resolveTheme } from "../src/lib/theme";
import { closeOutAndSwitch, donationEventId, endCurrentEvent, listArchives, loadAttribution } from "../src/lib/seasons";

const actor = { userId: "admin-1", name: "Admin" };
const day = 864e5;
const look = async () => resolveTheme(await getConfig("site_theme"), (await getActiveEvent())?.theme);
const add = async (slug: string, theme: string, from: number, to: number) => {
  const [e] = await getDb().insert(schema.events).values({ slug, name: slug, theme, startsAt: new Date(Date.now() + from), endsAt: new Date(Date.now() + to), status: "published", days: [] }).returning();
  return e;
};
const event = async (slug: string) => (await getDb().select().from(schema.events).where(eq(schema.events.slug, slug)))[0];

beforeAll(async () => {
  await createTestSchema();
});

describe("ending an event (spec/21)", () => {
  it("archives it, leaves nothing current, and shows the year-round look even if a look was pinned", async () => {
    await add("kali", "kali", -2 * day, -day);
    await setConfig("active_event_slug", "kali");
    await setConfig("site_theme", "kali");
    await setConfig("donation_mode", "pujo");
    const [don] = await getDb().insert(schema.donations).values({ confirmationNumber: "DON-1", donorName: "A", donorEmail: "a@x.org", amountCents: 5000, paymentMethod: "offline", status: "paid", paidAt: new Date() }).returning();

    const r = await endCurrentEvent({ genericDonations: true, actor });
    expect(r.archived).toBe("kali");
    expect(await getActiveEvent()).toBeNull();
    expect(await look()).toBe("yearround");
    expect(await getConfig("donation_mode")).toBe("generic");
    const [a] = await listArchives();
    expect(a.nextEventId).toBeNull();
    expect(a.summary.money.donations).toBe(0); // no ledger row for it in this test
    expect(donationEventId(await loadAttribution(), don.id)).toBe((await event("kali")).id);
  });

  it("refuses when nothing is current, and for an event that hasn't started", async () => {
    await expect(endCurrentEvent({ genericDonations: false, actor })).rejects.toThrow("no current event");
    await add("saraswati", "saraswati", 30 * day, 31 * day);
    await setConfig("active_event_slug", "saraswati");
    await expect(endCurrentEvent({ genericDonations: false, actor })).rejects.toThrow("hasn't started");
    expect(await look()).toBe("saraswati");
  });

  it("ended early, it counts as past at once; made current again, it gets its end time back", async () => {
    const b = await add("boishakh", "boishakh", -day, day);
    await setConfig("active_event_slug", "boishakh");
    await endCurrentEvent({ genericDonations: false, actor });
    expect(+(await event("boishakh")).endsAt).toBeLessThanOrEqual(Date.now());
    await closeOutAndSwitch(b.id, { publish: false, actor });
    expect(+(await event("boishakh")).endsAt).toBe(+b.endsAt);
    expect(await look()).toBe("boishakh");
  });

  it("starting the next event lets its own look set in", async () => {
    await setConfig("site_theme", "durga");
    await closeOutAndSwitch((await event("saraswati")).id, { publish: true, actor });
    expect(await look()).toBe("saraswati");
  });
});
