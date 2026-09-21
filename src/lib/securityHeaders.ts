export type HeaderEntry = { key: string; value: string };

/** Sitios desde los que se pueden incrustar videos en las clases (los enlaces de YouTube y Vimeo). */
const VIDEO_EMBEDS = ["https://www.youtube.com", "https://www.youtube-nocookie.com", "https://player.vimeo.com"];

/**
 * Política de contenido: la página solo carga código propio, no se puede mostrar
 * dentro de otro sitio y solo se incrustan los videos y PDFs esperados.
 *
 * Los scripts en línea siguen permitidos porque Next.js los usa para armar la
 * página; una política con nonce sería más estricta pero obliga a cambiar cómo se
 * generan todas las respuestas. Las imágenes y medios de cualquier sitio https se
 * permiten porque los profesores pueden cargar enlaces a material externo.
 */
export function contentSecurityPolicy(options: { isProduction: boolean; storageOrigin: string }): string {
  const { isProduction, storageOrigin } = options;

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // En desarrollo, React necesita eval para mostrar errores y la recarga en caliente usa websockets.
    "script-src": ["'self'", "'unsafe-inline'", ...(isProduction ? [] : ["'unsafe-eval'"])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "media-src": ["'self'", "blob:", "https:"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...(isProduction ? [] : ["ws:", "wss:"])],
    "frame-src": ["'self'", storageOrigin, ...VIDEO_EMBEDS],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  const parts = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (isProduction) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(options: { isProduction: boolean; storageOrigin: string }): HeaderEntry[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    ...(options.isProduction
      ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
      : []),
  ];
}
