import { z } from "zod";
export const languageSchema = z.enum(["en-IN", "hi-IN", "te-IN"]);
export type Language = z.infer<typeof languageSchema>;
export const copy = {
  "en-IN": {
    name: "English",
    script: /[a-z]/i,
    labels: {
      BUY: "Buy",
      WAIT: "Wait",
      DONT_BUY: "Don't buy",
      NOT_ENOUGH_PROOF: "Not enough proof",
    },
    decline:
      "This court cannot advise on tax, loans, investments, medical or legal matters. Please consult a qualified professional.",
    missing: "Some purchase details are still unclear.",
    note: {
      unknown_profit: "Find out the extra monthly profit to estimate payback.",
      nonpositive_profit:
        "There is no positive extra profit to recover the cost.",
      missing_price: "Check the purchase price to estimate payback.",
      available: null,
    },
  },
  "hi-IN": {
    name: "Hindi in Devanagari",
    script: /[अ-ह]/,
    labels: {
      BUY: "खरीदें",
      WAIT: "अभी रुकें",
      DONT_BUY: "न खरीदें",
      NOT_ENOUGH_PROOF: "पर्याप्त जानकारी नहीं है",
    },
    decline: "कर, ऋण, निवेश, चिकित्सा या कानूनी सलाह के लिए योग्य विशेषज्ञ से बात करें।",
    missing: "खरीद की कुछ जानकारी अभी स्पष्ट नहीं है।",
    note: {
      unknown_profit: "पहले अतिरिक्त मासिक मुनाफ़ा पता करें।",
      nonpositive_profit: "अतिरिक्त मुनाफ़ा नहीं है, इसलिए इससे लागत नहीं निकल सकती।",
      missing_price: "पहले खरीद की कीमत पता करें।",
      available: null,
    },
    details: {
      item: "सामान का नाम",
      price: "कीमत रुपये में (अंकों में)",
      owned: "पहले से मौजूद ऐसी चीज़ें या उनकी कमी",
      why: "अभी खरीदने की वजह",
      budget: "इस महीने के बजट में इसकी गुंजाइश",
      profit: "खर्च के बाद अतिरिक्त मासिक मुनाफ़ा",
      cash: "उपलब्ध नकद राशि",
    },
  },
  "te-IN": {
    name: "Telugu in Telugu script",
    script: /[అ-హ]/,
    labels: {
      BUY: "కొనండి",
      WAIT: "ఆగండి",
      DONT_BUY: "కొనవద్దు",
      NOT_ENOUGH_PROOF: "తగిన సమాచారం లేదు",
    },
    decline:
      "పన్ను, రుణం, పెట్టుబడి, వైద్యం లేదా చట్టపరమైన సలహా కోసం అర్హత కలిగిన నిపుణుడిని సంప్రదించండి.",
    missing: "కొనుగోలు వివరాలు ఇంకా స్పష్టంగా లేవు.",
    note: {
      unknown_profit: "ముందుగా అదనపు నెలవారీ లాభం తెలుసుకోండి.",
      nonpositive_profit: "అదనపు లాభం లేదు కాబట్టి దానితో ఖర్చు తిరిగి రాదు.",
      missing_price: "ముందు కొనుగోలు ధర తెలుసుకోండి.",
      available: null,
    },
    details: {
      item: "వస్తువు పేరు",
      price: "రూపాయల్లో ధర (అంకెల్లో)",
      owned: "ఇలాంటి వస్తువులు మీ దగ్గర ఉన్నాయా లేదా",
      why: "ఇప్పుడే కొనడానికి కారణం",
      budget: "ఈ నెల బడ్జెట్ సరిపోతుందా లేదా",
      profit: "ఖర్చులు పోగా నెలకు అదనపు లాభం",
      cash: "అందుబాటులో ఉన్న నగదు",
    },
  },
};
