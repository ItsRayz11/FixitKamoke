/** The whole repair, start to finish: who acts at each step and the light of that moment. No durations: the shop has given none. */
const STEPS = [
  { t: "Tell us the phone and the\u00a0fault", d: "A short form or a message. Nothing to pay.", who: "Your part", lamp: "off" },
  { t: "We check it and send an\u00a0estimate", d: "The fault we found and a price in rupees. An estimate is not final until we confirm it.", who: "Our part", lamp: "off" },
  { t: "The light waits for your\u00a0yes", d: "No work starts until you approve the price. Not happy with it? Say no.", who: "Waiting for you", lamp: "wait" },
  { t: "Approved, then\u00a0repaired", d: "We do the work and you follow it with your reference number.", who: "You approved", lamp: "ok" },
  { t: "Ready to\u00a0collect", d: "The status changes to ready. Try the phone at the counter before you leave.", who: "Done", lamp: "ok" },
] as const;

export function RepairJourney({ dark = false }: { dark?: boolean }) {
  return (
    <ol className="journey reveal" aria-label="Repair steps" data-dark={dark || undefined}>
      {STEPS.map((s, i) => (
        <li key={s.t} style={{ ["--n" as string]: i }}>
          <span aria-hidden="true" className="journey-lamp"><span className="lamp" data-state={s.lamp === "wait" ? undefined : s.lamp} /></span>
          <div>
            <p className="journey-who">{s.who}</p>
            <p className="mt-2 text-[1.0625rem] font-semibold leading-snug">{s.t}</p>
            <p className="journey-text">{s.d}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
