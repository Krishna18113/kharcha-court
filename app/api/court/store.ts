// A successful submit rotates a single-use turn. Claim before any model calls.
const memory = new Map<string, { value: string; expires: number }>();
let remaining = 0,
  reset = 0;
export class StoreError extends Error {}

function prefix() {
  const environment = process.env.VERCEL_ENV;
  if (environment === "production") return "court:v2:production:";
  if (environment === "preview") return "court:v2:preview:";
  return "court:v2:development:";
}

async function command(...args: (string | number)[]) {
  // Never pair a URL from one integration with the other integration's token.
  const direct =
    process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN;
  const url = direct
    ? process.env.UPSTASH_REDIS_REST_URL
    : process.env.KV_REST_API_URL;
  const token = direct
    ? process.env.UPSTASH_REDIS_REST_TOKEN
    : process.env.KV_REST_API_TOKEN;
  if (
    !url &&
    !token &&
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV &&
    process.env.COURT_REQUIRE_SHARED !== "1"
  )
    return undefined;
  if (!url?.startsWith("https://") || !token) throw new StoreError();
  // Quota checks carry a unique receipt. Never repeat GETDEL or SET after
  // an ambiguous timeout, since a turn may already have changed hands.
  const replayable = args[0] === "GET" || args[0] === "EVAL";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(replayable && !attempt ? 4000 : 10000),
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(args),
      });
      if (!response.ok) {
        if (
          attempt === 0 &&
          replayable &&
          [502, 503, 504].includes(response.status)
        )
          continue;
        throw new StoreError();
      }
      const data = await response.json();
      if (data.error || data.result === undefined) throw new StoreError();
      return data.result as unknown;
    } catch (error) {
      const cause = error instanceof Error ? error.cause : undefined;
      const code =
        cause && typeof cause === "object" && "code" in cause
          ? cause.code
          : undefined;
      const beforeSend =
        code === "EAI_AGAIN" ||
        code === "UND_ERR_CONNECT_TIMEOUT" ||
        code === "ECONNREFUSED";
      const retryableFailure =
        replayable &&
        (error instanceof TypeError ||
          (error instanceof Error && error.name === "TimeoutError"));
      if (attempt || !(beforeSend || retryableFailure)) throw new StoreError();
    }
  }
  throw new StoreError();
}

export async function admit(bucket = "requests") {
  const count = await command(
    "EVAL",
    `local prior = redis.call('GET',KEYS[2])
     if prior then return tonumber(prior) end
     local n = redis.call('INCR',KEYS[1])
     if n == 1 then redis.call('EXPIRE',KEYS[1],60) end
     if n <= 30 then redis.call('SET',KEYS[2],n,'EX',30) end
     return n`,
    2,
    prefix() + bucket,
    prefix() + "receipt:" + crypto.randomUUID(),
  );
  if (count !== undefined) {
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1)
      throw new StoreError();
    return count <= 30;
  }
  if (Date.now() >= reset) {
    reset = Date.now() + 60000;
    remaining = 30;
  }
  return remaining-- > 0;
}
export async function claim(id: string, consume = true) {
  const value = await command(consume ? "GETDEL" : "GET", prefix() + id);
  if (value !== undefined) {
    if (value !== null && typeof value !== "string") throw new StoreError();
    return value as string | null;
  }
  const h = memory.get(id);
  if (consume) memory.delete(id);
  return h && h.expires > Date.now() ? h.value : null;
}

export async function save(id: string, value: string, expires: number) {
  const ttl = expires - Date.now();
  if (ttl <= 0) return;
  const result = await command("SET", prefix() + id, value, "PX", ttl, "NX");
  if (result !== undefined) {
    if (result !== "OK") throw new StoreError();
    return;
  }
  const entry = { value, expires };
  memory.set(id, entry);
  setTimeout(() => {
    if (memory.get(id) === entry) memory.delete(id);
  }, ttl).unref();
}
