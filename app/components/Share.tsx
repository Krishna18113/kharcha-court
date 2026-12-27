"use client";
import { useState } from "react";

export function Share({decision,reason,score}:{decision:string;reason:string;score?:number}) {
  const [item,setItem]=useState("");
  const [detail,setDetail]=useState("");
  const [error,setError]=useState("");
  async function exportCard(share:boolean){
    setError("");
    try {
      const canvas=document.createElement("canvas");
      canvas.width=1080;
      canvas.height=1350;
      const ctx=canvas.getContext("2d")!;
      ctx.fillStyle="#fff8e9";
      ctx.fillRect(0,0,1080,1350);
      ctx.strokeStyle="#b78c47";
      ctx.lineWidth=5;
      ctx.strokeRect(45,45,990,1260);
      ctx.textAlign="center";
      ctx.fillStyle="#711f35";
      ctx.font="bold 62px Georgia";
      ctx.fillText("⚖  Kharcha Court",540,200);
      ctx.font="48px Arial";
      ctx.fillText(item.trim() || "Personal purchase",540,385,900);
      ctx.font="bold 110px Georgia";
      ctx.fillText(decision.toUpperCase(),540,565,890);
      ctx.font="44px Arial";
      let line="", y=710;
      for(const char of detail.replace(/\s+/g," ")){
        if(ctx.measureText(line+char).width>865){
          ctx.fillText(line,540,y);
          y+=60;
          line="";
        }
        line+=char;
      }
      ctx.fillText(line,540,y);
      if(score!==undefined) ctx.fillText("Court assessment · "+score+"/100",540,1190);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve));
      if(!blob) throw Error();
      const file=new File([blob],"kharcha-court.png",{type:"image/png"});
      if(share && navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file]});
      } else {
        const a=document.createElement("a");
        a.href=URL.createObjectURL(file);
        a.download=file.name;
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }
    } catch(e){
      if(!(e instanceof DOMException && e.name==="AbortError")) setError("Could not share. Try downloading the card.");
    }
  }
  return <details><summary>Share verdict</summary>
    <p>The card includes your verdict and any court score. Only add details you want others to see.</p>
    <label>Purchase<input maxLength={40} value={item} placeholder="Personal purchase" onChange={e=>setItem(e.target.value)}/></label>
    <label>Public reason<textarea maxLength={110} value={detail} onChange={e=>setDetail(e.target.value)}/></label>
    <button onClick={()=>setDetail(reason.slice(0,110))}>Copy reason for review</button>
    <button onClick={()=>exportCard(true)}>Share card</button>
    <button onClick={()=>exportCard(false)}>Download PNG</button>
    <p role="alert">{error}</p>
  </details>
}
