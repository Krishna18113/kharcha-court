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
import { extract, decide, explain, speak, transcribe } from "./sarvam";

import { admit, claim, save, StoreError } from "./store";
const hearing = z.strictObject({
  turns: z
    .array(
      z.strictObject({ question: z.string(), answer: z.string().max(1000) }),
    )
    .max(2),
  asked: z.array(z.array(z.enum(fields))).max(2),
  lines: z.array(z.string().max(500)).length(3).optional(),
  expires: z.int(),
});
type Hearing = z.infer<typeof hearing>;
const input = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("submit"),
    id: z.uuid().optional(),
    text: z.string().max(1000).trim().min(1),
  }),
  z.strictObject({
    action: z.literal("speak"),
    id: z.uuid(),
    index: z.int().min(0).max(2),
  }),
]);
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const error = (message: string, status: number) =>
  reply({ error: message }, status);
const decline = {
  kind: "declined",
  message:
    "This court cannot advise on tax, loans, investments, medical or legal matters. Please consult a qualified professional.",
};
const question = (keys: Field[]) => {
  if (keys.length === 0) return "";
  if (keys.length === 1) return prompts[keys[0]];
  const details = {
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
      return reply({ audio: await speak(line, body.index) });
    }
    if (h.lines || h.turns.length >= 3) return error("Start a new case.", 409);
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
      { question: question(h.asked.at(-1) ?? []), answer: body.text },
    ];
    const data = await extract(turns);
    if (data.restricted) return await finish(decline);
    const { facts, missing, costPaise, fits } = evidence(
      data,
      turns.map((t) => t.answer),
      h.asked,
    );
    const keys = followUp(missing, data.first, h.asked);
    if (keys.length)
      return await finish(
        { kind: "question", question: question(keys), round: turns.length },
        { turns, asked: [...h.asked, keys] },
      );
    if (missing.length)
      return await finish({
        kind: "verdict",
        ...verdict.parse({
          decision: "NOT_ENOUGH_PROOF",
          reason: "Some purchase details are still unclear.",
          nextStep:
            "Before opening another case, check these details. " +
            missing.map((k) => prompts[k]).join(" "),
        }),
      });
    const { decision, score } = await decide(facts, fits);
    const { defence, prosecution, reason, nextStep } = await explain(
      facts,
      decision,
    );
    const result = verdict.parse({ decision, reason, nextStep });
    return await finish(
      { kind: "verdict", ...result, defence, prosecution, score, costPaise },
      {
        lines: [
          defence,
          prosecution,
          decision === "DONT_BUY"
            ? "Don't buy. " + reason + " " + nextStep
            : decision + ". " + reason + " " + nextStep,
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
