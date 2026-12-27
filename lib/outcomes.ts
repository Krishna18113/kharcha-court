import { z } from "zod";
const entry = z.strictObject({
  id: z.uuid(),
  costPaise: z.int().positive(),
  status: z.enum(["undecided", "skipped", "bought"]),
});
export type Outcome = z.infer<typeof entry>;
const key = "kharcha-court:outcomes:v1";

export function uniqueOutcomes(rows: readonly Outcome[]) {
  const cases = new Map<string, Outcome>();
  for (const row of rows) {
    const next = entry.parse(row);
    const previous = cases.get(next.id);
    if (previous && previous.costPaise !== next.costPaise)
      throw Error("Case price changed");
    cases.set(next.id, next);
  }
  return [...cases.values()];
}
export function savingsPaise(rows: readonly Outcome[]) {
  return uniqueOutcomes(rows).reduce(
    (total, row) =>
      row.status === "skipped" ? z.int().parse(total + row.costPaise) : total,
    0,
  );
}
type BrowserStore = Pick<Storage, "getItem" | "setItem">;
export function readOutcomes(storage: BrowserStore = window.localStorage) {
  const stored = storage.getItem(key);
  return stored === null
    ? []
    : uniqueOutcomes(z.array(entry).parse(JSON.parse(stored)));
}
export function recordOutcome(
  row: Outcome,
  storage: BrowserStore = window.localStorage,
) {
  const rows = uniqueOutcomes([...readOutcomes(storage), row]);
  const total = savingsPaise(rows);
  storage.setItem(key, JSON.stringify(rows));
  return { rows, savingsPaise: total };
}
