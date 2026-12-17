import type { RepairStatus } from "@/lib/domain/repair-state";

const STEPS = ["Describe the problem", "Receive an estimate", "Approve the repair", "Track progress"] as const;

/** Which of the four steps a repair is on. Ended requests (declined, cancelled) show no active step. */
export function repairStep(status: RepairStatus): number {
  switch (status) {
    case "new": case "reviewing": return 0;
    case "estimate_sent": case "awaiting_customer": return 1;
    case "booked": return 2;
    case "in_repair": case "ready": case "completed": return 3;
    default: return -1;
  }
}

/** A simple four-step guide. With a status it shows where the repair is; without one it just explains the process. */
export function RepairSteps({ status }: { status?: RepairStatus }) {
  const current = status ? repairStep(status) : -1;
  const done = status === "completed";
  return (
    <ol className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4" aria-label="Repair steps">
      {STEPS.map((label, i) => {
        const state = status ? (done || i < current ? "done" : i === current ? "current" : "todo") : "todo";
        return (
          <li key={label} className="min-w-0 border-t border-line-strong pt-3" aria-current={state === "current" ? "step" : undefined}>
            <p className="flex items-center gap-2.5 font-mono text-xs text-muted">
              <span aria-hidden="true" className="lamp" data-state={state === "done" ? "ok" : state === "current" ? undefined : "off"} />
              {String(i + 1).padStart(2, "0")}
              {state === "done" && <span className="sr-only">Done</span>}
              {state === "current" && <span className="sr-only">Current step</span>}
            </p>
            <p className={`mt-1.5 min-w-0 break-words text-sm font-semibold ${state === "todo" && status ? "text-muted" : "text-text"}`}>{label}</p>
          </li>
        );
      })}
    </ol>
  );
}
