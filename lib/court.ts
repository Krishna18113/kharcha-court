import { z } from "zod";

const amount = z.number().int().positive();
export function paybackMonths(
  costPaise: number,
  monthlyProfitPaise: number | null,
) {
  amount.parse(costPaise);
  if (monthlyProfitPaise === null || monthlyProfitPaise <= 0) return null;
  return costPaise / amount.parse(monthlyProfitPaise);
}

export const verdict = z
  .object({
    decision: z.enum(["BUY", "WAIT", "DONT_BUY", "NOT_ENOUGH_PROOF"]),
    reason: z.string().trim().min(1),
    nextStep: z.string().trim().min(1),
  })
  .strict();

export const fields = ["item", "price", "owned", "why", "budget"] as const;
export type Field = (typeof fields)[number];
export type Facts = Partial<Record<Field, string>>;
export const prompts = {
  item: "What are you buying?",
  price: "What is the price in rupees? Use digits.",
  owned: "What similar items do you already own, if any?",
  why: "Why buy it now?",
  budget: "Does it comfortably fit this month's budget?",
};
export function restricted(text: string) {
  return /\b(tax(es|ation)?|gst|loans?|emi[s]?|mortgage|invest(ing|ments?)?|stocks?|shares|mutual funds?|crypto|medical|diagnosis|medicines?|medication|treatment|dosage|prescription|legal|lawsuits?|lawyer|k[ae]r[za]|karz|nivesh|dawai|ilaaj|kanoon)\b|दवा|निवेश|कर्ज|इलाज|कानून|लोन|टैक्स/i.test(
    text,
  );
}

export function paise(raw: string) {
  const m = raw
    .trim()
    .match(
      /^(?:₹|rs\.?|inr)?\s*(\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?(?:\s*rupees)?$/i,
    );
  if (!m) return null;
  const value = Number(m[1].replaceAll(",", "") + (m[2] ?? "").padEnd(2, "0"));
  return amount.safeParse(value).success ? value : null;
}

export const extraction = z.strictObject({
  restricted: z.boolean(),
  item: z.string(),
  price: z.string(),
  owned: z.string(),
  why: z.string(),
  budget: z.string(),
  fits: z.enum(["yes", "no", "unknown"]),
  first: z.enum(fields),
});
export function evidence(data: z.infer<typeof extraction>, answers: string[]) {
  const facts: Facts = {};
  for (const field of fields) {
    const quote = data[field].trim();
    if (
      !quote ||
      !answers.some((a) => a.includes(quote)) ||
      /^(unknown|unsure|maybe|idk|not sure|no idea|skip|pata nahi|n\/a)$|don['’]?t know/i.test(
        quote,
      )
    )
      continue;
    if (
      field === "price" &&
      !answers.some((a) => {
        const i = a.indexOf(quote);
        return (
          i >= 0 &&
          !/[\d.,+−-]\s*(?:₹|rs\.?)?\s*$/i.test(a.slice(0, i)) &&
          !/^(?:[.,]\d|\d|\s*(?:k\b|lakh|crore|thousand|million))/i.test(
            a.slice(i + quote.length),
          )
        );
      })
    )
      continue;
    facts[field] = quote;
  }
  const costPaise = paise(facts.price ?? "");
  if (!costPaise) delete facts.price;
  if (data.fits === "unknown") delete facts.budget;
  const missing = fields.filter((f) => !facts[f]);
  const fits =
    data.fits === "yes" &&
    !/tight|cannot|can't|unaffordable|over budget|doesn't fit|won't fit|nahi/i.test(
      facts.budget ?? "",
    );
  return { facts, costPaise, missing, fits };
}

export function followUp(missing: Field[], first: Field, asked: Field[][]) {
  if (!missing.length || asked.length >= 2) return [];
  const fresh = missing.filter((f) => !asked.flat().includes(f));
  const pool = fresh.length ? fresh : missing;
  const ordered = [
    ...new Set([...(pool.includes(first) ? [first] : []), ...pool]),
  ];
  return ordered.slice(
    0,
    asked.length ? ordered.length : Math.ceil(ordered.length / 2),
  );
}

export function assessment(raw: unknown, options: string[]) {
  const { choice, probabilities: p } = z
    .object({
      type: z.literal("choice"),
      choice: z.string(),
      probabilities: z.record(z.string(), z.number().min(0).max(1)),
    })
    .parse(raw);
  if (
    !options.includes(choice) ||
    Object.keys(p).length !== options.length ||
    options.some((k) => !Object.hasOwn(p, k)) ||
    Math.abs(Object.values(p).reduce((a, b) => a + b, 0) - 1) > 0.001
  )
    throw Error("Invalid assessment");
  return { decision: choice, score: Math.round(p[choice] * 100) };
}
