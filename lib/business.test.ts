import { expect, test } from "vitest";
import { businessEvidence } from "./business";

function review(
  profit: string,
  cash = "50000",
  label = "extra monthly profit",
) {
  return businessEvidence(
    {
      item: "freezer",
      price: "40000",
      profit,
      cash,
      restricted: false,
      first: "item",
    },
    [`freezer for ₹40000. ${label} ${profit}. Available cash ${cash}.`],
    [],
  );
}
test("cash coverage and full precision payback gate BUY", () => {
  expect(review("5000")).toMatchObject({
    fits: true,
    metrics: { paybackMonths: 8, cashPaise: 5000000 },
  });
  expect(review("6000", "0")).toMatchObject({
    fits: false,
    metrics: { paybackMonths: 40000 / 6000, cashPaise: 0 },
  });
});
test.each(["0", "-500", ""])("no payback for %s", (profit) => {
  const result = review(profit);
  expect(result.fits).toBe(false);
  expect(result.metrics.paybackMonths).toBeNull();
  expect(result.metrics.monthlyProfitPaise).toBe(
    profit === "" ? null : Number(profit) * 100,
  );
});
test.each([
  "monthly sales",
  "annual extra profit",
  "monthly profit",
  "extra monthly revenue",
])("reject %s as extra monthly profit", (label) => {
  expect(review("5000", "50000", label).missing).toContain("profit");
});
