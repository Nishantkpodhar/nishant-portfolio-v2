"use client";

import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { AdminAuthError, adminAuthApi } from "@/lib/api/adminAuthApi";
import { adminLoginSchema } from "@/lib/forms/authValidation";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void adminAuthApi.refresh().then(() => {
        if (active) {
          router.replace("/admin");
          router.refresh();
        }
      }).catch((error: unknown) => {
        if (active) {
          setNotice(
            error instanceof AdminAuthError && error.statusCode >= 500
              ? "The authentication service is unavailable. Try again shortly."
              : "",
          );
          setCheckingSession(false);
        }
      });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setNotice("Enter a valid email address and password.");
      return;
    }

    setSubmitting(true);
    setNotice("");
    try {
      await adminAuthApi.login(parsed.data.email, parsed.data.password);
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setNotice(
        error instanceof AdminAuthError && error.statusCode === 401
          ? "Invalid email or password."
          : error instanceof Error
            ? error.message
            : "Sign in failed. Try again.",
      );
    } finally {
      setPassword("");
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="brand-mark">N</span>
          <span><strong>Portfolio</strong><small>CONTENT STUDIO</small></span>
        </div>
        <div className="login-icon"><LockKeyhole size={22} aria-hidden="true" /></div>
        <p className="eyebrow">SECURE ADMIN ACCESS</p>
        <h1 id="login-title">Sign in to your workspace</h1>
        <p className="login-copy">Use the administrator account provisioned for this portfolio.</p>

        {checkingSession ? (
          <div className="login-checking" role="status">
            <span className="spinner" /> Checking your session…
          </div>
        ) : (
          <form className="login-form" onSubmit={(event) => void submit(event)}>
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {notice && <p className="login-error" role="alert">{notice}</p>}
            <button className="button button-primary login-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
        <p className="login-security-note">
          Sessions use secure, HttpOnly cookies. Authentication tokens are never stored in browser storage.
        </p>
      </section>
    </main>
  );
}
