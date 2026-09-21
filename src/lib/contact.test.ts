import { describe, expect, it } from "vitest";
import { EMPTY_CONTACT, hasContact, parseContact, phoneHref } from "@/lib/contact";

describe("parseContact", () => {
  it("trims, collapses spaces and accepts empty fields", () => {
    const result = parseContact({ address: "  Av.  Mitre   123 ", phone: "", email: " info@iec.com.ar " });
    expect(result).toEqual({
      ok: true,
      values: { address: "Av. Mitre 123", phone: "", email: "info@iec.com.ar", hours: "" },
    });
  });

  it("rejects an invalid email", () => {
    const result = parseContact({ email: "info@iec" });
    expect(result.ok).toBe(false);
  });

  it("rejects phones with letters or too few digits, but accepts usual formats", () => {
    expect(parseContact({ phone: "llamar al 4444" }).ok).toBe(false);
    expect(parseContact({ phone: "12-3" }).ok).toBe(false);
    expect(parseContact({ phone: "+54 (9) 11 1234-5678" }).ok).toBe(true);
    expect(parseContact({ phone: "0341 456-7890" }).ok).toBe(true);
  });

  it("rejects text longer than the field allows", () => {
    const result = parseContact({ address: "x".repeat(151) });
    expect(result).toMatchObject({ ok: false });
  });
});

describe("hasContact", () => {
  it("is false until at least one field is filled", () => {
    expect(hasContact(EMPTY_CONTACT)).toBe(false);
    expect(hasContact({ ...EMPTY_CONTACT, hours: "Lunes a viernes" })).toBe(true);
  });
});

describe("phoneHref", () => {
  it("builds a dialable link", () => {
    expect(phoneHref("+54 9 11 1234-5678")).toBe("tel:+5491112345678");
    expect(phoneHref("0341 456-7890")).toBe("tel:03414567890");
  });
});
