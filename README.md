# Kharcha Court

Before you or your shop spends money, take it to court.

## Personal courtroom

Set SARVAM_API_KEY in an ignored .env.local file or the server environment before running the app. Live submissions and playback spend Sarvam credits. Keep the key off the client. Type in English or Hinglish, or record on localhost or HTTPS. Review the transcript, including the price in rupees, before submitting. The current UI requests English responses. The API also supports Hindi and Telugu.

Try “I need shoes for ₹8000. I have no shoes. I start work tomorrow. They fit this month's budget comfortably.” Omit details to exercise up to two follow-up rounds. Playback is opt-in.

## Frontend integration

Send POST requests to /api/court. All responses are JSON.

- Submit application/json with `{"action":"submit","text":"Shoes for ₹8000"}`. Limit each answer to 1,000 characters. For a follow-up include the latest returned `id`. Each successful answer consumes that ID.
- A question returns `kind: "question"`, id, question and round. Restricted requests return `kind: "declined"` and message.
- A verdict returns `kind: "verdict"`, decision, reason and nextStep. BUY, WAIT and DONT_BUY also include id, defence, prosecution, costPaise and score (chosen Prism probability rounded to a percentage). NOT_ENOUGH_PROOF has no score.
- For playback send `{"action":"speak","id":"<verdict id>","index":0}`. Indices 0–2 select defence, prosecution and judge. The audio field contains base64 WAV.
- For transcription send application/octet-stream with mono 16 kHz signed 16-bit little-endian PCM, up to 960,000 bytes (30 seconds). See app/record.ts. The text field contains the editable transcript.
- Display error on non-2xx responses. Retry provider failures, start over for expired IDs and wait a minute on 429.

## State and privacy

The default local server shares 30 requests per minute across all actions in one process. Cases expire after 15 minutes. For multiple instances set server-only UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN on all instances pointing to one dedicated Upstash Redis database. Set COURT_REQUIRE_SHARED=1 to fail closed if missing (automatic on Vercel). The store receives temporary text turns or playback lines and an anonymous quota counter. It needs EVAL, INCR, EXPIRE, SET, GET and GETDEL. Check retention and provider logging before public access. Audio stays transient. A crashed worker can lose a claimed turn. Start a new case if it expires.

## Personal outcomes for the UI

Call `recordOutcome({id, costPaise, status:"undecided"})` from lib/outcomes.ts once for a new scored Personal verdict. Use the final verdict id, never a follow-up id. On return, find undecided cases in `readOutcomes()` and ask what happened. Call recordOutcome with the same id and cost and status "skipped", "bought" or "undecided" after an explicit answer. It returns rows and savingsPaise. Use `savingsPaise(rows)` to recompute. Call only in browser events or effects. Tell users the records live in this browser's localStorage. Catch storage errors and show that saving failed. No transcript, account or audio is needed.

## Local checks

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000.
Run `npm test`, `npm run lint` and `npm run build` to verify the project.
Unit tests use fixtures and make no network requests.

## Optional live checks

Set SARVAM_API_KEY in the server environment or an ignored .env.local file.
Never use a NEXT_PUBLIC_ prefix. Run `node --env-file-if-exists=.env --env-file-if-exists=.env.local scripts/smoke.mjs` once.
This can consume API credits. Bulbul generates a synthetic shoes case and Saaras transcribes that audio in memory.
If synthesis fails the transcription check is skipped. The other checks request structured item extraction and an evidence assessment.
Inspect the output for accuracy. Live access depends on your account.

[Speech recognition](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe.md) ·
[Speech synthesis](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md) ·
[Chat](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) ·
[Decisions](https://docs.sarvam.ai/api-reference/decisions/systemone.md)

## Business API

Pass `"mode":"business"` on the first submit. Follow-ups inherit mode and reject switches. Use separate clauses for each figure, e.g. “Freezer ₹40000. Extra monthly profit ₹5000. Available cash ₹50000.” Use digits and distinguish extra net profit from revenue. The response adds mode, cashPaise, monthlyProfitPaise, paybackMonths, paybackStatus and paybackNote to Business verdicts. Divide paise by 100 for rupee display only. Round months only for display. Show paybackNote when months is null. No BUY if cash is insufficient or extra profit is nonpositive. Missing evidence after two rounds yields NOT_ENOUGH_PROOF without a score.

## Language handoff

On the first submit, optionally include `"language":"hi-IN"` or `"language":"te-IN"` alongside mode. Default is en-IN for English and Hinglish. Questions, declines, explanations, payback notes and the three playback roles inherit that setting. Use the verdict's label for display and decision for logic. A changed language or mode requires a new case. API errors are in English. Audio transcription still uses Saaras automatic detection. Show the editable transcript before submitting with the selected language. Use digits for amounts.

Example first request for the frontend team

```json
{"action":"submit","language":"te-IN","mode":"personal","text":"నాకు ₹3000 బూట్లు కావాలి. నా దగ్గర రెండు జతలు ఉన్నాయి. ఇప్పుడు సేల్ ఉంది. ఈ నెల బడ్జెట్ సరిపోదు."}
```

A 502 means a provider failed or returned output that could not be verified. A 503 indicates a storage problem and 504 indicates a timeout. Keep the draft and allow manual retry. A retry can consume additional credits. Model classification and explanation checks are conservative and may still misinterpret ambiguous input.

## Vercel rollout

1. Use Node 24, the Next.js preset, repository root and npm lockfile. Connect the shared GitHub repository with main as production. Wait for the deployment branch to merge before promoting. Keep previews protected and restrict secrets to trusted code.
2. Connect a dedicated Upstash Redis database. Vercel Marketplace supplies KV_REST_API_URL and KV_REST_API_TOKEN with the default KV prefix. Alternatively use the direct pair in .env.example. Use a writable REST token, never a browser variable or a read-only token. A partially configured direct pair blocks fallback. Prefer separate databases for preview and production. Key prefixes isolate environments but credentials still grant database access. Enable Vercel system environment variables.
3. Set SARVAM_API_KEY as a server secret for the target environment. Redeploy after environment changes. The Vercel configuration requires shared storage and allows 120 seconds for the sequential provider calls. Missing storage returns 503.
4. To verify the database locally, use ignored .env.local for Redis and run the following from the repository root. This consumes a few Redis operations on unique keys that expire within a minute. It never calls Sarvam.

```sh
node --env-file-if-exists=.env.local --env-file-if-exists=.env scripts/redis-smoke.mjs
```

5. Before promoting, submit a synthetic case on the preview, answer the next question and replay a verdict. These consume Sarvam credits. Verify an old turn returns 409. Check the mobile microphone over HTTPS. Ensure receipts, transcripts and keys stay out of logs. If a release fails, restore the previous working deployment and check its environment settings.
