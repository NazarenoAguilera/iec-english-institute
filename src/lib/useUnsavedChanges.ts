"use client";

import { useEffect } from "react";

const DEFAULT_MESSAGE = "Hay cambios sin guardar. Si salís de esta pantalla se pierden.";

/**
 * Avisa antes de abandonar una pantalla con cambios sin guardar.
 *
 * Cubre dos salidas distintas, que el navegador trata por separado:
 * - cerrar la pestaña, recargar o ir a otro sitio, con `beforeunload` (el navegador muestra su
 *   propio cartel, no se puede personalizar el texto);
 * - hacer clic en un link de la propia plataforma, que el App Router resuelve sin recargar y por
 *   eso `beforeunload` nunca llega a dispararse.
 *
 * El clic se escucha en fase de captura para poder frenarlo antes de que lo tome el router.
 *
 * Queda afuera el botón "atrás" del navegador: en el App Router la navegación ya ocurrió cuando el
 * evento llega, así que frenarla implicaría manipular el historial y romper el botón. Es el caso
 * menos frecuente y el más riesgoso de interceptar.
 */
export function useUnsavedChanges(hasChanges: boolean, message: string = DEFAULT_MESSAGE) {
  useEffect(() => {
    if (!hasChanges) return;

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      // Firefox todavía necesita que se asigne returnValue para mostrar el cartel.
      event.returnValue = "";
    }

    function warnBeforeNavigating(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      // Ctrl/Cmd/Shift abren en otra pestaña o ventana: la pantalla actual no se pierde.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      const link = target instanceof Element ? target.closest("a") : null;
      if (!link) return;
      if (link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;

      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      // Un link a la misma pantalla no pierde nada.
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) {
        return;
      }

      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", warnBeforeUnload);
    document.addEventListener("click", warnBeforeNavigating, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      document.removeEventListener("click", warnBeforeNavigating, true);
    };
  }, [hasChanges, message]);
}
