import "@/components/admin/shell/admin.css";
import { getSession } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { SECTIONS, sectionsForRole } from "@/lib/auth/access";
import AdminShell, { type ShellSection } from "@/components/admin/shell/AdminShell";
import { buildSearchIndex } from "@/lib/admin/search-index";
import { loadSwitchboard } from "@/lib/admin/switchboard";
import { navBadges } from "@/lib/admin/needs";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  // Nav = the sections this role may open (matrix set in Roles & access;
  // super admins see everything; each page enforces its own access too).
  const allowed = session ? await sectionsForRole(session.role) : [];
  const badges = await navBadges();
  const sections: ShellSection[] = SECTIONS.filter((s) => allowed.includes(s.key)).map((s) => ({ ...s, badge: badges[s.key] }));
  const staff = !!session && ["admin", "super_admin"].includes(session.role);
  const [index, switchboard] = await Promise.all([
    session ? buildSearchIndex(session.role, allowed).catch(() => []) : Promise.resolve([]),
    staff ? loadSwitchboard().catch(() => null) : Promise.resolve(null),
  ]);

  return (
    <div className="adm" data-admin data-force-light>
      {/* The admin's own type: Anek, for Bengali and Latin alike. */}
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@400..700&family=Anek+Latin:wdth,wght@75..100,400..800&display=swap"
      />
      <AdminShell
        sections={sections}
        user={{ name: session?.name ?? "", email: session?.email ?? "", role: session?.role ?? "" }}
        index={index}
        switchboard={switchboard}
        canFlip={session?.role === "super_admin"}
        logout={logoutAction}
      >
        {children}
      </AdminShell>
    </div>
  );
}
