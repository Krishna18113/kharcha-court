import { expect, test } from "vitest";
import { nextPending } from "./FollowUp";
import { savingsPaise, type Outcome } from "../../lib/outcomes";

test("deferred purchases stay out of the refreshed queue until the next visit", () => {
  const rows: Outcome[] = [10000, 20000].map((costPaise) => ({
    id: crypto.randomUUID(),
    costPaise,
    status: "undecided",
  }));
  const deferred = new Set<string>();
  for (const row of rows) {
    expect(nextPending([...rows], deferred)).toEqual(row);
    deferred.add(row.id);
  }
  expect(nextPending([...rows], deferred)).toBeUndefined();
  expect(savingsPaise(rows)).toBe(0);
  expect(nextPending(rows, new Set())).toEqual(rows[0]);
});
