"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

const NAV = [
  { href: "/mdbs", label: "MdBs" },
  { href: "/parties", label: "Parteien" },
  { href: "/debate", label: "Diskussion" },
  { href: "/methodik", label: "Methodik" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <header className="sticky top-0 z-40 bg-[color:var(--color-paper)]/85 backdrop-blur border-b border-[color:var(--color-hairline)]/20">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-6">
        <Link
          href="/"
          className="flex items-baseline gap-3 group"
          aria-label="Zur Startseite"
          onClick={() => setOpen(false)}
        >
          <span className="serif text-2xl leading-none font-medium tracking-tight">
            VAA
          </span>
          <span className="kicker hidden sm:inline-block">
            Bundestag · Honesty Layer
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`relative kicker px-3 py-2 transition-colors ${
                  active
                    ? "text-[color:var(--color-ink)]"
                    : "hover:text-[color:var(--color-ink)]"
                }`}
              >
                {n.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute left-2 right-2 -bottom-px h-px bg-[color:var(--color-ink)]"
                    transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          className="md:hidden mono text-[11px] uppercase tracking-wider px-3 py-2 border border-[color:var(--color-hairline)]/30 rounded-sm"
          aria-expanded={open}
          aria-label="Navigation"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Schließen" : "Menü"}
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t border-[color:var(--color-hairline)]/20 bg-[color:var(--color-paper)]">
          <ul className="max-w-[1240px] mx-auto px-5 py-2 flex flex-col">
            {NAV.map((n) => {
              const active = isActive(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`block py-3 kicker border-b border-[color:var(--color-hairline)]/10 last:border-b-0 ${
                      active ? "text-[color:var(--color-alarm)]" : ""
                    }`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}

export default SiteHeader;
