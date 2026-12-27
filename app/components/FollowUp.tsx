import { useState, useEffect } from "react";
import {
  readOutcomes,
  recordOutcome,
  savingsPaise,
  type Outcome,
} from "../../lib/outcomes";
import { money, type Text } from "./strings";

export function remember(id: string, costPaise: number) {
  if (!readOutcomes().some((row) => row.id === id))
    recordOutcome({ id, costPaise, status: "undecided" });
}
function load() {
  const legacy = localStorage.getItem("kharcha:last-verdict");
  if (legacy) {
    const row = JSON.parse(legacy);
    if (!readOutcomes().some((r) => r.id === row.id)) {
      recordOutcome({
        id: row.id,
        costPaise: row.costPaise,
        status:
          row.outcome === "Bought"
            ? "bought"
            : row.outcome === "Skipped"
              ? "skipped"
              : "undecided",
      });
    }
    localStorage.removeItem("kharcha:last-verdict");
  }
  const rows = readOutcomes();
  return {
    pending: rows.filter((r) => r.status === "undecided"),
    total: savingsPaise(rows),
  };
}
export function FollowUp({ t }: { t: Text }) {
  const [state, setState] = useState<ReturnType<typeof load>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        setState(load());
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const row = state?.pending[0];
  function answer(status: Outcome["status"]) {
    if (!row) return;
    try {
      const existing = readOutcomes().find((r) => r.id === row.id);
      if (existing?.status === "undecided")
        recordOutcome({ ...existing, status });
      const next = load();
      setState({
        ...next,
        pending: next.pending.filter((r) => r.id !== row.id),
      });
    } catch {
      setFailed(true);
    }
  }
  if (failed) return <p role="alert">{t("storeFail")}</p>;
  if (!state || (!row && !state.total)) return null;
  return (
    <aside aria-live="polite">
      {state.total > 0 && (
        <strong>
          {money(state.total)} {t("saved")}
        </strong>
      )}
      {row && (
        <>
          <p>
            {t("outcome")} · {money(row.costPaise)}
          </p>
          {(["bought", "skipped", "undecided"] as const).map((s) => (
            <button key={s} onClick={() => answer(s)}>
              {t(s)}
            </button>
          ))}
        </>
      )}
      <div className="note">{t("storage")}</div>
    </aside>
  );
}
