"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";

export const THEME_STORAGE_KEY = "iec-tema";

type Theme = "light" | "dark" | "system";

const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Theme, string> = {
  system: "Tema: el del sistema",
  light: "Tema: claro",
  dark: "Tema: oscuro",
};
const ICON = { system: "monitor", light: "sun", dark: "moon" } as const;

/**
 * Claro, oscuro o lo que diga el sistema operativo.
 *
 * Son tres estados y no dos a propósito: quien no elige nada sigue al sistema, así que la
 * plataforma acompaña el modo nocturno del teléfono sin que nadie configure nada. La preferencia
 * se guarda en el navegador de cada persona, no en su cuenta: es del dispositivo, no del usuario.
 *
 * El estado se lee del atributo `data-theme` del documento en lugar de un `useState` propio, porque
 * el script del `layout` ya lo dejó puesto antes del primer pintado. Así no hay dos fuentes de
 * verdad, y `useSyncExternalStore` resuelve solo la diferencia entre lo que se renderiza en el
 * servidor (nadie eligió nada todavía) y lo que el navegador ya tenía guardado.
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as const);

  function change() {
    const next = NEXT[theme];
    const root = document.documentElement;
    if (next === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", next);

    try {
      if (next === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Modo privado o almacenamiento bloqueado: el tema vale para esta pestaña y nada más.
    }

    for (const listener of listeners) listener();
  }

  return (
    <button
      type="button"
      onClick={change}
      title={LABEL[theme]}
      aria-label={`${LABEL[theme]}. Tocá para cambiar.`}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <Icon name={ICON[theme]} className="h-5 w-5" />
    </button>
  );
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function readTheme(): Theme {
  const attribute = document.documentElement.getAttribute("data-theme");
  return attribute === "dark" || attribute === "light" ? attribute : "system";
}
