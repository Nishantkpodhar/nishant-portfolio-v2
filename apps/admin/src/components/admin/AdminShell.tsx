"use client";

import {
  LogOut,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { adminAuthApi, type AdminIdentity } from "@/lib/api/adminAuthApi";

import { adminNavigation } from "./navigation";

interface ToastMessage {
  id: number;
  title: string;
  kind: "success" | "error";
}

const ToastContext = createContext<(title: string, kind?: ToastMessage["kind"]) => void>(
  () => undefined,
);

export function useAdminToast() {
  return useContext(ToastContext);
}

function PageTitle({ pathname }: { pathname: string }) {
  const item = adminNavigation.find((entry) => entry.href === pathname);
  return item?.label ?? "Portfolio CMS";
}

export function AdminShell({
  children,
  user,
}: {
  children: ReactNode;
  user: AdminIdentity;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((title: string, kind: ToastMessage["kind"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, title, kind }]);
    window.setTimeout(
      () => setToasts((current) => current.filter((toast) => toast.id !== id)),
      4500,
    );
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      router.replace("/admin/login?expired=1");
    };
    window.addEventListener("admin:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("admin:unauthorized", handleUnauthorized);
  }, [router]);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await adminAuthApi.logout();
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not end the admin session.",
        "error",
      );
    } finally {
      setSigningOut(false);
    }
  };

  const title = <PageTitle pathname={pathname} />;

  return (
    <ToastContext.Provider value={notify}>
      <div className="admin-layout">
        <button
          className="mobile-menu-button"
          type="button"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        {mobileOpen && (
          <button
            className="mobile-scrim"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
          <Link className="brand" href="/admin" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark">N</span>
            <span><strong>Portfolio</strong><small>CONTENT STUDIO</small></span>
          </Link>
          <div className="sidebar-label">WORKSPACE</div>
          <nav aria-label="Admin navigation" className="sidebar-nav">
            {adminNavigation.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`nav-link ${active ? "nav-link-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="sidebar-footer">
            <span className="online-dot" />
            <span>Signed in as {user.email}</span>
          </div>
        </aside>
        <div className="admin-main">
          <header className="topbar">
            <div className="topbar-title">
              <span className="topbar-eyebrow">CONTENT MANAGEMENT</span>
              <h1>{title}</h1>
            </div>
            <div className="admin-session">
              <span className="session-badge"><span className="online-dot" /> AUTHENTICATED</span>
              <span className="admin-name">{user.displayName}</span>
              <button
                className="button button-quiet signout-button"
                type="button"
                onClick={() => void signOut()}
                disabled={signingOut}
              >
                <LogOut size={15} aria-hidden="true" />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </header>
          <main className="page-content">{children}</main>
        </div>
        <div className="toast-region" aria-live="polite" aria-atomic="false">
          {toasts.map((toast) => (
            <div className={`toast toast-${toast.kind}`} key={toast.id} role="status">
              <span className="toast-icon">{toast.kind === "success" ? "✓" : "!"}</span>
              <span>{toast.title}</span>
            </div>
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
