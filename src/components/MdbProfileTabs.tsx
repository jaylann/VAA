"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

export interface MdbProfileTab {
  id: string;
  label: string;
  content: React.ReactNode;
}

interface Props {
  tabs: MdbProfileTab[];
  defaultId?: string;
}

export function MdbProfileTabs({ tabs, defaultId }: Props) {
  const router = useRouter();
  const search = useSearchParams();
  const urlTab = search?.get("tab");
  const initial =
    (urlTab && tabs.find((t) => t.id === urlTab)?.id) ??
    defaultId ??
    tabs[0]?.id;
  const [active, setActive] = useState<string>(initial ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (urlTab && urlTab !== active && tabs.find((t) => t.id === urlTab)) {
      setActive(urlTab);
    }
  }, [urlTab, tabs, active]);

  function activate(id: string) {
    setActive(id);
    const params = new URLSearchParams(search?.toString() ?? "");
    params.set("tab", id);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function onKey(e: React.KeyboardEvent, idx: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next = (idx + dir + tabs.length) % tabs.length;
      const id = tabs[next].id;
      activate(id);
      refs.current[id]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      activate(tabs[0].id);
      refs.current[tabs[0].id]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      const last = tabs[tabs.length - 1];
      activate(last.id);
      refs.current[last.id]?.focus();
    }
  }

  return (
    <div className="flex flex-col">
      <div
        role="tablist"
        aria-label="Profil-Tabs"
        className="flex items-end gap-1 border-b border-[color:var(--color-hairline)]/30 overflow-x-auto"
      >
        {tabs.map((t, i) => {
          const isActive = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${t.id}`}
              id={`tab-${t.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => activate(t.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative kicker px-4 py-3 whitespace-nowrap transition-colors ${
                isActive
                  ? "text-[color:var(--color-ink)]"
                  : "hover:text-[color:var(--color-ink)]"
              }`}
            >
              {t.label}
              {isActive && (
                <motion.span
                  layoutId="profile-tabs-indicator"
                  className="absolute left-2 right-2 -bottom-px h-[2px] bg-[color:var(--color-ink)]"
                  transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
                />
              )}
            </button>
          );
        })}
      </div>

      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`tabpanel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={t.id !== active}
          className="py-8"
        >
          {t.id === active && t.content}
        </div>
      ))}
    </div>
  );
}

export default MdbProfileTabs;
