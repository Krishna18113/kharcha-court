// Run manually with Node 24. Only synthetic purchase data leaves this process.
const key = process.env.SARVAM_API_KEY;
if (!key) throw Error("Configure SARVAM_API_KEY before testing");
const purchase = "I want to buy shoes for eight thousand rupees.";
async function check(name, path, data, summarize) {
  const multipart = data instanceof FormData;
  const start = Date.now();
  try {
    const response = await fetch("https://api.sarvam.ai/" + path, {
      method: "POST",
      headers: {"api-subscription-key":key, ...(multipart ? {} : {"Content-Type":"application/json"})},
      body: multipart ? data : JSON.stringify(data),
      signal: AbortSignal.timeout(60000)
    });
    console.log(name, response.status, Date.now()-start, "ms");
    if (!response.ok) throw Error("HTTP " + response.status);
    const result = await response.json();
    console.log(summarize(result));
    return result;
  } catch (error) {
    console.error(name, error.message.replaceAll(key, "[redacted]"));
    process.exitCode = 1;
  }
}

const voice = await check("Bulbul","text-to-speech",{
  model:"bulbul:v4-flash", speaker:"shubh_enhi_ads", language_code:"en-IN", text:purchase
}, data => {
  const bytes = Buffer.from(data.audios[0],"base64");
  if (bytes.toString("ascii",0,4)!=="RIFF") throw Error("Expected WAV");
  return {wavBytes:bytes.length};
});
if (voice) {
  const form = new FormData();
  form.set("model","saaras:v4");
  form.set("file",new Blob([Buffer.from(voice.audios[0],"base64")],{type:"audio/wav"}),"case.wav");
  await check("Saaras","speech-to-text",form,data => data.transcript);
} else console.log("Saaras skipped because no audio was generated");

await check("105B","v2/chat/completions",{
  model:"sarvam-105b",
  messages:[{role:"user",content:"Extract the item as JSON. "+purchase}],
  response_format:{type:"json_schema",json_schema:{name:"purchase",strict:true,
    schema:{type:"object",properties:{item:{type:"string"}},required:["item"],additionalProperties:false}}}
},data => JSON.parse(data.choices[0].message.content));

await check("Prism","v2/systemone",{
  model:"sarvam-prism",state:purchase,
  questions:{decision:{type:"choice",instructions:"Is there enough information to decide?",
    criteria:{READY:"Need and affordability established",MISSING:"Need or affordability unknown"}}}
},data => data);
