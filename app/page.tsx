"use client";

import { useEffect, useRef, useState } from "react";
import { FollowUp, remember } from "./components/FollowUp";
import { Bench, Portrait } from "./components/Bench";
import { Share } from "./components/Share";
import "./globals.css";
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
  const body = await response.json();
  if (!response.ok) throw Error(body.error);
  return body;
}

export default function Home() {
  const [started,setStarted]=useState(false);
  const [evidence,setEvidence]=useState<string[]>([]);
  const [seconds,setSeconds]=useState(0);
  const [speaker,setSpeaker]=useState(-1);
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
      setEvidence(old=>[...old,draft]);
      setResult(next);
      if(next.kind==="verdict" && next.id && next.costPaise){
        try { remember(next.id,next.costPaise); }
        catch { setError("Browser storage unavailable. This case will not be remembered."); }
      }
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
      setSeconds(0);
      setBusy("Recording…");
    } catch {
      setError("Microphone unavailable. Allow access or type instead.");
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
        else { setSpeaker(-1); void play(index + 1, token); }
      };
      clip.onerror = () => {
        if (alive.current && token === sequence.current) {
          silence();
          setError("Playback failed. Retry or read the verdict.");
        }
      };
      clip.onplaying=()=>{if(token===sequence.current) setSpeaker(index)};
      await clip.play();
    } catch {
      if (alive.current && token === sequence.current) {
        silence();
        setError("Speech unavailable. Retry or read the verdict.");
      }
    }
  }


  const recording=busy==="Recording…";
  useEffect(()=>{
    if(!recording) return;
    const timer=setInterval(()=>setSeconds(s=>Math.min(30,s+1)),1000);
    return ()=>clearInterval(timer);
  },[recording]);

  function reset(home=false){
    silence();
    cache.current=[];
    setStarted(!home);
    setResult(undefined);
    setEvidence([]);
    setDraft("");
    setError("");
  }
  const roles=["Defence","Prosecution","Judge"];
  return <>
    <header className="flex items-center justify-between">
      <button className="brand" disabled={!!busy} onClick={()=>reset(true)}>⚖︎ Kharcha Court</button>
      <small>PERSONAL COURT</small>
    </header>
    {!started ? <main className="landing">
      <Bench/>
      <section>
        <FollowUp/>
        <small>✦ &nbsp; THE COURT IS IN SESSION</small>
        <h1>Before you <em>spend,</em><br/>take it to court.</h1>
        <p>Tell us what you’re eyeing. Two AI lawyers argue both sides, and the judge gives you a verdict.</p>
        <button className="primary" onClick={()=>setStarted(true)}>Start a case &nbsp; →</button>
        <div className="note">Speak or type in English or Hinglish</div>
      </section>
    </main> : <main className="case">
      <div className="flex items-center justify-between">
        <small>ENGLISH / HINGLISH</small>
        {result && <button disabled={!!busy} onClick={()=>reset()}>New case</button>}
      </div>
      {!!evidence.length && <details><summary>Submitted evidence ({evidence.length})</summary>
        {evidence.map((text,i)=><p key={i}>{text}</p>)}</details>}
      {(!result || result.kind==="question") && <>
        {result && <div className="row"><Portrait role={2}/>Judge · Follow-up {result.round} of 2</div>}
        <h2><label htmlFor="draft">{result?.question || "What are you thinking of buying?"}</label></h2>
        {!result && <p>Include the price, what you already own, why now and how it fits this month’s budget.</p>}
        <button className="mic" disabled={!recording && (!!busy || !!draft)} onClick={recording?()=>stop.current?.():start}>
          {recording ? "■ Stop · "+seconds+" / 30s" : <><svg width="22" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v4"/></svg>Record · 30s max</>}
        </button>
        <textarea id="draft" rows={4} placeholder="Type here or edit your transcript…" value={draft} disabled={!!busy} maxLength={1000} onChange={e=>setDraft(e.target.value)}/>
        <div className="flex items-center justify-between">
          <button disabled={!!busy || !draft} onClick={()=>setDraft("")}>Clear draft</button>
          <span>{draft.length}/1000</span>
        </div>
        {!result && !draft && <div>Try {["Shoes for ₹8,000","A phone for ₹25,000"].map(x=><button disabled={!!busy} key={x} onClick={()=>setDraft(x+". ")}>{x}</button>)}</div>}
        <button className="primary" disabled={!!busy || !draft.trim() || draft.length>1000} onClick={submit}>Submit evidence →</button>
        <p className="note">Sarvam AI processes recordings and submitted text. Check your transcript and price before sending. Audio isn’t saved. Cases expire after 15 minutes. Replies are in English. Browser localStorage keeps only the latest scored case ID, price and outcome for your next visit.</p>
      </>}
      {result?.message && <p>{result.message}</p>}
      {result?.decision && <>
        {result.defence && <>
          <h2>The hearing</h2>
          {[result.defence,result.prosecution].map((line,i)=><div key={i} className={"row "+(speaker===i?"active":"")}>
            <Portrait role={i}/><div><small>{roles[i]}</small><p>{line}</p></div></div>)}
          <button disabled={muted} onClick={()=>playing?silence():play()}>{playing?"Stop hearing":"Play / replay hearing"}</button>
          <button onClick={()=>{silence();setMuted(!muted)}}>{muted?"Unmute":"Mute"}</button>
        </>}
        <div className={"row "+(speaker===2?"active":"")}><Portrait role={2}/>
          <div><small>THE VERDICT</small><h2 className="stamp">{labels[result.decision]}</h2></div>
        </div>
        <p>{result.reason}</p><p><strong>Next step</strong> · {result.nextStep}</p>
        {result.score!==undefined && <p>Court score {result.score}/100 · Prism assesses this option. The score doesn’t predict the future.</p>}
        <Share decision={labels[result.decision]} reason={result.reason || ""} score={result.score}/>
      </>}
      <p role="status">{recording?"Recording…":busy || (playing?(speaker<0?"Loading speech…":roles[speaker]+" speaking"):"")}</p>
      <p role="alert">{error}</p>
    </main>}
  </>
}
