import type { Language } from "../../lib/language";
export type Mode = "personal" | "business";
export const languages = {
  "en-IN": "English / Hinglish",
  "hi-IN": "हिन्दी",
  "te-IN": "తెలుగు",
};
const strings = {
  transcript: ["Read the arguments", "दलीलें पढ़ें", "వాదనలు చదవండి"],
  personal: ["Personal Court", "निजी अदालत", "వ్యక్తిగత కోర్టు"],
  business: ["Business Court", "कारोबार की अदालत", "వ్యాపార కోర్టు"],
  personalQ: [
    "Should I spend my money on this?",
    "क्या मुझे इस पर पैसे खर्च करने चाहिए?",
    "దీనిపై డబ్బు ఖర్చు చేయాలా?",
  ],
  businessQ: [
    "Will this purchase help my business?",
    "क्या इस खरीद से कारोबार को फ़ायदा होगा?",
    "ఈ కొనుగోలు నా వ్యాపారానికి ఉపయోగపడుతుందా?",
  ],
  title: ["Before you spend,", "खर्च करने से पहले,", "ఖర్చు చేసే ముందు"],
  tag: ["take it to court.", "अदालत में पूछें।", "కోర్టును అడగండి."],
  intro: [
    "Tell us what you’re eyeing. Two AI lawyers argue both sides, and the judge gives you a verdict.",
    "अपनी खरीद के बारे में बताएं। दो एआई वकील दोनों पक्ष रखेंगे और जज फ़ैसला सुनाएंगे।",
    "ఏం కొనాలనుకుంటున్నారో చెప్పండి. ఇద్దరు ఏఐ న్యాయవాదులు వాదిస్తారు. న్యాయమూర్తి తీర్పు చెబుతారు.",
  ],
  start: ["Start a case", "मामला शुरू करें", "కేసు మొదలుపెట్టండి"],
  new: ["New case", "नया मामला", "కొత్త కేసు"],
  home: ["Choose another court", "अदालत बदलें", "కోర్టు మార్చండి"],
  change: [
    "Changing language starts a new case. Continue?",
    "भाषा बदलने से नया मामला शुरू होगा। आगे बढ़ें?",
    "భాష మారిస్తే కొత్త కేసు మొదలవుతుంది. కొనసాగించాలా?",
  ],
  ask: [
    "What are you thinking of buying?",
    "आप क्या खरीदना चाहते हैं?",
    "ఏం కొనాలనుకుంటున్నారు?",
  ],
  shop: [
    "What does your business need?",
    "कारोबार के लिए क्या चाहिए?",
    "మీ వ్యాపారానికి ఏం కావాలి?",
  ],
  help: [
    "Speak or type the item, price in digits, similar items you own, why now and how it fits this month’s budget.",
    "बोलें या लिखें। सामान, कीमत अंकों में, ऐसी चीज़ें जो आपके पास हैं, अभी खरीदने की वजह और इस महीने के बजट में गुंजाइश बताएं।",
    "మాట్లాడండి లేదా రాయండి. వస్తువు, ధర అంకెల్లో, మీ దగ్గర ఇలాంటివి ఉన్నాయా, ఇప్పుడెందుకు, ఈ నెల బడ్జెట్ సరిపోతుందా చెప్పండి.",
  ],
  shopHelp: [
    "Give the item and price, expected extra monthly net profit and available cash. Use digits and a separate sentence for each amount.",
    "सामान और कीमत, खर्च के बाद अतिरिक्त मासिक मुनाफ़ा और उपलब्ध नकद बताएं। हर रकम अलग वाक्य में अंकों में लिखें।",
    "వస్తువు, ధర, ఖర్చులు పోగా నెలకు అదనపు లాభం, అందుబాటులో ఉన్న నగదు చెప్పండి. ప్రతి మొత్తాన్ని వేరు వాక్యంలో అంకెల్లో రాయండి.",
  ],
  example: ["Shoes for ₹8,000.", "जूते ₹8000 के।", "బూట్లు ₹8000."],
  equipment: [
    "Freezer ₹40000. Extra monthly profit ₹5000. Available cash ₹50000.",
    "फ्रीज़र ₹40000। अतिरिक्त मासिक मुनाफ़ा ₹5000। उपलब्ध नकद ₹50000।",
    "ఫ్రీజర్ ₹40000. నెలకు అదనపు లాభం ₹5000. అందుబాటులో ఉన్న నగదు ₹50000.",
  ],
  try: ["Try an example", "उदाहरण देखें", "ఉదాహరణ చూడండి"],
  evidence: ["Submitted evidence", "दिए गए सबूत", "ఇచ్చిన ఆధారాలు"],
  round: ["Follow-up", "अगला सवाल", "అదనపు ప్రశ్న"],
  record: [
    "Record up to 30 seconds",
    "30 सेकंड तक रिकॉर्ड करें",
    "30 సెకన్ల వరకు రికార్డ్ చేయండి",
  ],
  stop: ["Stop", "रोकें", "ఆపండి"],
  recording: ["Recording", "रिकॉर्ड हो रहा है", "రికార్డ్ అవుతోంది"],
  opening: ["Opening microphone…", "माइक खुल रहा है…", "మైక్ తెరుస్తున్నాం…"],
  transcribing: ["Transcribing…", "आवाज़ को लिख रहे हैं…", "మాటలను రాస్తున్నాం…"],
  review: ["Reviewing evidence…", "सबूतों की जाँच हो रही है…", "ఆధారాలు పరిశీలిస్తున్నాం…"],
  draft: [
    "Type here or edit your transcript…",
    "यहाँ लिखें या रिकॉर्ड किया हुआ जवाब सुधारें…",
    "ఇక్కడ రాయండి లేదా మీ మాటల పాఠాన్ని సవరించండి…",
  ],
  clear: ["Clear draft", "जवाब मिटाएं", "తొలగించండి"],
  submit: ["Submit evidence", "सबूत दें", "ఆధారాలు పంపండి"],
  privacy: [
    "Sarvam AI processes recordings and submitted text. Check the transcript and price before sending. Audio isn’t saved. Cases expire after 15 minutes.",
    "Sarvam AI आपकी आवाज़ और भेजा गया जवाब पढ़ता है। भेजने से पहले जवाब और कीमत जाँचें। ऑडियो सेव नहीं होता। मामला 15 मिनट बाद बंद हो जाता है।",
    "Sarvam AI మీ ఆడియో, పంపిన వివరాలను విశ్లేషిస్తుంది. పంపే ముందు పాఠం, ధర చూడండి. ఆడియో నిల్వ చేయము. కేసు 15 నిమిషాల తర్వాత ముగుస్తుంది.",
  ],
  hearing: ["The hearing", "सुनवाई", "విచారణ"],
  defence: ["Defence", "खरीद के पक्ष में", "కొనుగోలుకు అనుకూలంగా"],
  prosecution: ["Prosecution", "खरीद के खिलाफ़", "కొనుగోలుకు వ్యతిరేకంగా"],
  judge: ["Judge", "जज", "న్యాయమూర్తి"],
  play: ["Play hearing", "सुनवाई सुनें", "విచారణ వినండి"],
  replay: ["Replay", "फिर सुनें", "మళ్లీ వినండి"],
  mute: ["Mute", "आवाज़ बंद करें", "శబ్దం ఆపండి"],
  unmute: ["Unmute", "आवाज़ खोलें", "శబ్దం ఆన్ చేయండి"],
  loading: ["Loading speech…", "आवाज़ आ रही है…", "ఆడియో సిద్ధమవుతోంది…"],
  verdict: ["The verdict", "फ़ैसला", "తీర్పు"],
  next: ["Next step", "अगला कदम", "తదుపరి అడుగు"],
  score: ["Court score", "अदालत का स्कोर", "కోర్టు స్కోరు"],
  assessment: [
    "Prism’s assessment of this option. It doesn’t predict the future.",
    "यह इस विकल्प पर Prism का आकलन है। यह भविष्यवाणी नहीं है।",
    "ఇది ఈ ఎంపికపై Prism అంచనా. భవిష్యత్తును సూచించదు.",
  ],
  cost: ["Purchase price", "खरीद की कीमत", "కొనుగోలు ధర"],
  profit: ["Extra monthly profit", "अतिरिक्त मासिक मुनाफ़ा", "నెలకు అదనపు లాభం"],
  cash: ["Available cash", "उपलब्ध नकद", "అందుబాటులో ఉన్న నగదు"],
  payback: ["Payback period", "लागत वसूली का समय", "ఖర్చు తిరిగి వచ్చే కాలం"],
  months: ["months", "महीने", "నెలలు"],
  month: ["month", "महीना", "నెల"],
  storage: [
    "Personal outcomes and language stay in this browser’s localStorage.",
    "निजी खरीद के नतीजे और भाषा इसी ब्राउज़र के localStorage में रहते हैं।",
    "వ్యక్తిగత కొనుగోలు ఫలితాలు, భాష ఈ బ్రౌజర్ localStorage లో ఉంటాయి.",
  ],
  storeFail: [
    "Couldn’t access saved data. Check browser storage settings.",
    "सेव किए गए डेटा तक पहुँच नहीं मिली। ब्राउज़र स्टोरेज जाँचें।",
    "నిల్వ వివరాలు అందుబాటులో లేవు. బ్రౌజర్ సెట్టింగులు చూడండి.",
  ],
  outcome: [
    "What happened with your purchase?",
    "आपकी खरीद का क्या हुआ?",
    "మీ కొనుగోలు ఏమైంది?",
  ],
  bought: ["I bought it", "खरीद लिया", "కొన్నాను"],
  skipped: ["I skipped it", "नहीं खरीदा", "కొనలేదు"],
  undecided: ["Still deciding", "अभी सोच रहा हूँ", "ఇంకా ఆలోచిస్తున్నాను"],
  saved: [
    "saved on purchases you skipped",
    "की बचत हुई जो आपने नहीं खरीदा",
    "కొనకుండా ఆదా చేశారు",
  ],
  share: ["Share verdict", "फ़ैसला साझा करें", "తీర్పు పంచుకోండి"],
  public: [
    "Only the verdict, price, score and payback are included when available. Review any optional details before sharing.",
    "उपलब्ध होने पर फ़ैसला, कीमत, स्कोर और वसूली का समय शामिल हैं। अतिरिक्त जानकारी साझा करने से पहले जाँचें।",
    "అందుబాటులో ఉన్న తీర్పు, ధర, స్కోరు, ఖర్చు తిరిగివచ్చే కాలం ఉంటాయి. అదనపు వివరాలు పంచుకునే ముందు చూడండి.",
  ],
  item: [
    "Purchase name (optional)",
    "सामान का नाम (वैकल्पिक)",
    "వస్తువు పేరు (ఐచ్ఛికం)",
  ],
  reason: [
    "Public reason (optional)",
    "साझा करने की वजह (वैकल्पिक)",
    "పంచుకునే కారణం (ఐచ్ఛికం)",
  ],
  copy: ["Add reason for review", "वजह जाँचने के लिए जोड़ें", "సమీక్షకు కారణం చేర్చండి"],
  download: ["Download image", "चित्र डाउनलोड करें", "చిత్రం డౌన్‌లోడ్ చేయండి"],
  shareFail: [
    "Sharing failed. Try downloading the image.",
    "साझा नहीं हो सका। चित्र डाउनलोड करें।",
    "పంచుకోలేకపోయాం. చిత్రాన్ని డౌన్‌లోడ్ చేయండి.",
  ],
  micFail: [
    "Microphone unavailable. Allow access or type instead.",
    "माइक उपलब्ध नहीं है। अनुमति दें या लिखें।",
    "మైక్ అందుబాటులో లేదు. అనుమతి ఇవ్వండి లేదా రాయండి.",
  ],
  voiceFail: [
    "Record again or type your answer.",
    "फिर रिकॉर्ड करें या जवाब लिखें।",
    "మళ్లీ రికార్డ్ చేయండి లేదా రాయండి.",
  ],
  playFail: [
    "Retry playback or read the text.",
    "फिर सुनें या पढ़ें।",
    "మళ్లీ వినండి లేదా చదవండి.",
  ],
  network: [
    "Check your connection and retry.",
    "इंटरनेट जाँचें और फिर कोशिश करें।",
    "ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.",
  ],
  bad: [
    "Describe only the purchase in 1–1,000 characters or record up to 30 seconds.",
    "सिर्फ़ खरीद का विवरण 1–1000 अक्षरों में दें या 30 सेकंड तक रिकॉर्ड करें।",
    "కొనుగోలు వివరాలు మాత్రమే 1–1000 అక్షరాల్లో ఇవ్వండి లేదా 30 సెకన్ల వరకు రికార్డ్ చేయండి.",
  ],
  expired: [
    "Case expired or busy. Retry or start a new case.",
    "मामला बंद है या व्यस्त है। फिर कोशिश करें या नया मामला शुरू करें।",
    "కేసు ముగిసింది లేదా పరిశీలనలో ఉంది. మళ్లీ ప్రయత్నించండి లేదా కొత్త కేసు మొదలుపెట్టండి.",
  ],
  format: [
    "Unsupported format. Type your answer.",
    "यह फ़ॉर्मेट नहीं चलता। जवाब लिखें।",
    "ఈ ఫార్మాట్ పనిచేయదు. సమాధానం రాయండి.",
  ],
  limit: [
    "Court is busy. Retry in one minute.",
    "अदालत व्यस्त है। एक मिनट बाद फिर कोशिश करें।",
    "కోర్టు బిజీగా ఉంది. ఒక నిమిషం తర్వాత ప్రయత్నించండి.",
  ],
  provider: [
    "Response could not be verified. Please retry.",
    "जवाब की पुष्टि नहीं हुई। फिर कोशिश करें।",
    "జవాబు నిర్ధారించలేకపోయాం. మళ్లీ ప్రయత్నించండి.",
  ],
  server: [
    "Case storage unavailable. Retry shortly.",
    "मामला सेव नहीं हो सका। थोड़ी देर बाद कोशिश करें।",
    "కేసు నిల్వ అందుబాటులో లేదు. కాసేపటికి ప్రయత్నించండి.",
  ],
  timeout: [
    "Court timed out. Retry.",
    "समय समाप्त हुआ। फिर कोशिश करें।",
    "సమయం ముగిసింది. మళ్లీ ప్రయత్నించండి.",
  ],
  retry: ["Retry", "फिर कोशिश करें", "మళ్లీ ప్రయత్నించండి"],
  language: ["Language", "भाषा", "భాష"],
};
export type Key = keyof typeof strings;
export type Text = (key: Key) => string;
export function translator(lang: Language): Text {
  const index = Object.keys(languages).indexOf(lang);
  return (key) => strings[key][index];
}
export function money(value?: number | null) {
  return value != null && Number.isSafeInteger(value)
    ? "₹" + (value / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })
    : "—";
}
export function months(value: number | null | undefined, t: Text) {
  if (value == null || !Number.isFinite(value) || value <= 0) return "";
  return (
    (value < 0.01
      ? "<0.01"
      : value.toLocaleString("en-IN", { maximumFractionDigits: 2 })) +
    " " +
    t(value === 1 ? "month" : "months")
  );
}
