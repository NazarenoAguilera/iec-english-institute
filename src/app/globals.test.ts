import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * La paleta vive en tres bloques: el claro, y el oscuro repetido dos veces (una para quien tiene el
 * sistema en oscuro y otra para quien lo eligió a mano). Son fáciles de desincronizar editando a
 * mano: alcanza con tocar un color y olvidarse del otro bloque para que el tema manual y el
 * automático queden distintos. Estos tests lo detectan.
 */

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

const tokens = (bloque: string) =>
  Object.fromEntries([...bloque.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));

const entre = (desde: string, hasta = "}") => {
  const inicio = css.indexOf(desde);
  expect(inicio, `no encontré el bloque "${desde}"`).toBeGreaterThan(-1);
  const resto = css.slice(inicio + desde.length);
  return resto.slice(0, resto.indexOf(hasta));
};

const claro = tokens(entre("@theme {"));
const porSistema = tokens(entre("prefers-color-scheme: dark"));
const aMano = tokens(entre(':root[data-theme="dark"] {'));

const luminancia = (hex: string) =>
  0.2126 * parseInt(hex.slice(1, 3), 16) + 0.7152 * parseInt(hex.slice(3, 5), 16) + 0.0722 * parseInt(hex.slice(5, 7), 16);

describe("paleta de colores", () => {
  it("define los mismos tokens en claro y en oscuro", () => {
    expect(Object.keys(claro).sort()).toEqual(Object.keys(aMano).sort());
  });

  it("el tema elegido a mano es idéntico al automático del sistema", () => {
    expect(aMano).toEqual(porSistema);
  });

  it("no deja ningún token con el mismo valor en los dos modos, salvo los que van sobre el azul", () => {
    // El hero es azul en los dos modos, así que lo que va encima no se invierte: `on-brand` es el
    // texto claro sobre ese azul, y `brand-ink` el texto oscuro sobre las chapas blancas que lleva.
    const fijos = ["on-brand", "brand-ink"];
    const iguales = Object.keys(claro).filter((k) => claro[k] === aMano[k] && !fijos.includes(k));
    expect(iguales).toEqual([]);
  });

  it("la escalera de niveles se oscurece al avanzar en modo claro", () => {
    const luces = [300, 400, 500, 600, 700, 800].map((n) => luminancia(claro[`brand-${n}`]));
    expect(luces.every((l, i) => i === 0 || l < luces[i - 1])).toBe(true);
  });

  it("y se aclara al avanzar en modo oscuro, que es la misma idea sobre fondo negro", () => {
    // Si no fuera monótona, un nivel intermedio se vería más avanzado que el siguiente.
    const luces = [300, 400, 500, 600, 700, 800].map((n) => luminancia(aMano[`brand-${n}`]));
    expect(luces.every((l, i) => i === 0 || l > luces[i - 1])).toBe(true);
  });

  it("invierte los neutros: lo que era fondo pasa a ser texto", () => {
    expect(luminancia(claro["slate-50"])).toBeGreaterThan(luminancia(claro["slate-900"]));
    expect(luminancia(aMano["slate-50"])).toBeLessThan(luminancia(aMano["slate-900"]));
  });

  it("mantiene el tema del sistema como estado por defecto", () => {
    // Sin este `:not`, un sistema en oscuro le ganaría a quien eligió el tema claro a mano.
    expect(css).toContain(':root:not([data-theme="light"])');
  });
});
