/** Fixit wordmark with its mark: a Phillips screw head, the first thing every repair touches. Flat, one colour. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" className="flex-none">
        <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 6.5v11M6.5 12h11" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[1.25rem] font-semibold leading-none tracking-[-0.02em]">Fixit</span>
    </span>
  );
}
