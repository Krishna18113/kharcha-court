import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { POST } from "./route";

function send(body: string | Uint8Array<ArrayBuffer>) {
  return POST(
    new Request("http://localhost/api/court", {
      method: "POST",
      body,
      headers: {
        "Content-Type":
          typeof body === "string"
            ? "application/json"
            : "application/octet-stream",
      },
    }),
  );
}
const submit = (text: string, id?: string) =>
  send(JSON.stringify({ action: "submit", text, id }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
const incomplete = {
  restricted: false,
  item: "shoes",
  price: "",
  owned: "",
  why: "",
  budget: "",
  fits: "unknown",
  first: "price",
};
function mockChat(data: object) {
  vi.stubEnv("SARVAM_API_KEY", "offline");
  const mock = vi.fn(async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(data) } }],
    }),
  );
  vi.stubGlobal("fetch", mock);
  return mock;
}

test("invalid requests and restricted advice never call paid services", async () => {
  const mock = mockChat({});
  for (const response of [
    await send("{"),
    await submit("x".repeat(1001)),
    await send(new Uint8Array(960002)),
    await send(new Uint8Array(3)),
  ])
    expect(response.status).toBe(400);
  expect(await (await submit("What loan should I get?")).json()).toEqual({
    kind: "declined",
    message: expect.any(String),
  });
  expect(mock).not.toHaveBeenCalled();
});
test("two rounds, no reuse, no score when evidence remains missing", async () => {
  const mock = mockChat(incomplete);
  const a = await (await submit("shoes")).json();
  expect(a.round).toBe(1);
  const b = await (await submit("unknown", a.id)).json();
  expect(b.round).toBe(2);
  expect((await submit("again", a.id)).status).toBe(409);
  const result = await (await submit("still unknown", b.id)).json();
  expect(result.decision).toBe("NOT_ENOUGH_PROOF");
  expect(result.score).toBeUndefined();
  expect(mock).toHaveBeenCalledTimes(3);
});
test("expire old cases", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  mockChat(incomplete);
  const a = await (await submit("shoes")).json();
  vi.setSystemTime(Date.now() + 901000);
  expect((await submit("500", a.id)).status).toBe(409);
});
test("tight budget excludes BUY and speech failure preserves text", async () => {
  const mock = mockChat({
    ...incomplete,
    price: "500",
    owned: "none",
    why: "work",
    budget: "tight",
    fits: "yes",
  });
  const extract = mock.getMockImplementation()!;
  mock
    .mockImplementationOnce(extract)
    .mockImplementationOnce(async () =>
      Response.json({
        answers: {
          decision: {
            type: "choice",
            choice: "WAIT",
            probabilities: { WAIT: 0.8, DONT_BUY: 0.2 },
          },
        },
      }),
    )
    .mockImplementationOnce(async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                reason: "Budget tight.",
                nextStep: "Wait.",
                defence: "Needed for work.",
                prosecution: "Little room.",
              }),
            },
          },
        ],
      }),
    )
    .mockImplementationOnce(async () => new Response(null, { status: 503 }));
  const result = await (await submit("shoes 500 none work tight")).json();
  expect(result).toMatchObject({
    decision: "WAIT",
    score: 80,
    costPaise: 50000,
  });
  expect(
    (await send(JSON.stringify({ action: "speak", id: result.id, index: 0 })))
      .status,
  ).toBe(502);
  expect(result.opening).toContain("₹500");
  const wav = Buffer.alloc(46);
  wav.write("RIFF");
  wav.write("WAVE", 8);
  const speech = vi.fn(async (_url: string, init: RequestInit) => {
    const { text, speaker } = JSON.parse(String(init.body));
    expect(text && speaker).toBeTruthy();
    return Response.json({ audios: [wav.toString("base64")] });
  });
  vi.stubGlobal("fetch", speech);
  for (const index of [3, 0, 1, 2]) {
    expect(
      (await send(JSON.stringify({ action: "speak", id: result.id, index })))
        .status,
    ).toBe(200);
  }
  const turns = speech.mock.calls.map(([, init]) =>
    JSON.parse(String(init.body)),
  );
  expect(turns.map((t) => t.text)).toEqual([
    result.opening,
    "Needed for work.",
    "Little room.",
    result.label + ". Budget tight. Wait.",
  ]);
  expect(turns[0].speaker).toBe(turns[3].speaker);
  expect(new Set(turns.map((t) => t.speaker)).size).toBe(3);
  expect((await submit("again", result.id)).status).toBe(409);
});

test("price never becomes a budget or a balance in the explanation", async () => {
  const { explain } = await import("./sarvam");
  const mock = mockChat({
    defence: "You need shoes.",
    prosecution: "Your budget is exactly 8000.",
    reason: "Work starts tomorrow.",
    nextStep: "Buy shoes.",
  });
  await expect(
    explain(
      {
        item: "shoes",
        price: "8000",
        budget: "I can comfortably afford them",
        owned: "none",
        why: "work tomorrow",
      },
      "BUY",
    ),
  ).rejects.toThrow("Invalid explanation");
  expect(JSON.stringify(mock.mock.calls)).not.toContain("8000");
});

test("concurrent answers cannot both advance, and timeout permits retry", async () => {
  const mock = mockChat(incomplete);
  const { id } = await (await submit("shoes")).json();
  mock.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
  expect((await submit("500", id)).status).toBe(504);
  const attempts = await Promise.all([submit("500", id), submit("500", id)]);
  expect(attempts.map((a) => a.status).sort()).toEqual([200, 409]);
});
test("shared quota blocks paid calls and fails closed when unavailable", async () => {
  const mock = mockChat(incomplete);
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://store.invalid");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "offline");
  mock
    .mockResolvedValueOnce(Response.json({ result: 31 }))
    .mockRejectedValueOnce(new Error("unavailable"));
  expect((await submit("shoes")).status).toBe(429);
  expect((await submit("shoes")).status).toBe(503);
  expect(mock).toHaveBeenCalledTimes(2);
});
test("malformed provider content does not leak to the client", async () => {
  const mock = mockChat(incomplete);
  mock.mockResolvedValueOnce(
    Response.json({ choices: [{ message: { content: "private" } }] }),
  );
  const response = await submit("shoes");
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("private");
});

test("Business verdict includes computed payback without Personal fields", async () => {
  const mock = mockChat({
    item: "freezer",
    price: "40000",
    profit: "5000",
    cash: "50000",
    first: "item",
    restricted: false,
  });
  mock
    .mockImplementationOnce(mock.getMockImplementation()!)
    .mockResolvedValueOnce(
      Response.json({
        answers: {
          decision: {
            type: "choice",
            choice: "BUY",
            probabilities: { BUY: 0.8, WAIT: 0.1, DONT_BUY: 0.1 },
          },
        },
      }),
    )
    .mockResolvedValueOnce(
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                defence: "Cash covers it.",
                prosecution: "Is profit realistic?",
                reason: "Expected profit is positive.",
                nextStep: "Verify the estimate.",
              }),
            },
          },
        ],
      }),
    );
  const response = await send(
    JSON.stringify({
      action: "submit",
      mode: "business",
      text: "freezer 40000. extra monthly profit 5000. cash 50000.",
    }),
  );
  expect(await response.json()).toMatchObject({
    decision: "BUY",
    paybackMonths: 8,
    score: 80,
  });
});

test.each([
  ["hi-IN", "कीमत", "नहीं"],
  ["te-IN", "ధర", "లేదు"],
])(
  "preserve %s through questions and no-proof verdict",
  async (language, price, label) => {
    mockChat(incomplete);
    const a = await (
      await send(JSON.stringify({ action: "submit", text: "shoes", language }))
    ).json();
    expect(a.question).toContain(price);
    const changed = await send(
      JSON.stringify({
        action: "submit",
        text: "unknown",
        language: "en-IN",
        id: a.id,
      }),
    );
    expect(changed.status).toBe(400);
    const b = await (await submit("unknown", a.id)).json();
    const result = await (await submit("unknown", b.id)).json();
    expect(result.label).toContain(label);
    expect(result.score).toBeUndefined();
  },
);
test("invented feature instead of supplied sale is rejected", async () => {
  const { explain } = await import("./sarvam");
  mockChat({
    defence: "The shoes give you support.",
    prosecution: "You own two pairs.",
    reason: "Budget is tight.",
    nextStep: "Use what you own.",
  });
  await expect(explain({ item: "shoes", why: "sale" }, "WAIT")).rejects.toThrow(
    "Missing sale evidence",
  );
});

// Never use real storage or provider credentials in offline tests.
beforeEach(() => {
  for (const key of [
    "VERCEL",
    "VERCEL_ENV",
    "COURT_REQUIRE_SHARED",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
    "SARVAM_API_KEY",
  ])
    vi.stubEnv(key, undefined);
});

test("Vercel requires a complete pair before a paid request", async () => {
  const mock = mockChat(incomplete);
  vi.stubEnv("VERCEL", "1");
  expect((await submit("shoes")).status).toBe(503);
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://direct.invalid");
  vi.stubEnv("KV_REST_API_TOKEN", "offline");
  expect((await submit("shoes")).status).toBe(503);
  expect(mock).not.toHaveBeenCalled();
});
test("Marketplace uses writable credentials and separates deployment keys", async () => {
  const { claim } = await import("./store");
  vi.stubEnv("KV_REST_API_URL", "https://marketplace.invalid");
  vi.stubEnv("KV_REST_API_TOKEN", "offline");
  const mock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ result: null }),
  );
  vi.stubGlobal("fetch", mock);
  for (const env of ["production", "preview"]) {
    vi.stubEnv("VERCEL_ENV", env);
    expect(await claim("synthetic")).toBeNull();
    expect(mock).toHaveBeenLastCalledWith(
      "https://marketplace.invalid",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer offline" }),
        body: JSON.stringify(["GETDEL", "court:v2:" + env + ":synthetic"]),
      }),
    );
  }
});

test("Redis recovers from a connect failure and a transient playback outage", async () => {
  const { admit, claim } = await import("./store");
  vi.stubEnv("KV_REST_API_URL", "https://store.invalid");
  vi.stubEnv("KV_REST_API_TOKEN", "offline");
  const mock = vi
    .fn()
    .mockRejectedValueOnce(
      new TypeError("fetch failed", { cause: { code: "EAI_AGAIN" } }),
    )
    .mockResolvedValueOnce(Response.json({ result: 1 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ result: "line" }));
  vi.stubGlobal("fetch", mock);
  expect(await admit()).toBe(true);
  expect(await claim("case", false)).toBe("line");
  expect(mock).toHaveBeenCalledTimes(4);
});

test("Redis never repeats a possibly consumed turn and reuses its quota receipt", async () => {
  const { admit, claim, StoreError } = await import("./store");
  vi.stubEnv("KV_REST_API_URL", "https://store.invalid");
  vi.stubEnv("KV_REST_API_TOKEN", "offline");
  const mock = vi
    .fn()
    .mockRejectedValue(new DOMException("timeout", "TimeoutError"));
  vi.stubGlobal("fetch", mock);
  await expect(claim("case")).rejects.toBeInstanceOf(StoreError);
  await expect(admit()).rejects.toBeInstanceOf(StoreError);
  expect(mock).toHaveBeenCalledTimes(3);
  expect(mock.mock.calls[1][1].body).toEqual(mock.mock.calls[2][1].body);
  expect(JSON.parse(mock.mock.calls[1][1].body)[0]).toBe("EVAL");
});
