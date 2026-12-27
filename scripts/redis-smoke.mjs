// Manual only. Use the same server adapter as the court, with unique expiring keys.
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { admit, claim, save } from "../app/api/court/store.ts";

process.env.COURT_REQUIRE_SHARED = "1";
const id = "smoke:" + randomUUID();
const start = Date.now();
let stage = "configuration";
try {
  if (!process.env.SARVAM_API_KEY)
    console.warn("Sarvam key missing. Court submissions will fail.");
  stage = "rate counter";
  if (!(await admit(id + ":quota"))) throw Error();
  stage = "temporary case";
  await save(id, "probe", Date.now() + 10000);
  if ((await claim(id, false)) !== "probe") throw Error();
  stage = "atomic turn claim";
  const results = await Promise.all([claim(id), claim(id)]);
  if (!results.includes("probe") || !results.includes(null)) throw Error();
  stage = "expiry";
  await save(id + ":ttl", "probe", Date.now() + 1000);
  await delay(1200);
  if ((await claim(id + ":ttl", false)) !== null) throw Error();
  console.log(
    "Redis quota, read, atomic claim and expiry passed in",
    Date.now() - start,
    "ms",
  );
} catch {
  console.error(
    "Redis check failed at",
    stage,
    "— verify the REST URL and writable token, network and database permissions.",
  );
  process.exitCode = 1;
}
