import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/server/authSession";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();
  if (session.status === "unauthenticated") redirect("/admin/login");
  if (session.status === "unavailable") {
    return (
      <main className="locked-page">
        <div className="locked-card">
          <p className="eyebrow">PORTFOLIO CMS · AUTHENTICATION</p>
          <h1>Admin service unavailable</h1>
          <p className="locked-copy">
            The authentication service could not be reached. No admin content was loaded.
          </p>
          <Link className="button button-primary" href="/admin/login">Retry sign in</Link>
        </div>
      </main>
    );
  }
  return <AdminShell user={session.user}>{children}</AdminShell>;
}
