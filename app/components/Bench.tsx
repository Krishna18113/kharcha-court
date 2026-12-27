export function Portrait({role}: {role:number}) {
  const judge = role === 2, woman = role === 0;
  return <svg viewBox="0 0 150 165" aria-hidden="true" className="portrait">
    <g stroke="#2c2022" strokeWidth="3" strokeLinejoin="round" fill="#302428">
      {woman && <ellipse cx="75" cy="82" rx="49" ry="66"/>}
      <path d="M9 165Q9 115 75 113Q141 115 141 165" fill={judge?"#46202c":"#282632"}/>
      <path fill="#fff9e9" d="M48 117L75 156L102 117L75 110Z"/>
      <path fill="#fff9e9" d="M69 132H81L88 162H62Z"/>
      <rect x="31" y="23" width="88" height="99" rx="43" fill={woman?"#e8a370":judge?"#ce8153":"#ae603d"}/>
      <path fill={judge?"#ddd0b8":"#302428"} d={woman?"M28 72Q14 15 71 12Q127 6 121 70Q99 54 88 30Q65 59 28 72Z":"M31 71Q9 22 46 19Q81 -6 120 16L110 24Q130 33 118 67L104 39Q72 50 45 38Z"}/>
      {[55,95].map(x=><g key={x}>
        <path d={`M${x-9} 58q9 -5 18 0`} fill="none"/>
        <circle cx={x} cy="73" r="2.6"/>
        {judge && <circle cx={x} cy="73" r="16" fill="none"/>}
      </g>)}
      {judge && <path d="M71 72h8"/>}
      {woman ? <circle cx="75" cy="54" r="3" fill="#962339" stroke="none"/> :
        <path d="M75 92Q60 84 51 101Q64 104 75 97Q86 104 99 101Q89 84 75 92" fill={judge?"#ddd0b8":"#302428"}/>}
      <path d={woman?"M62 94q13 13 26 0":"M68 106q7 3 14 0"} fill="none" strokeLinecap="round"/>
    </g>
  </svg>
}

export function Bench(){
  return <div className="bench" aria-hidden="true">
    <div className="arch"><span>⚖︎</span></div>
    <Portrait role={2}/><Portrait role={0}/><Portrait role={1}/>
    <div className="wood"><b>✦ &nbsp; KHARCHA COURT &nbsp; ✦</b></div>
  </div>
}
