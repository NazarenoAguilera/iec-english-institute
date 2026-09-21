import { createHash } from "node:crypto";
import type { Guide } from "@/content/guides/types";

/** Clave del campo del PDF donde se guarda la huella del contenido con el que se generó. */
export const PDF_FINGERPRINT_KEY = "IECGuideFingerprint";

/** Huella corta del contenido de una guía: cambia si se edita cualquier texto. */
export function guideFingerprint(guide: Guide): string {
  return createHash("sha256").update(JSON.stringify(guide)).digest("hex").slice(0, 16);
}
