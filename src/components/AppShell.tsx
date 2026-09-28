"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/ui";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { logout } from "@/lib/actions/session";
import type { NavSection } from "@/lib/nav";

type ShellUser = { name: string; roleLabel: string };

type ShellNotification = { id: string; message: string; link: string; read: boolean };

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  sections,
  user,
  pathname,
  onNavigate,
}: {
  sections: NavSection[];
  user: ShellUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <Link
        href="/lobby"
        onClick={onNavigate}
        className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"
      >
        <Logo size={34} />
        <span className="text-sm font-semibold leading-tight tracking-tight text-slate-900">
          IEC English
          <br />
          Institute
        </span>
      </Link>

      <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section, index) => (
          <div key={section.title ?? index} className={index > 0 ? "mt-6" : ""}>
            {section.title && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.exact);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-brand-50 text-accent-strong"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      {active && (
                        <span className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r bg-brand-600" />
                      )}
                      <Icon name={item.icon} className="h-[18px] w-[18px]" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <Link
          href="/lobby/perfil"
          onClick={onNavigate}
          aria-current={isActive(pathname, "/lobby/perfil") ? "page" : undefined}
          title="Mi perfil"
          className={`flex items-center gap-3 rounded-xl px-2 py-2 transition ${
            isActive(pathname, "/lobby/perfil") ? "bg-brand-50" : "hover:bg-slate-50"
          }`}
        >
          <Avatar name={user.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.roleLabel}</p>
          </div>
          <Icon name="chevronRight" className="h-4 w-4 text-slate-300" />
        </Link>
        <form action={logout}>
          <button className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800">
            <Icon name="logout" className="h-[18px] w-[18px]" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  sections,
  notifications,
  unreadCount,
  footer,
  children,
}: {
  user: ShellUser;
  sections: NavSection[];
  notifications: ShellNotification[];
  unreadCount: number;
  footer: ReactNode;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-slate-50/60">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-strong focus:shadow-lg"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-surface lg:block">
        <SidebarContent sections={sections} user={user} pathname={pathname} />
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Menú"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform bg-surface shadow-xl transition-transform duration-200 lg:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        inert={!drawerOpen}
      >
        <SidebarContent
          sections={sections}
          user={user}
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
        />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-surface/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>

            <form action="/lobby/buscar" className="relative min-w-0 max-w-md flex-1">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                name="q"
                type="search"
                placeholder="Buscar clases o contenido…"
                aria-label="Buscar"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-surface focus:ring-2 focus:ring-brand-400/20"
              />
            </form>

            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <NotificationBell notifications={notifications} unreadCount={unreadCount} />
            </div>
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        {footer}
      </div>
    </div>
  );
}
