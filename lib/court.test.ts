import { expect, test } from "vitest";
import { paybackMonths, verdict } from "./court";

test("freezer pays back in eight months", () => {
  expect(paybackMonths(4000000, 500000)).toBe(8);
});
test.each([0, -100, null])("no payback for profit %s", profit => {
  expect(paybackMonths(4000000, profit)).toBeNull();
});
test("reject invalid cost", () => {
  expect(() => paybackMonths(-1, 100)).toThrow();
});

const fixture = {reason: "Budget unknown", nextStep: "Check remaining cash"};
test.each(["BUY","WAIT","DONT_BUY","NOT_ENOUGH_PROOF"])("parse %s", decision => {
  expect(verdict.parse({...fixture, decision}).decision).toBe(decision);
});
test("reject unknown decisions and empty explanations", () => {
  expect(verdict.safeParse({...fixture, decision:"MAYBE"}).success).toBe(false);
  expect(verdict.safeParse({...fixture, decision:"WAIT", reason:" "}).success).toBe(false);
});
