/** Datos de contacto del instituto, editables por la administración y mostrados en el pie de página. */
export const CONTACT_FIELDS = [
  { name: "address", key: "CONTACT_ADDRESS", label: "Dirección", maxLength: 150, placeholder: "Calle 123, Ciudad" },
  { name: "phone", key: "CONTACT_PHONE", label: "Teléfono o WhatsApp", maxLength: 40, placeholder: "+54 9 11 1234-5678" },
  { name: "email", key: "CONTACT_EMAIL", label: "Email", maxLength: 120, placeholder: "contacto@tuinstituto.com" },
  { name: "hours", key: "CONTACT_HOURS", label: "Horario de atención", maxLength: 120, placeholder: "Lunes a viernes de 9 a 20 h" },
] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number]["name"];
export type ContactInfo = Record<ContactField, string>;

export const EMPTY_CONTACT: ContactInfo = { address: "", phone: "", email: "", hours: "" };

export function hasContact(info: ContactInfo): boolean {
  return CONTACT_FIELDS.some((field) => info[field.name] !== "");
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s().-]+$/;

export type ContactResult = { ok: true; values: ContactInfo } | { ok: false; error: string };

/** Limpia y valida lo que se cargó en el formulario. Un campo vacío es válido: se borra y deja de mostrarse. */
export function parseContact(input: Partial<Record<ContactField, string>>): ContactResult {
  const values = { ...EMPTY_CONTACT };

  for (const field of CONTACT_FIELDS) {
    const value = (input[field.name] ?? "").replace(/\s+/g, " ").trim();
    if (value.length > field.maxLength) {
      return { ok: false, error: `${field.label}: puede tener hasta ${field.maxLength} caracteres` };
    }
    values[field.name] = value;
  }

  if (values.email && !EMAIL_PATTERN.test(values.email)) {
    return { ok: false, error: "El email no parece válido. Revisalo (por ejemplo: contacto@tuinstituto.com)" };
  }
  if (values.phone && (!PHONE_PATTERN.test(values.phone) || values.phone.replace(/\D/g, "").length < 6)) {
    return { ok: false, error: "El teléfono solo puede tener números, espacios, +, guiones y paréntesis" };
  }

  return { ok: true, values };
}

/** "+54 9 11 1234-5678" -> "tel:+5491112345678" */
export function phoneHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned.startsWith("+") ? "+" : ""}${cleaned.replace(/\+/g, "")}`;
}
