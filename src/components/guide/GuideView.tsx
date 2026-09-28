import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { parseInline } from "@/lib/guides/inline";
import type { CalloutTone, ChipTone, Guide, GuideBlock, GuideSection } from "@/content/guides/types";

type Variant = "friendly" | "pro";

const CHIP_CLASS: Record<ChipTone, string> = {
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  sky: "bg-brand-50 text-accent-strong ring-brand-200",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  orange: "bg-orange-200 text-slate-900 ring-orange-300",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

const CALLOUT_STYLE: Record<CalloutTone, { box: string; title: string; icon: "check" | "alert" | "help"; label: string }> = {
  tip: { box: "border-emerald-200 bg-emerald-50/70", title: "text-emerald-800", icon: "check", label: "Consejo" },
  info: { box: "border-brand-200 bg-brand-50/70", title: "text-accent-strong", icon: "help", label: "Importante" },
  warning: { box: "border-amber-200 bg-amber-50/80", title: "text-amber-800", icon: "alert", label: "Atención" },
};

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((segment, index) =>
        segment.bold ? (
          <strong key={index} className="font-semibold text-slate-900">
            {segment.text}
          </strong>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

function Block({ block, variant }: { block: GuideBlock; variant: Variant }) {
  const friendly = variant === "friendly";
  const body = friendly ? "text-base leading-7" : "text-[15px] leading-7";

  switch (block.type) {
    case "p":
      return (
        <p className={`${body} text-slate-600`}>
          <Inline text={block.text} />
        </p>
      );

    case "heading":
      return <h3 className="mt-4 text-base font-semibold text-accent-strong">{block.text}</h3>;

    case "list":
      return (
        <ul className="flex flex-col gap-2.5">
          {block.items.map((item) => (
            <li key={item} className={`flex gap-3 ${body} text-slate-600`}>
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              <span>
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className="flex flex-col">
          {block.items.map((item, index) => (
            <li key={item.title} className="relative flex gap-4 pb-5 last:pb-0">
              {index < block.items.length - 1 && (
                <span className="absolute left-[15px] top-9 h-[calc(100%-2rem)] w-px bg-brand-100" aria-hidden="true" />
              )}
              <span
                className={`z-10 flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white ${
                  friendly ? "h-8 w-8 text-sm shadow-sm shadow-brand-600/30" : "h-8 w-8 text-sm"
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className={`font-semibold text-slate-900 ${friendly ? "text-base" : "text-[15px]"}`}>{item.title}</p>
                {item.text && (
                  <p className={`mt-0.5 ${body} text-slate-600`}>
                    <Inline text={item.text} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      );

    case "callout": {
      const style = CALLOUT_STYLE[block.tone];
      return (
        <div className={`flex gap-3 rounded-2xl border p-4 ${style.box}`}>
          <Icon name={style.icon} className={`mt-1 h-5 w-5 ${style.title}`} />
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${style.title}`}>{block.title ?? style.label}</p>
            <p className="mt-1 text-[15px] leading-7 text-slate-700">
              <Inline text={block.text} />
            </p>
          </div>
        </div>
      );
    }

    case "table":
      return (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="bg-brand-700 text-white">
                {block.head.map((label, i) => (
                  <th
                    key={label}
                    style={block.widths ? { width: `${block.widths[i]}%` } : undefined}
                    className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="align-top odd:bg-surface even:bg-slate-50/60">
                  {row.map((cell, i) => (
                    <td key={i} className="px-4 py-3 leading-6 text-slate-600">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "legend":
      return (
        <ul className="grid gap-3 sm:grid-cols-2">
          {block.items.map((item) => (
            <li key={item.chip} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-surface px-3 py-2.5">
              <span
                className={`inline-flex min-w-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset ${CHIP_CLASS[item.tone]}`}
              >
                {item.chip}
              </span>
              <span className="text-sm leading-5 text-slate-600">{item.text}</span>
            </li>
          ))}
        </ul>
      );

    case "faq":
      return (
        <div className="flex flex-col gap-2.5">
          {block.items.map((item) => (
            <details key={item.q} className="group rounded-2xl border border-slate-200 bg-surface open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[15px] font-semibold text-slate-900 marker:hidden [&::-webkit-details-marker]:hidden">
                {item.q}
                <Icon name="chevronDown" className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <p className="px-4 pb-4 text-[15px] leading-7 text-slate-600">
                <Inline text={item.a} />
              </p>
            </details>
          ))}
        </div>
      );
  }
}

function Section({ section, number, variant }: { section: GuideSection; number: number; variant: Variant }) {
  const friendly = variant === "friendly";

  return (
    <section
      id={section.id}
      className={`scroll-mt-24 rounded-3xl border border-slate-200 bg-surface shadow-sm ${friendly ? "p-6 sm:p-8" : "p-6 sm:p-7"}`}
    >
      <header className="flex items-start gap-4">
        {friendly ? (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-accent">
            <Icon name={section.icon} className="h-6 w-6" />
          </span>
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-base font-semibold text-white">
            {number}
          </span>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {friendly && <span className="text-xs font-semibold uppercase tracking-wider text-accent">Paso {number}</span>}
            {section.adminOnly && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                Solo administración
              </span>
            )}
          </div>
          <h2 className={`font-semibold tracking-tight text-slate-900 ${friendly ? "text-2xl" : "text-xl"}`}>{section.title}</h2>
        </div>
      </header>

      {section.intro && (
        <p className={`mt-4 ${friendly ? "text-base" : "text-[15px]"} leading-7 text-slate-600`}>
          <Inline text={section.intro} />
        </p>
      )}

      <div className="mt-5 flex flex-col gap-5">
        {section.blocks.map((block, index) => (
          <Block key={index} block={block} variant={variant} />
        ))}
      </div>
    </section>
  );
}

function TableOfContents({ guide, actions }: { guide: Guide; actions?: ReactNode }) {
  const links = (
    <ol className="flex flex-col gap-0.5">
      {guide.sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="group flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-brand-50 hover:text-accent-strong"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-semibold text-slate-500 transition group-hover:bg-brand-100 group-hover:text-accent-strong">
              {index + 1}
            </span>
            <span className="min-w-0 leading-snug">{section.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <details className="mb-6 rounded-2xl border border-slate-200 bg-surface lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
          En esta guía
          <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
        </summary>
        <div className="px-2 pb-3">{links}</div>
      </details>

      <aside className="hidden self-start lg:sticky lg:top-24 lg:block">
        <nav aria-label="Índice de la guía" className="rounded-2xl border border-slate-200 bg-surface p-3">
          <p className="px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">En esta guía</p>
          {links}
        </nav>
        {actions && <div className="mt-4">{actions}</div>}
      </aside>
    </>
  );
}

export function GuideView({ guide, variant, actions }: { guide: Guide; variant: Variant; actions?: ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
      <TableOfContents guide={guide} actions={actions} />
      <div className="flex min-w-0 flex-col gap-6">
        {guide.sections.map((section, index) => (
          <Section key={section.id} section={section} number={index + 1} variant={variant} />
        ))}
      </div>
    </div>
  );
}
