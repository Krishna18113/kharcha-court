import { z } from "zod";

const amount = z.number().int().positive();
export function paybackMonths(costPaise: number, monthlyProfitPaise: number | null) {
  amount.parse(costPaise);
  if (monthlyProfitPaise === null || monthlyProfitPaise <= 0) return null;
  return costPaise / amount.parse(monthlyProfitPaise);
}

export const verdict = z.object({
  decision: z.enum(["BUY", "WAIT", "DONT_BUY", "NOT_ENOUGH_PROOF"]),
  reason: z.string().trim().min(1),
  nextStep: z.string().trim().min(1)
}).strict();
