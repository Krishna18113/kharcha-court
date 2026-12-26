"use client";

import { useEffect, useRef, useState } from "react";
import { record } from "./record";

const labels = {
  BUY: "Buy",
  WAIT: "Wait",
  DONT_BUY: "Don't buy",
  NOT_ENOUGH_PROOF: "Not enough proof",
};
type Result = {
  kind: "question" | "declined" | "verdict";
  id?: string;
  question?: string;
  round?: number;
  message?: string;
  decision?: keyof typeof labels;
  reason?: string;
  nextStep?: string;
  defence?: string;
  prosecution?: string;
  score?: number;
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
  const body = await response.json();
  if (!response.ok) throw Error(body.error);
  return body;
}

export default function Home() {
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
    setBusy("Reviewing evidence…");
    setError("");
    try {
      const next: Result = await send({
        action: "submit",
        text: draft,
        id: result?.id,
      });
      setResult(next);
      setDraft("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Retry your submission.");
    } finally {
      setBusy("");
    }
  }

  async function start() {
    setBusy("Opening microphone…");
    setError("");
    try {
      const finish = await record(async (audio) => {
        stop.current = undefined;
        if (!alive.current) return;
        setBusy("Transcribing…");
        try {
          if (!audio) throw Error();
          const response = await send(audio);
          setDraft(response.text);
        } catch {
          setError("Could not transcribe. Record again or type your answer.");
        } finally {
          setBusy("");
        }
      });
      if (!alive.current) {
        finish();
        return;
      }
      stop.current = finish;
      setBusy("Recording…");
    } catch {
      setError("Microphone unavailable. Allow access or type instead.");
      setBusy("");
    }
  }

  function silence() {
    sequence.current++;
    player.current?.pause();
    player.current = null;
    setPlaying(false);
  }
  async function play(index = 0, token = ++sequence.current) {
    setPlaying(true);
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
        else void play(index + 1, token);
      };
      clip.onerror = () => {
        if (alive.current && token === sequence.current) {
          silence();
          setError("Playback failed. Retry or read the verdict.");
        }
      };
      await clip.play();
    } catch {
      if (alive.current && token === sequence.current) {
        silence();
        setError("Speech unavailable. Retry or read the verdict.");
      }
    }
  }

  return (
    <main
      style={{
        maxWidth: 520,
        margin: "2rem auto",
        padding: "0 1rem",
        fontFamily: "system-ui",
        lineHeight: 1.5,
      }}
    >
      <h1>Kharcha Court</h1>
      <h2>Personal case · English / Hinglish</h2>
      <p>
        Sarvam processes your recording and submitted text. Review your
        transcript before sending. We keep no audio history. Active cases expire
        15 minutes after each submission.
      </p>
      {(!result || result.kind === "question") && (
        <>
          <label htmlFor="draft">
            {result ? (
              <>
                Follow-up {result.round}/2 · {result.question}
              </>
            ) : (
              "What are you buying? Include price, similar items you own, why now and this month’s budget fit."
            )}
          </label>
          <textarea
            style={{ width: "100%", fontSize: 16 }}
            id="draft"
            rows={5}
            maxLength={1000}
            value={draft}
            disabled={!!busy}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p>{draft.length}/1000</p>
          <button disabled={!!busy || !draft.trim()} onClick={submit}>
            Submit evidence
          </button>{" "}
          {busy === "Recording…" ? (
            <button onClick={() => stop.current?.()}>Stop recording</button>
          ) : (
            <button disabled={!!busy || !!draft} onClick={start}>
              Record · 30s max
            </button>
          )}{" "}
          <button disabled={!!busy} onClick={() => setDraft("")}>
            Clear draft
          </button>
        </>
      )}
      {result?.message && <p>{result.message}</p>}
      {result?.decision && (
        <>
          {result.defence && (
            <>
              <p>
                <b>Defence</b> {result.defence}
              </p>
              <p>
                <b>Prosecution</b> {result.prosecution}
              </p>
            </>
          )}
          <h2>{labels[result.decision]}</h2>
          <p>{result.reason}</p>
          <p>
            <b>Next step</b> {result.nextStep}
          </p>
          {result.score !== undefined && (
            <p>
              Court score {result.score}/100 · Prism’s assessment of this
              option, not a forecast.
            </p>
          )}
          {result.id && (
            <>
              <button disabled={muted || playing} onClick={() => play()}>
                Play / replay hearing
              </button>{" "}
              <button
                onClick={() => {
                  silence();
                  setMuted(!muted);
                }}
              >
                {muted ? "Unmute" : "Mute"}
              </button>
            </>
          )}
        </>
      )}
      <p role="status">
        {busy || (playing ? "Loading or playing speech…" : "")}
      </p>
      <p role="alert">{error}</p>
      {result && (
        <button
          disabled={!!busy}
          onClick={() => {
            silence();
            cache.current = [];
            setDraft("");
            setError("");
            setResult(undefined);
          }}
        >
          New case
        </button>
      )}
    </main>
  );
}
