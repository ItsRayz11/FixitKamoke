/** Photo, colour and words for a kind of product, chosen from its name or address. A kind with no match gets no banner and an icon tile. */
export interface KindVisual { tile: string; banner: string; ground: string; dark: boolean; title: string; text: string }

const KINDS: { test: RegExp; v: KindVisual }[] = [
  { test: /power.?bank|battery/i, v: { tile: "power", banner: "power", ground: "#229b74", dark: false, title: "Power for the road.", text: "Power banks with the capacity printed beside the price." } },
  { test: /charg|cable|adapter/i, v: { tile: "chargers", banner: "cables", ground: "#560e15", dark: true, title: "Plug in. Power up.", text: "Chargers and cables, with watts, length and connector on every one." } },
  { test: /audio|earb|earp|headph|speaker|sound/i, v: { tile: "audio", banner: "audio", ground: "#fecc06", dark: false, title: "Turn it up.", text: "Earbuds, headphones and speakers for calls, music and the long way home." } },
  { test: /mouse|keyboard|computer/i, v: { tile: "desk", banner: "desk", ground: "#eacdcf", dark: false, title: "Set up your desk.", text: "Mice and keyboards for work, study and play." } },
];

export const kindVisual = (name: string, slug: string): KindVisual | null => KINDS.find((k) => k.test.test(`${name} ${slug}`))?.v ?? null;
