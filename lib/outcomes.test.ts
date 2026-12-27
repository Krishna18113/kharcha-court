import { expect, test } from "vitest";
import { readOutcomes, recordOutcome, savingsPaise } from "./outcomes";
test("only unique confirmed skips survive a return visit and corrections", () => {
  let data: string | null = null;
  const store = {
    getItem: () => data,
    setItem: (_key: string, value: string) => {
      data = value;
    },
  };
  const item = { id: crypto.randomUUID(), costPaise: 5000 };
  const save = (status: "skipped" | "bought" | "undecided") =>
    recordOutcome({ ...item, status }, store).savingsPaise;
  expect(save("undecided")).toBe(0);
  expect(save("skipped")).toBe(5000);
  expect(save("skipped")).toBe(5000);
  expect(readOutcomes(store)).toHaveLength(1);
  expect(save("bought")).toBe(0);
  expect(save("undecided")).toBe(0);
  data = "invalid";
  expect(() => save("skipped")).toThrow();
  expect(data).toBe("invalid");
});
test("unsafe savings totals and changed prices are rejected", () => {
  const row = {
    id: crypto.randomUUID(),
    status: "skipped" as const,
    costPaise: Number.MAX_SAFE_INTEGER,
  };
  expect(() =>
    savingsPaise([row, { ...row, id: crypto.randomUUID() }]),
  ).toThrow();
  expect(() => savingsPaise([row, { ...row, costPaise: 1 }])).toThrow();
});
