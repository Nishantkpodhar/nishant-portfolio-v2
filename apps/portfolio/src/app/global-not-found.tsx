import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Page Not Found | Nishant Kumar",
  description: "The requested page could not be found.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className={inter.className}>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div>
            <p
              style={{
                color: "var(--accent)",
                fontSize: "0.875rem",
                fontWeight: 600,
                letterSpacing: "0.2em",
              }}
            >
              404
            </p>
            <h1 style={{ marginTop: "1rem", fontSize: "2rem" }}>
              Page not found
            </h1>
            <p style={{ marginTop: "1rem", color: "var(--muted)" }}>
              The page you requested does not exist.
            </p>
            <Link
              href="/en"
              style={{
                display: "inline-block",
                marginTop: "2rem",
                color: "var(--accent)",
                textDecoration: "underline",
                textUnderlineOffset: "0.25em",
              }}
            >
              Return to portfolio
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
