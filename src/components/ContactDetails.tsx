import { phoneHref, type ContactInfo } from "@/lib/contact";

const linkClass = "hover:text-accent-strong hover:underline";

/** Los datos de contacto que la administración cargó; los campos vacíos no se muestran. */
export function ContactDetails({ info }: { info: ContactInfo }) {
  return (
    <>
      {info.address && <p>{info.address}</p>}
      {info.phone && (
        <p>
          <a href={phoneHref(info.phone)} className={linkClass}>
            {info.phone}
          </a>
        </p>
      )}
      {info.email && (
        <p>
          <a href={`mailto:${info.email}`} className={linkClass}>
            {info.email}
          </a>
        </p>
      )}
      {info.hours && <p>{info.hours}</p>}
    </>
  );
}
