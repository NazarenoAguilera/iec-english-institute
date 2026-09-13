"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { markAllNotificationsRead } from "@/lib/actions/notifications";

type NotificationItem = {
  id: string;
  message: string;
  link: string;
  read: boolean;
};

export function NotificationBell({
  notifications,
  unreadCount,
}: {
  notifications: NotificationItem[];
  unreadCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const DROPDOWN_WIDTH = 288;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleOpen() {
    const next = !open;
    if (next && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const left = Math.min(rect.left, window.innerWidth - DROPDOWN_WIDTH - 16);
      setPosition({ top: rect.bottom + 8, left: Math.max(16, left) });
    }
    setOpen(next);
    if (next && unreadCount > 0) {
      markAllNotificationsRead().then(() => router.refresh());
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={toggleOpen}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-base text-slate-500 transition hover:bg-slate-50"
        aria-label="Notificaciones"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && position && (
        <div
          style={{ top: position.top, left: position.left, width: DROPDOWN_WIDTH }}
          className="fixed z-20 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
        >
          <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Notificaciones
          </p>
          <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
            {notifications.length === 0 && (
              <p className="px-2 py-3 text-center text-sm text-slate-400">
                No hay notificaciones.
              </p>
            )}
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.link}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-2 py-2 text-sm transition hover:bg-sky-50 ${
                  n.read ? "text-slate-500" : "font-medium text-slate-800"
                }`}
              >
                {n.message}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
