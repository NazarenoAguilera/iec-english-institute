import type { IconName } from "@/components/Icon";
import { isAdmin, isStaff, type Actor } from "@/lib/permissions";

export type NavItem = { href: string; label: string; icon: IconName; exact?: boolean };
export type NavSection = { title?: string; items: NavItem[] };

export function buildNav(user: Actor): NavSection[] {
  const staff = isStaff(user);

  const main: NavItem[] = [
    { href: "/lobby", label: "Inicio", icon: "home", exact: true },
    { href: "/lobby/contenido", label: "Contenido", icon: "book" },
    { href: "/lobby/grupos", label: staff ? "Grupos" : "Mis cursos", icon: "users" },
    { href: "/lobby/calendario", label: "Calendario", icon: "calendar" },
  ];

  if (staff) {
    main.push(
      { href: "/lobby/alumnos", label: "Alumnos", icon: "user" },
      { href: "/lobby/progreso", label: "Progreso", icon: "chart" }
    );
  }

  main.push({ href: "/lobby/ayuda", label: "Ayuda", icon: "help" });

  const sections: NavSection[] = [{ items: main }];

  if (isAdmin(user)) {
    sections.push({
      title: "Administración",
      items: [
        { href: "/lobby/administracion", label: "Panel", icon: "shield", exact: true },
        { href: "/lobby/administracion/calendario", label: "Calendario lectivo", icon: "clock" },
        { href: "/lobby/administracion/avisos", label: "Avisos de pago", icon: "card" },
        { href: "/lobby/administracion/matriculas", label: "Matrículas", icon: "key" },
        { href: "/lobby/administracion/cuentas", label: "Cuentas", icon: "users" },
      ],
    });
  }

  return sections;
}
