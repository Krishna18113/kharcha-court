import { copy, languageSchema, type Language } from "../../../lib/language";
import { businessEvidence } from "../../../lib/business";
import { z } from "zod";
import {
  evidence,
  followUp,
  prompts,
  restricted,
  unsafeInstruction,
  verdict,
  type Field,
  fields,
} from "../../../lib/court";
import {
  extractBusiness,
  extract,
  decide,
  explain,
  speak,
  transcribe,
} from "./sarvam";

import { admit, claim, save, StoreError } from "./store";
const modeSchema = z.enum(["personal", "business"]);
const hearing = z.strictObject({
  mode: modeSchema.optional(),
  language: languageSchema.optional(),
  turns: z
    .array(
      z.strictObject({ question: z.string(), answer: z.string().max(1000) }),
    )
    .max(2),
  asked: z.array(z.array(z.enum(fields))).max(2),
  lines: z.array(z.string().max(500)).min(3).max(4).optional(),
  expires: z.int(),
});
type Hearing = z.infer<typeof hearing>;
const input = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("submit"),
    mode: modeSchema.optional(),
    language: languageSchema.optional(),
    id: z.uuid().optional(),
    text: z.string().max(1000).trim().min(1),
  }),
  z.strictObject({
    action: z.literal("speak"),
    id: z.uuid(),
    index: z.int().min(0).max(3),
  }),
]);
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const error = (message: string, status: number) =>
  reply({ error: message }, status);
const question = (keys: Field[], lang: Language) => {
  if (!keys.length) return "";
  if (lang !== "en-IN") {
    const details = copy[lang].details;
    const list = keys.map((k) => details[k]).join(", ");
    return lang === "hi-IN"
      ? "क्या आप ये विवरण बता सकते हैं — " + list + "?"
      : "ఈ వివరాలు చెప్పగలరా — " + list + "?";
  }
  if (keys.length === 1) return prompts[keys[0]];
  const details = {
    profit: "expected extra monthly net profit",
    cash: "available cash in rupees",
    item: "the purchase",
    price: "its price in rupees (digits)",
    owned: "similar items you own (or none)",
    why: "why you need it now",
    budget: "whether it fits this month's budget",
  };
  return (
    "Could you tell us about " +
    new Intl.ListFormat("en").format(keys.map((k) => details[k])) +
    "?"
  );
};

async function read(request: Request, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

export async function POST(request: Request) {
  const audio =
    request.headers.get("content-type") === "application/octet-stream";
  if (
    !audio &&
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return error("Send JSON or recorded audio.", 415);
  const bytes = await read(request, audio ? 960000 : 8192).catch(() => null);
  if (!bytes?.length || (audio && bytes.length % 2))
    return error("Use up to 30 seconds of audio or 1,000 characters.", 400);
  let payload: unknown;
  if (!audio) {
    try {
      payload = JSON.parse(bytes.toString());
    } catch {
      return error("Send valid JSON.", 400);
    }
  }
  const parsed = audio ? null : input.safeParse(payload);
  if (parsed && !parsed.success)
    return error("Check your submission and use 1–1,000 characters.", 400);
  let restore: () => Promise<void> | undefined;
  try {
    if (!(await admit()))
      return error("Court is busy. Retry in one minute.", 429);
    if (audio) return reply({ text: await transcribe(bytes) });
    const body = parsed!.data!;
    let h: Hearing = { turns: [], asked: [], expires: 0 };
    if (body.id) {
      const id = body.id;
      const raw = await claim(id, body.action === "submit");
      if (!raw)
        return error("Case expired or busy. Retry or start a new case.", 409);
      h = hearing.parse(JSON.parse(raw));
      if (h.expires <= Date.now())
        return error("Case expired. Start a new case.", 409);
      if (body.action === "submit") restore = () => save(id, raw, h.expires);
    }
    if (body.action === "speak") {
      const line = h.lines?.[body.index];
      if (!line)
        return error("No speech available. Read the text instead.", 400);
      return reply({
        audio: await speak(line, body.index === 3 ? 2 : body.index, h.language),
      });
    }
    if (h.lines || h.turns.length >= 3) return error("Start a new case.", 409);
    const lang = h.language ?? body.language ?? "en-IN";
    if (body.language && body.language !== lang)
      return error("Start a new case to change language.", 400);
    const local = copy[lang];
    const decline = { kind: "declined", message: local.decline };
    const mode = h.mode ?? body.mode ?? "personal";
    if (body.mode && body.mode !== mode)
      return error("Start a new case to change mode.", 400);
    const finish = async (result: object, next?: Partial<Hearing>) => {
      if (!next) {
        restore = undefined;
        return reply(result);
      }
      const id = crypto.randomUUID();
      const entry = hearing.parse({
        turns: [],
        asked: [],
        ...next,
        language: lang,
        mode,
        expires: Date.now() + 900000,
      });
      await save(id, JSON.stringify(entry), entry.expires);
      restore = undefined;
      return reply({ ...result, id });
    };
    if (restricted(body.text)) return await finish(decline);
    if (unsafeInstruction(body.text))
      return error(
        "Please describe only the purchase and evidence, without instructions to the court.",
        400,
      );
    const turns = [
      ...h.turns,
      { question: question(h.asked.at(-1) ?? [], lang), answer: body.text },
    ];
    const answers = turns.map((t) => t.answer);
    const data =
      mode === "business" ? await extractBusiness(turns) : await extract(turns);
    if (data.restricted) return await finish(decline);
    const reviewed =
      "profit" in data
        ? businessEvidence(data, answers, h.asked)
        : evidence(data, answers, h.asked);
    const { facts, missing, costPaise, fits } = reviewed;
    const metrics = "metrics" in reviewed ? reviewed.metrics : undefined;
    const extra = metrics
      ? {
          mode,
          ...metrics,
          paybackNote: local.note[metrics.paybackStatus],
        }
      : {};
    const keys = followUp(missing, data.first, h.asked);
    if (keys.length)
      return await finish(
        {
          kind: "question",
          question: question(keys, lang),
          round: turns.length,
        },
        { turns, asked: [...h.asked, keys] },
      );
    if (missing.length)
      return await finish({
        kind: "verdict",
        ...extra,
        label: local.labels.NOT_ENOUGH_PROOF,
        ...verdict.parse({
          decision: "NOT_ENOUGH_PROOF",
          reason: local.missing,
          nextStep: question(missing, lang),
        }),
      });
    const { decision, score } = await decide(facts, fits, metrics);
    const { defence, prosecution, reason, nextStep } = await explain(
      facts,
      decision,
      metrics
        ? {
            paybackStatus: metrics.paybackStatus,
            covers: metrics.cashPaise >= costPaise,
            positive: metrics.monthlyProfitPaise > 0,
            cash:
              metrics.cashPaise >= costPaise
                ? "Available cash covers this purchase."
                : "Cash is insufficient.",
            profit:
              metrics.monthlyProfitPaise > 0
                ? "The owner expects extra monthly profit."
                : "No positive extra profit expected.",
          }
        : undefined,
      lang,
    );
    const amount = (costPaise / 100).toLocaleString("en-IN");
    const opening = {
      "en-IN": `Court is in session. Should this purchase of ₹${amount} go ahead? Defence, you may begin.`,
      "hi-IN": `अदालत की कार्यवाही शुरू होती है। क्या ${amount} रुपये की खरीद सही है? बचाव पक्ष अपनी बात रखे।`,
      "te-IN": `విచారణ ప్రారంభమైంది. ${amount} రూపాయల కొనుగోలు సమంజసమేనా? రక్షణ పక్షం వాదన వినిపించండి.`,
    }[lang];
    const result = verdict.parse({ decision, reason, nextStep });
    return await finish(
      {
        kind: "verdict",
        ...result,
        label: local.labels[result.decision],
        ...extra,
        opening,
        defence,
        prosecution,
        score,
        costPaise,
      },
      {
        lines: [
          defence,
          prosecution,
          local.labels[result.decision] + ". " + reason + " " + nextStep,
          opening,
        ],
      },
    );
  } catch (e) {
    if (e instanceof StoreError)
      return error("Case storage unavailable. Retry shortly.", 503);
    if (e instanceof Error && e.name === "TimeoutError")
      return error("Court timed out. Please retry.", 504);
    return error(
      audio
        ? "Could not transcribe. Try again or type."
        : "Could not verify the court response. Retry or use text if speech failed.",
      502,
    );
  } finally {
    if (restore) await restore().catch(() => undefined);
  }
}
