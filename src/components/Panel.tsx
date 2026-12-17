import type { ReactNode } from "react";

const corner = "pointer-events-none absolute size-2.5 border-phosphor/60";

export function Panel({
  children,
  className = "",
  label,
  right,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  right?: ReactNode;
}) {
  return (
    <section className={`relative border border-edge bg-panel ${className}`}>
      <span className={`${corner} -top-px -left-px border-t border-l`} aria-hidden />
      <span className={`${corner} -top-px -right-px border-t border-r`} aria-hidden />
      <span className={`${corner} -bottom-px -left-px border-b border-l`} aria-hidden />
      <span className={`${corner} -right-px -bottom-px border-r border-b`} aria-hidden />
      {(label || right) && (
        <div className="scanlines flex items-center justify-between gap-3 border-b border-edge px-4 py-2">
          {label && <h2 className="font-pixel text-[11px] tracking-[0.2em] text-muted uppercase">{label}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
