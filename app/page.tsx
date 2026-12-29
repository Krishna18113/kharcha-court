"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FollowUp, remember } from "./components/FollowUp";
import { Bench, Portrait } from "./components/Bench";
import { Share } from "./components/Share";
import "./globals.css";
import { record } from "./record";

import {
  languages,
  translator,
  months,
  money,
  type Mode,
  type Key,
} from "./components/strings";
import { languageSchema, type Language } from "../lib/language";
const errors: Record<number, Key> = {
  400: "bad",
  409: "expired",
  415: "format",
  429: "limit",
  502: "provider",
  503: "server",
  504: "timeout",
};
class CourtError extends Error {
  constructor(public status: number) {
    super();
  }
}
type Result = {
  kind: "question" | "declined" | "verdict";
  id?: string;
  question?: string;
  round?: number;
  message?: string;
  decision?: "BUY" | "WAIT" | "DONT_BUY" | "NOT_ENOUGH_PROOF";
  label?: string;
  cashPaise?: number | null;
  monthlyProfitPaise?: number | null;
  paybackMonths?: number | null;
  paybackStatus?: string;
  paybackNote?: string | null;
  reason?: string;
  nextStep?: string;
  opening?: string;
  defence?: string;
  prosecution?: string;
  score?: number;
  costPaise?: number;
};
async function send(data: object) {
  const raw = data instanceof ArrayBuffer;
  const response = await fetch("/api/court", {
    method: "POST",
    headers: {
      "Content-Type": raw ? "application/octet-stream" : "application/json",
    },
    body: raw ? data : JSON.stringify(data),
  });
  if (!response.ok) throw new CourtError(response.status);
  return response.json();
}

const subscribe = () => () => {};
function preference(): Language {
  try {
    return languageSchema
      .catch("en-IN")
      .parse(localStorage.getItem("kharcha:language"));
  } catch {
    return "en-IN";
  }
}
export default function Home() {
  const [mode, setMode] = useState<Mode>("personal");
  const initial = useSyncExternalStore(
    subscribe,
    preference,
    () => "en-IN" as const,
  );
  const [choice, setLang] = useState<Language>();
  const lang = choice ?? initial;
  const [storageFailed, setStorageFailed] = useState(false);
  const [retry, setRetry] = useState(false);
  const [failedTurn, setFailedTurn] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const t = translator(lang);
  const business = mode === "business";
  function failure(e: unknown, fallback: Key = "network") {
    return t(
      e instanceof CourtError ? (errors[e.status] ?? "provider") : fallback,
    );
  }
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [started, setStarted] = useState(false);
  const [evidence, setEvidence] = useState<string[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [turn, setTurn] = useState(3);
  const [speaker, setSpeaker] = useState(-1);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | undefined>(undefined);
  const alive = useRef(true);
  const player = useRef<HTMLAudioElement | null>(null);
  const sequence = useRef(0);
  const cache = useRef<string[]>([]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop.current?.();
      player.current?.pause();
    };
  }, []);

  async function submit() {
    setRetry(false);
    setBusy(t("review"));
    setError("");
    try {
      const next: Result = await send({
        action: "submit",
        text: draft,
        ...(result?.kind === "question"
          ? { id: result.id }
          : { mode, language: lang }),
      });
      setEvidence((old) => [...old, draft]);
      setResult(next);
      window.scrollTo(0, 0);
      if (
        !business &&
        next.score !== undefined &&
        next.decision !== "NOT_ENOUGH_PROOF" &&
        next.kind === "verdict" &&
        next.id &&
        next.costPaise
      ) {
        try {
          remember(next.id, next.costPaise);
        } catch {
          setStorageFailed(true);
        }
      }
      setDraft("");
    } catch (e) {
      setError(failure(e));
      setRetry(true);
    } finally {
      setBusy("");
    }
  }

  async function start() {
    setRetry(false);
    setBusy(t("opening"));
    setError("");
    try {
      const finish = await record(async (audio) => {
        stop.current = undefined;
        if (!alive.current) return;
        setBusy(t("transcribing"));
        try {
          if (!audio) throw Error();
          const response = await send(audio);
          setDraft(response.text);
        } catch (e) {
          setError(failure(e, "voiceFail"));
        } finally {
          setBusy("");
        }
      });
      if (!alive.current) {
        finish();
        return;
      }
      stop.current = finish;
      setSeconds(0);
      setBusy("recording");
    } catch {
      setError(t("micFail"));
      setBusy("");
    }
  }

  function silence() {
    setSpeaker(-1);
    sequence.current++;
    player.current?.pause();
    player.current = null;
    setPlaying(false);
  }
  async function play(index = 3, token = ++sequence.current) {
    if (index === 3 || failedTurn === index)
      document
        .querySelector(".case .courtScene")
        ?.scrollIntoView({ block: "start" });
    setFailedTurn(null);
    setTurn(index);
    setPlaying(true);
    setHeard(true);
    setError("");
    try {
      const audio =
        cache.current[index] ??
        (await send({ action: "speak", id: result?.id, index })).audio;
      if (!alive.current || token !== sequence.current) return;
      cache.current[index] = audio;
      const clip = new Audio("data:audio/wav;base64," + audio);
      player.current = clip;
      clip.onended = () => {
        if (!alive.current || token !== sequence.current) return;
        if (index === 2) silence();
        else {
          setSpeaker(-1);
          void play(index === 3 ? 0 : index + 1, token);
        }
      };
      clip.onerror = () => {
        if (alive.current && token === sequence.current) {
          silence();
          delete cache.current[index];
          setFailedTurn(index);
          setError(t("playFail"));
        }
      };
      clip.onplaying = () => {
        if (token === sequence.current) setSpeaker(index);
      };
      await clip.play();
    } catch (e) {
      if (alive.current && token === sequence.current) {
        silence();
        setFailedTurn(index);
        setError(failure(e, "playFail"));
      }
    }
  }

  const recording = busy === "recording";
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(
      () => setSeconds((s) => Math.min(30, s + 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [recording]);

  function reset(home = false) {
    silence();
    cache.current = [];
    setRetry(false);
    setTurn(3);
    setFailedTurn(null);
    setHeard(false);
    setStarted(!home);
    window.scrollTo(0, 0);
    setResult(undefined);
    setEvidence([]);
    setDraft("");
    setError("");
  }
  const roles = [t("defence"), t("prosecution"), t("judge"), t("judge")];
  const period =
    result?.paybackStatus === "available"
      ? months(result.paybackMonths, t)
      : "";
  function changeLanguage(next: Language) {
    if (started && (result || draft) && !window.confirm(t("change"))) return;
    reset(!started);
    setLang(next);
    try {
      localStorage.setItem("kharcha:language", next);
    } catch {
      setStorageFailed(true);
    }
  }
  const canSubmit = !busy && !!draft.trim() && draft.length <= 1000;
  return (
    <div lang={lang} className={business ? "business" : "personal"}>
      <header className="flex items-center justify-between">
        <button className="brand" disabled={!!busy} onClick={() => reset(true)}>
          ⚖︎ Kharcha Court
        </button>
        <select
          aria-label={t("language")}
          value={lang}
          disabled={!!busy}
          onChange={(e) => changeLanguage(languageSchema.parse(e.target.value))}
        >
          {Object.entries(languages).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </header>
      {storageFailed && (
        <p className="warning" role="alert">
          {t("storeFail")}
        </p>
      )}
      {!started ? (
        <main className="landing">
          <Bench />
          <section>
            <FollowUp t={t} />
            <h1>
              {t("title")}
              <br />
              <em>{t("tag")}</em>
            </h1>
            <p>{t("intro")}</p>
            <div className="modes">
              {(["personal", "business"] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                >
                  <strong>{t(m)}</strong>
                  <span>{t(m === "personal" ? "personalQ" : "businessQ")}</span>
                </button>
              ))}
            </div>
            <button
              className="primary"
              onClick={() => {
                setLang(lang);
                setStarted(true);
              }}
            >
              {t("start")} &nbsp; →
            </button>
          </section>
        </main>
      ) : (
        <main className="case">
          <div className="flex items-center justify-between">
            <small>{t(mode)}</small>
            <button disabled={!!busy} onClick={() => reset(true)}>
              ← {t("home")}
            </button>
          </div>
          {!!evidence.length && (
            <details>
              <summary>
                {t("evidence")} ({evidence.length})
              </summary>
              {evidence.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </details>
          )}
          {(!result || result.kind === "question") && (
            <>
              {result && (
                <div className="row">
                  <Portrait role={2} />
                  {t("judge")} · {t("round")} {result.round}/2
                </div>
              )}
              <h2 aria-live="polite">
                <label htmlFor="draft">
                  {result?.question || t(business ? "shop" : "ask")}
                </label>
              </h2>
              {!result && <p>{t(business ? "shopHelp" : "help")}</p>}
              <button
                className={"mic " + (recording ? "listening" : "")}
                disabled={!recording && (!!busy || !!draft)}
                onClick={recording ? () => stop.current?.() : start}
              >
                {recording ? (
                  "■ " + t("stop") + " · " + seconds + " / 30"
                ) : (
                  <>
                    <svg
                      width="22"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <rect x="9" y="2" width="6" height="13" rx="3" />
                      <path d="M5 10v2a7 7 0 0014 0v-2M12 19v4" />
                    </svg>
                    {t("record")}
                  </>
                )}
              </button>
              <textarea
                id="draft"
                rows={4}
                placeholder={t("draft")}
                value={draft}
                disabled={!!busy}
                maxLength={1000}
                onChange={(e) => setDraft(e.target.value)}
              />
              <div className="flex items-center justify-between">
                {!result && !draft ? (
                  <button
                    disabled={!!busy}
                    onClick={() =>
                      setDraft(t(business ? "equipment" : "example"))
                    }
                  >
                    {t("try")}
                  </button>
                ) : (
                  <button
                    disabled={!!busy || !draft}
                    onClick={() => setDraft("")}
                  >
                    {t("clear")}
                  </button>
                )}
                <span>{draft.length}/1000</span>
              </div>
              <button
                className="primary"
                disabled={!canSubmit}
                onClick={submit}
              >
                {t(retry ? "retry" : "submit")} →
              </button>
              <p className="note">
                {t("privacy")} {t("storage")}
              </p>
            </>
          )}
          {result?.message && <p role="status">{result.message}</p>}
          {result?.decision && (
            <>
              {result.defence && (
                <>
                  <h2>{t("hearing")}</h2>
                  <Bench
                    player={speaker === turn ? player : undefined}
                    role={turn === 3 ? 2 : turn}
                    caption={roles[turn]}
                  />
                  <div className="hearingScript">
                    <small>
                      {[3, 0, 1, 2].indexOf(turn) + 1} / 4 · {roles[turn]}
                    </small>
                    <p aria-live="polite">
                      {
                        [
                          result.defence,
                          result.prosecution,
                          [result.label, result.reason, result.nextStep].join(
                            " ",
                          ),
                          result.opening,
                        ][turn]
                      }
                    </p>
                    <div className="turns">
                      {[3, 0, 1, 2].map((i) => (
                        <button
                          key={i}
                          aria-pressed={turn === i}
                          onClick={() => {
                            silence();
                            setTurn(i);
                          }}
                        >
                          {i === 2 ? t("verdict") : roles[i]}
                        </button>
                      ))}
                    </div>
                  </div>
                  {failedTurn !== null && (
                    <button
                      className="primary"
                      disabled={muted}
                      onClick={() => void play(failedTurn)}
                    >
                      {t("retry")} ·{" "}
                      {failedTurn === 2 ? t("verdict") : roles[failedTurn]}
                    </button>
                  )}
                  <button
                    disabled={muted}
                    onClick={() => (playing ? silence() : play())}
                  >
                    {t(playing ? "stop" : heard ? "replay" : "play")}
                  </button>
                  <button
                    aria-pressed={muted}
                    onClick={() => {
                      silence();
                      setMuted(!muted);
                    }}
                  >
                    {t(muted ? "unmute" : "mute")}
                  </button>
                  <details>
                    <summary>{t("transcript")}</summary>
                    {[result.opening, result.defence, result.prosecution].map(
                      (line, i) => (
                        <p key={i}>
                          <strong>{roles[[3, 0, 1][i]]}</strong> · {line}
                        </p>
                      ),
                    )}
                  </details>
                </>
              )}
              <section className="ruling" aria-live="polite">
                <div className={"row " + (speaker === 2 ? "active" : "")}>
                  <Portrait role={2} />
                  <div>
                    <small>{t("verdict")}</small>
                    <h2 className="stamp">{result.label}</h2>
                  </div>
                </div>
                <p>{result.reason}</p>
                <p>
                  <strong>{t("next")}</strong> · {result.nextStep}
                </p>
                {business && (
                  <dl>
                    <dt>{t("cost")}</dt>
                    <dd>{money(result.costPaise)}</dd>
                    <dt>{t("profit")}</dt>
                    <dd>{money(result.monthlyProfitPaise)}</dd>
                    <dt>{t("cash")}</dt>
                    <dd>{money(result.cashPaise)}</dd>
                    <dt>{t("payback")}</dt>
                    <dd>{period || result.paybackNote || "—"}</dd>
                  </dl>
                )}
                {result.score !== undefined && (
                  <p>
                    <strong>
                      {t("score")} {result.score}/100
                    </strong>{" "}
                    · {t("assessment")}
                  </p>
                )}
              </section>
              <Share
                t={t}
                mode={mode}
                label={result.label}
                reason={result.reason}
                cost={result.costPaise}
                score={result.score}
                period={period}
              />
            </>
          )}
          <p role="status">
            {recording
              ? t("recording")
              : busy ||
                (playing ? (speaker < 0 ? t("loading") : roles[speaker]) : "")}
          </p>
          <p role="alert">{error}</p>
          {result && (
            <button
              className="primary"
              disabled={!!busy}
              onClick={() => reset()}
            >
              {t("new")} →
            </button>
          )}
        </main>
      )}
    </div>
  );
}
