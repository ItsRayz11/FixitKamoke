/**
 * HOW a customer paid. This is a record of the method only. Where the money landed is a separate choice: one of the shop's own
 * money accounts (Cash, Bank, JazzCash...). A customer can pay from any bank or wallet into whichever account the shop gave them.
 */
export const PAY_METHOD_GROUPS = [
  { group: "Cash", items: [["cash", "Cash"]] },
  { group: "Instant transfer", items: [["raast", "Raast"], ["ibft", "Bank transfer (IBFT)"]] },
  { group: "Mobile wallets and digital banks", items: [
    ["jazzcash", "JazzCash"], ["easypaisa", "Easypaisa"], ["sadapay", "SadaPay"], ["nayapay", "NayaPay"],
    ["upaisa", "Upaisa"], ["konnect", "Konnect by HBL"], ["zindigi", "Zindigi"], ["other_wallet", "Other wallet"],
  ] },
  { group: "Bank app or branch", items: [
    ["hbl", "HBL"], ["ubl", "UBL"], ["mcb", "MCB Bank"], ["abl", "Allied Bank"], ["nbp", "National Bank of Pakistan"],
    ["meezan", "Meezan Bank"], ["alfalah", "Bank Alfalah"], ["bahl", "Bank Al Habib"], ["hmb", "Habib Metropolitan Bank"],
    ["faysal", "Faysal Bank"], ["askari", "Askari Bank"], ["js", "JS Bank"], ["soneri", "Soneri Bank"], ["bop", "The Bank of Punjab"],
    ["bok", "The Bank of Khyber"], ["sindh", "Sindh Bank"], ["scb", "Standard Chartered"], ["dib", "Dubai Islamic Bank"],
    ["bankislami", "BankIslami"], ["albaraka", "Al Baraka Bank"], ["mcb_islamic", "MCB Islamic"], ["other_bank", "Other bank"],
  ] },
  { group: "Card", items: [["card", "Debit or credit card"]] },
  { group: "Other", items: [["crypto", "Crypto"], ["other", "Other"]] },
] as const satisfies readonly { group: string; items: readonly (readonly [string, string])[] }[];

export type PayMethod = (typeof PAY_METHOD_GROUPS)[number]["items"][number][0];

const LABEL: Record<string, string> = Object.fromEntries(PAY_METHOD_GROUPS.flatMap((g) => g.items.map(([id, label]) => [id, label])));

export const isPayMethod = (v: unknown): v is PayMethod => typeof v === "string" && Object.hasOwn(LABEL, v); // not `in`: "toString" is no method

/** The label for a stored method; older payments recorded before methods existed show nothing. */
export const payMethodLabel = (v: string | null | undefined) => (v && LABEL[v]) || null;
