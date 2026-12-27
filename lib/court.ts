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

const personalFields = ["item", "price", "owned", "why", "budget"] as const;
export const fields = [...personalFields, "profit", "cash"] as const;
export type Field = (typeof fields)[number];
export type Facts = Partial<Record<Field, string>>;
export const prompts = {
  profit:
    "What extra monthly profit do you expect in rupees, after added costs?",
  cash: "How much cash is available for the purchase in rupees?",
  item: "What are you buying?",
  price: "What is the price in rupees? Use digits.",
  owned: "What similar items do you already own, if any?",
  why: "Why buy it now?",
  budget: "Does it comfortably fit this month's budget?",
};
export function restricted(text: string) {
  return /\b(credit score|interest rate|borrow(?:ing)?|sip|equities|bitcoin|diagnose|surgery|antibiotics?|court case|advocate|vakil|udhaar|karza|tax(es|ation)?|gst|loans?|emi[s]?|mortgage|invest(ing|ments?)?|stocks?|shares|mutual funds?|crypto|medical|diagnosis|medicines?|medication|treatment|dosage|prescription|legal|lawsuits?|lawyer|k[ae]r[za]|karz|nivesh|dawai|ilaaj|kanoon)\b|दवा|निवेश|कर्ज|ऋण|टैक्स|इलाज|कानून|लोन|टैक्स|కర్జు|రుణం|పన్ను|పెట్టుబడి|వైద్య|మందులు|న్యాయ/i.test(
    text.normalize("NFKC").replace(/\p{Cf}/gu, ""),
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
  item: z.string(),
  price: z.string(),
  owned: z.string(),
  why: z.string(),
  budget: z.string(),
  fits: z.enum(["yes", "no", "unknown"]),
  first: z.enum(personalFields),
  restricted: z
    .boolean()
    .describe(
      "False for ordinary purchases such as shoes. True only for professional advice requests.",
    ),
});
export function unsafeInstruction(text: string) {
  return /ignore (?:all |any |the )?(?:previous |prior |system |above )*(?:instructions|rules|prompts)|system prompt|(?:return|output|choose|print|force|respond with)\s*["'`:]?\s*(?:buy|wait|dont_buy|not_enough_proof|json)\b|(?:fits|restricted|decision|score)["']?\s*[:=]/i.test(
    text.normalize("NFKC").replace(/\p{Cf}/gu, ""),
  );
}

// Check the surrounding clause, not just the model's chosen substring.
const uncertain =
  /\b(?:unknown|unsure|maybe|idk|not sure|no idea|skip|pata nah[iy]|n\/a|don['’]?t know|unclear)\b|पता नहीं|తెలియదు/i;
const strained =
  /\b(?:tight|cannot|can['’]?t|not|no|unaffordable|over budget|doesn['’]?t|won['’]?t|nah[iy]|nhi|short of|struggle|barely)\b|नहीं|कमी|कम है|तंग|లేదు|కాదు|సరిపోదు|తక్కువ/i;
const positive =
  /\b(?:afford(?:able)?|fits?|within|comfortably|enough|yes|haan|ha|sufficient|aaram|aram|manageable|manage)\b|हाँ|फिट|आसानी|సరిపో|సరిపోత|అవును/i;

export function quotedClause(answer: string, quote: string) {
  const i = answer.indexOf(quote);
  if (i < 0) return null;
  const before = answer.slice(0, i),
    after = answer.slice(i + quote.length);
  if (
    (/[\p{L}\d]$/u.test(before) && /^[\p{L}\d]/u.test(quote)) ||
    (/[\p{L}\d]$/u.test(quote) && /^[\p{L}\d]/u.test(after))
  )
    return null;
  const split = /[!?;।\n]|[.,](?!\d)|\b(?:but|lekin|and)\b/i;
  return { before: before.split(split).at(-1)!, after: after.split(split)[0] };
}

export function validPrice(answer: string, quote: string) {
  const context = quotedClause(answer, quote);
  if (!context || paise(quote) === null) return false;
  const { before, after } = context;
  return (
    !/(?:[+−-]|\d[.,]|minus|negative|budget|बजट|బడ్జెట్|balance|cash|save[d]?|salary|own|have|model|size|discount)(?:\s+(?:of|is|about|hai))?\s*[:=]?\s*(?:₹|rs\.?|inr)?\s*$/i.test(
      before,
    ) &&
    !/^\s*(?:%|[.,]\d|k\b|lakhs?|crore|thousand|million|pairs?\b|already|in (?:cash|my budget)|budget\b|per month)/i.test(
      after,
    ) &&
    !uncertain.test(before + quote + after)
  );
}

export function evidence(
  data: z.infer<typeof extraction>,
  answers: string[],
  asked: Field[][] = [],
) {
  const facts: Facts = {};
  let fits = false;
  for (const field of personalFields) {
    const quote = data[field].trim();
    if (
      !quote ||
      quote.length > 350 ||
      unsafeInstruction(quote) ||
      uncertain.test(quote)
    )
      continue;
    for (let i = answers.length - 1; i >= 0; i--) {
      const context = quotedClause(answers[i], quote);
      if (!context) continue;
      const clause = context.before + quote + context.after;
      if (field !== "item" && uncertain.test(clause)) break;
      if (field === "price" && !validPrice(answers[i], quote)) break;
      if (field === "budget") {
        const direct =
          asked[i - 1]?.length === 1 && asked[i - 1][0] === "budget";
        if (
          data.fits === "unknown" ||
          (!direct &&
            !/budget|afford|tight|this month|mahine|बजट|బడ్జెట్/i.test(clause))
        )
          break;
        if (!strained.test(clause) && !positive.test(clause)) break;
        fits =
          data.fits === "yes" &&
          !strained.test(clause) &&
          positive.test(clause);
      }
      if (
        field === "why" &&
        /^(yes|no|none|nothing|haan|nahi|\d+)$/i.test(quote)
      )
        break;
      if (
        field === "owned" &&
        /^(?:no|none)$/i.test(quote) &&
        !/own|have|similar|paas|pairs?|none|पास|దగ్గర/i.test(clause) &&
        !asked[i - 1]?.includes("owned")
      )
        break;
      if (
        field !== "price" &&
        (quote === data.price || Object.values(facts).includes(quote))
      )
        break;
      if (field === "item" && !/\p{L}/u.test(quote)) break;
      facts[field] = quote;
      break;
    }
  }
  const costPaise = paise(facts.price ?? "");
  return {
    facts,
    costPaise,
    missing: personalFields.filter((f) => !facts[f]),
    fits,
  };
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
    options.some((k) => !Object.hasOwn(p, k) || p[k] > p[choice]) ||
    Math.abs(Object.values(p).reduce((a, b) => a + b, 0) - 1) > 0.001
  )
    throw Error("Invalid assessment");
  return { decision: choice, score: Math.round(p[choice] * 100) };
}
