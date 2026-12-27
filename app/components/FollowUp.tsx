import { useState, useSyncExternalStore } from "react";

const key="kharcha:last-verdict";
function read(){
  try { return localStorage.getItem(key); } catch { return null; }
}
const subscribe=()=>()=>{};
export function FollowUp(){
  const saved=useSyncExternalStore(subscribe,read,()=>null);
  const [message,setMessage]=useState("");
  if(message) return <p role="status">{message}</p>;
  if(!saved) return null;
  let entry;
  try { entry=JSON.parse(saved); } catch { return null; }
    if(!entry || !Number.isSafeInteger(entry.costPaise) || entry.outcome) return null;
    return <aside>
      <strong>Did you buy the ₹{(entry.costPaise/100).toLocaleString("en-IN",{maximumFractionDigits:2})} purchase?</strong>
      <div>{["Bought","Skipped","Still deciding"].map(answer=><button key={answer} onClick={()=>{
        try{
          if(answer!=="Still deciding" && read()===saved)
            localStorage.setItem(key,JSON.stringify({...entry,outcome:answer}));
          setMessage(answer==="Still deciding"?"We will ask next time.":"Saved on this device.");
        }catch{setMessage("Browser storage is unavailable.")}
      }}>{answer}</button>)}</div>
    </aside>

}
export function remember(id:string,costPaise:number){
  localStorage.setItem(key,JSON.stringify({id,costPaise}));
}

