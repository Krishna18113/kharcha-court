"use client";

import {useState} from "react";

export default function Home() {
  const [draft, setDraft] = useState("");
  return <main>
    <h1>Kharcha Court</h1>
    <p>Before you or your shop spends money, take it to court.</p>
    <h2>Personal case</h2>
    <label htmlFor="draft">What are you buying and how much does it cost?</label>
    <br/>
    <textarea id="draft" rows={4} maxLength={1000} value={draft}
      onChange={event => setDraft(event.target.value)}
      placeholder="Shoes for ₹8,000"/>
    <p>{draft.length}/1000 characters</p>
    <button disabled={!draft} onClick={() => setDraft("")}>Clear draft</button>
    <p>Draft only. This page sends nothing and clears on reload.</p>
  </main>;
}
