import { expect, test } from "vitest";
import { paybackMonths, verdict } from "./court";

test("freezer pays back in eight months", () => {
  expect(paybackMonths(4000000, 500000)).toBe(8);
});
test.each([0, -100, null])("no payback for profit %s", (profit) => {
  expect(paybackMonths(4000000, profit)).toBeNull();
});
test("reject invalid cost", () => {
  expect(() => paybackMonths(-1, 100)).toThrow();
});

const fixture = { reason: "Budget unknown", nextStep: "Check remaining cash" };
test.each(["BUY", "WAIT", "DONT_BUY", "NOT_ENOUGH_PROOF"])(
  "parse %s",
  (decision) => {
    expect(verdict.parse({ ...fixture, decision }).decision).toBe(decision);
  },
);
test("reject unknown decisions and empty explanations", () => {
  expect(verdict.safeParse({ ...fixture, decision: "MAYBE" }).success).toBe(
    false,
  );
  expect(
    verdict.safeParse({ ...fixture, decision: "WAIT", reason: " " }).success,
  ).toBe(false);
});

import {
  assessment,
  evidence,
  followUp,
  paise,
  restricted,
  extraction,
} from "./court";
test("fractional months and safe rupees", () => {
  expect(paybackMonths(105, 10)).toBe(10.5);
  expect(paise("₹1,23,456.08")).toBe(12345608);
  for (const v of ["0", "-2", "1.234", "9,90", "9007199254740993"])
    expect(paise(v)).toBeNull();
});
test("missing facts cannot be filled by model guesses", () => {
  const data = extraction.parse({
    item: "shoes",
    price: "800",
    owned: "none",
    why: "sale",
    budget: "maybe",
    fits: "yes",
    first: "owned",
    restricted: false,
  });
  const { missing } = evidence(data, ["shoes -800 maybe"]);
  expect(missing).toEqual(["price", "owned", "why", "budget"]);
  expect(followUp(missing, "owned", [["owned"], ["price"]])).toEqual([]);
  expect(followUp(["budget"], "owned", [])).toEqual(["budget"]);
});
test("score comes from chosen probability", () => {
  const score = (n: number) =>
    assessment(
      {
        type: "choice",
        choice: "WAIT",
        confidence: 0.1,
        probabilities: { WAIT: n, BUY: 1 - n },
      },
      ["BUY", "WAIT"],
    );
  expect(score(0.79).score).toBe(79);
  for (const n of [-1, NaN, 2]) expect(() => score(n)).toThrow();
  expect(
    verdict.safeParse({ ...fixture, decision: "WAIT", nextStep: " " }).success,
  ).toBe(false);
});
test.each(["loan", "tax", "investment", "medical", "legal"])(
  "restrict %s",
  (topic) => expect(restricted(topic)).toBe(true),
);
