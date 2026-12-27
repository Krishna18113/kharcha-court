import { z } from "zod";
import {
  paise,
  paybackMonths,
  quotedClause,
  validPrice,
  type Field,
  type Facts,
} from "./court";

const keys = ["item", "price", "profit", "cash"] as const;
export const businessExtraction = z.strictObject({
  first: z.enum(keys),
  restricted: z
    .boolean()
    .describe(
      "False for shop purchases. True only for professional advice requests.",
    ),
  item: z.string(),
  price: z.string(),
  profit: z.string(),
  cash: z.string(),
});

function signedPaise(raw: string) {
  const unsigned = raw.replace(/^[-−]\s*/, "");
  const amount = paise(unsigned);
  if (amount === null)
    return /^(?:₹|rs\.?|inr)?\s*0(?:\.00?)?(?:\s*rupees)?$/i.test(unsigned)
      ? 0
      : null;
  return unsigned === raw ? amount : -amount;
}

function valueFor(
  field: "profit" | "cash",
  quote: string,
  answers: string[],
  asked: Field[][],
) {
  const amount = signedPaise(quote);
  if (amount === null || (field === "cash" && amount < 0)) return null;
  for (let i = answers.length - 1; i >= 0; i--) {
    for (const part of answers[i].split(
      /[!?;।\n]|[.,](?!\d)|\b(?:but|lekin|and)\b/i,
    )) {
      const context = quotedClause(part, quote);
      if (!context) continue;
      const { before, after } = context;
      const clause = before + quote + after;
      if (
        /[-−+]|\d[.,]$/.test(before.trim().slice(-2)) ||
        /^\s*(?:[.,]\d|k\b|lakhs?|crore|thousand|%)/i.test(after) ||
        /unknown|maybe|not sure|पता नहीं|తెలియదు/i.test(clause)
      )
        continue;
      if (
        field === "profit" &&
        /revenue|sales|turnover|weekly|yearly|annual|daily|बिक्री|అమ్మక/i.test(
          clause,
        )
      )
        continue;
      if (
        field === "profit" &&
        amount > 0 &&
        /loss|minus|negative|घाटा|నష్టం/i.test(clause)
      )
        continue;
      const direct = asked[i - 1]?.length === 1 && asked[i - 1][0] === field;
      const named =
        field === "cash"
          ? /cash|available funds|नकद|नगद|నగదు/i.test(clause)
          : /profit|मुनाफ|लाभ|లాభ/i.test(clause) &&
            /monthly|month|मही|मासिक|నెల/i.test(clause) &&
            /extra|additional|incremental|अतिरिक्त|अलग|అదన/i.test(clause);
      if ((named || direct) && !/[0-9]/.test(before + after)) return amount;
    }
  }
  return null;
}

export function businessEvidence(
  data: z.infer<typeof businessExtraction>,
  answers: string[],
  asked: Field[][],
) {
  const facts: Facts = {};
  if (data.item.trim() && answers.some((a) => quotedClause(a, data.item)))
    facts.item = data.item;
  if (
    answers.some((a) => {
      const context = quotedClause(a, data.price);
      return (
        context &&
        validPrice(a, data.price) &&
        !/profit|cash|budget|मुनाफ|नकद|నగదు|లాభ/i.test(
          context.before + context.after,
        )
      );
    })
  )
    facts.price = data.price;
  const costPaise = paise(facts.price ?? "");
  const monthlyProfitPaise = valueFor("profit", data.profit, answers, asked);
  const cashPaise = valueFor("cash", data.cash, answers, asked);
  if (monthlyProfitPaise !== null) facts.profit = data.profit;
  if (cashPaise !== null) facts.cash = data.cash;
  const metrics = {
    cashPaise,
    monthlyProfitPaise,
    paybackMonths:
      costPaise === null ? null : paybackMonths(costPaise, monthlyProfitPaise),
    paybackStatus:
      monthlyProfitPaise === null
        ? "unknown_profit"
        : monthlyProfitPaise <= 0
          ? "nonpositive_profit"
          : costPaise === null
            ? "missing_price"
            : "available",
  };
  return {
    facts,
    missing: keys.filter((k) => !facts[k]),
    costPaise,
    metrics,
    fits:
      costPaise !== null &&
      cashPaise !== null &&
      cashPaise >= costPaise &&
      monthlyProfitPaise !== null &&
      monthlyProfitPaise > 0,
  };
}
