/**
 * The queues with a person waiting at the other end (spec/22-admin.md): shown
 * as badges in the admin's menu and as "Needs you" on Home.
 */
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db/client";

/**
 * Counts worth interrupting somebody for. Deliberately a short list: a badge on
 * every section is the same as a badge on none. Each is a queue with a person
 * waiting at the other end of it.
 *
 * Best-effort — a nav that fails to render is worse than a nav without counts.
 */
export async function navBadges(): Promise<Record<string, number>> {
  const db = getDb();
  const out: Record<string, number> = {};
  try {
    const zelle = await db
      .select({ id: schema.registrations.id })
      .from(schema.registrations)
      .where(eq(schema.registrations.status, "pending_zelle_verification"));
    if (zelle.length > 0) out.zelle = zelle.length;
  } catch {
    /* skip */
  }
  try {
    const findings = await db
      .select({ id: schema.reconciliationFindings.id })
      .from(schema.reconciliationFindings)
      .where(and(eq(schema.reconciliationFindings.status, "open")));
    if (findings.length > 0) out.reconciliation = findings.length;
  } catch {
    /* the table may not exist yet on an older database */
  }
  try {
    // Gaps the desk opened and nobody has closed: a missing email is a family
    // with no tickets, which is worth interrupting somebody for.
    const { countOpenFollowups } = await import("@/lib/desk/followups");
    const n = await countOpenFollowups();
    if (n > 0) out.desk = n;
  } catch {
    /* the desk tables may not exist yet on an older database */
  }
  try {
    // A question from the website nobody has answered.
    const open = await db.select({ id: schema.contactMessages.id }).from(schema.contactMessages).where(isNull(schema.contactMessages.handledAt));
    if (open.length > 0) out.messages = open.length;
  } catch {
    /* skip */
  }
  return out;
}

