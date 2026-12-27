// A successful submit rotates a single-use turn. Claim before any model calls.
const memory = new Map<string, { value: string; expires: number }>();
let remaining = 0,
  reset = 0;
export class StoreError extends Error {}

async function command(...args: (string | number)[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (
    !url &&
    !token &&
    !process.env.VERCEL &&
    process.env.COURT_REQUIRE_SHARED !== "1"
  )
    return undefined;
  if (!url?.startsWith("https://") || !token) throw new StoreError();
  try {
    const response = await fetch(url, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new StoreError();
    const data = await response.json();
    if (data.error || data.result === undefined) throw new StoreError();
    return data.result as unknown;
  } catch {
    throw new StoreError();
  }
}

export async function admit() {
  const count = await command(
    "EVAL",
    "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",
    1,
    "court:v2:requests",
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
  const value = await command(consume ? "GETDEL" : "GET", "court:v2:" + id);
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
  const result = await command("SET", "court:v2:" + id, value, "PX", ttl, "NX");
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
