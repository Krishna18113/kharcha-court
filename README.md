# Kharcha Court

Before you or your shop spends money, take it to court.

## Personal courtroom

Set SARVAM_API_KEY in an ignored .env.local file or the server environment before running the app. Live submissions and playback spend Sarvam credits. Keep the key off the client. Type in English or Hinglish, or record on localhost or HTTPS. Review the transcript, including the price in rupees, before submitting. Responses are in English.

Try “I need shoes for ₹8000. I have no shoes. I start work tomorrow. They fit this month's budget comfortably.” Omit details to exercise up to two follow-up rounds. Playback is opt-in.

## Frontend integration

Send POST requests to /api/court. All responses are JSON.

- Submit application/json with `{"action":"submit","text":"Shoes for ₹8000"}`. Limit each answer to 1,000 characters. For a follow-up include the latest returned `id`. Each successful answer consumes that ID.
- A question returns `kind: "question"`, id, question and round. Restricted requests return `kind: "declined"` and message.
- A verdict returns `kind: "verdict"`, decision, reason and nextStep. BUY, WAIT and DONT_BUY also include id, defence, prosecution, costPaise and score (chosen Prism probability rounded to a percentage). NOT_ENOUGH_PROOF has no score.
- For playback send `{"action":"speak","id":"<verdict id>","index":0}`. Indices 0–2 select defence, prosecution and judge. The audio field contains base64 WAV.
- For transcription send application/octet-stream with mono 16 kHz signed 16-bit little-endian PCM, up to 960,000 bytes (30 seconds). See app/record.ts. The text field contains the editable transcript.
- Display error on non-2xx responses. Retry provider failures, start over for expired IDs and wait a minute on 429.

The server holds active turns or playback lines for 15 minutes in memory. Browser audio is transient. No saved history yet. A single process shares a 30-request/minute cap across actions and users. Before scaling, move the limiter and expiring case state to a shared store with atomic updates. A restart loses open cases. Model extraction and explanations can make mistakes.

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
