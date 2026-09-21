"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { markAllNotificationsRead } from "@/lib/actions/notifications";
import { Icon } from "@/components/Icon";

type NotificationItem = {
  id: string;
  message: string;
  link: string;
  read: boolean;
};

const DROPDOWN_WIDTH = 340;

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

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function toggleOpen() {
    const next = !open;
    if (next && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const width = Math.min(DROPDOWN_WIDTH, window.innerWidth - 32);
      const left = Math.min(rect.right - width, window.innerWidth - width - 16);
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
        aria-label={`Notificaciones${unreadCount > 0 ? `, ${unreadCount} sin leer` : ""}`}
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <Icon name="bell" className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && position && (
        <div
          style={{ top: position.top, left: position.left, width: Math.min(DROPDOWN_WIDTH, 360) }}
          className="fixed z-50 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <p className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">
            Notificaciones
          </p>
          <div className="flex max-h-96 flex-col overflow-y-auto p-1.5">
            {notifications.length === 0 && (
              <p className="px-3 py-8 text-center text-sm text-slate-400">No tenés notificaciones.</p>
            )}
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.link}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-3 py-2.5 text-sm leading-snug transition hover:bg-sky-50 ${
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
