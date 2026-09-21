import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "@/lib/securityHeaders";

const storageOrigin = "https://abc123.supabase.co";
const production = { isProduction: true, storageOrigin };
const development = { isProduction: false, storageOrigin };

function directive(policy: string, name: string): string[] {
  const found = policy.split("; ").find((part) => part.startsWith(`${name} `));
  return found ? found.slice(name.length + 1).split(" ") : [];
}

describe("contentSecurityPolicy", () => {
  it("only loads scripts from the site itself and forbids plugins, foreign forms and framing", () => {
    const policy = contentSecurityPolicy(production);
    expect(directive(policy, "script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(directive(policy, "object-src")).toEqual(["'none'"]);
    expect(directive(policy, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(policy, "form-action")).toEqual(["'self'"]);
    expect(directive(policy, "base-uri")).toEqual(["'self'"]);
    expect(directive(policy, "connect-src")).toEqual(["'self'"]);
  });

  it("allows the class materials: PDFs from storage and YouTube/Vimeo embeds, and only those frames", () => {
    const frames = directive(contentSecurityPolicy(production), "frame-src");
    expect(frames).toContain(storageOrigin);
    expect(frames).toContain("https://www.youtube.com");
    expect(frames).toContain("https://player.vimeo.com");
    expect(frames).not.toContain("https:");
    expect(frames).not.toContain("*");
  });

  it("lets teachers link images and media hosted elsewhere over https", () => {
    const policy = contentSecurityPolicy(production);
    expect(directive(policy, "img-src")).toContain("https:");
    expect(directive(policy, "media-src")).toContain("https:");
  });

  it("does not allow eval or websockets in production, but does in development", () => {
    const prod = contentSecurityPolicy(production);
    const dev = contentSecurityPolicy(development);
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).not.toContain("ws:");
    expect(prod).toContain("upgrade-insecure-requests");
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).toContain("ws:");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
});

describe("securityHeaders", () => {
  it("adds the usual protective headers", () => {
    const headers = Object.fromEntries(securityHeaders(production).map((h) => [h.key, h.value]));
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(headers["Content-Security-Policy"]).toBeTruthy();
  });

  it("does not send HSTS while developing on http", () => {
    expect(securityHeaders(development).some((h) => h.key === "Strict-Transport-Security")).toBe(false);
  });
});
