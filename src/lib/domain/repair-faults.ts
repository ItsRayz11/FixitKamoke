/** Symptoms a customer can pick. They describe the problem; they are not a list of repairs the shop promises to do. */
export const FAULTS = [
  { id: "screen", label: "Cracked screen" },
  { id: "battery", label: "Battery drains fast" },
  { id: "charging", label: "Will not charge" },
  { id: "sound", label: "No sound or mic" },
  { id: "camera", label: "Camera not working" },
  { id: "water", label: "Fell in water" },
  { id: "software", label: "Slow, stuck or restarting" },
  { id: "dead", label: "Will not turn on" },
] as const;

export const faultFromSearch = (search: string): string | null => {
  const id = new URLSearchParams(search).get("fault");
  return FAULTS.find((f) => f.id === id)?.label ?? null;
};
