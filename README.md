# Kharcha Court

Before you or your shop spends money, take it to court.

## Step 1

The Personal draft page runs locally. Type a purchase, check the character count and clear the draft. Reloading discards the text. The UI has no AI connection yet.

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000.
Run `npm test`, `npm run lint` and `npm run build` to verify the project.
Unit tests use fixtures and make no network requests.

## Optional live checks

Set SARVAM_API_KEY in the server environment or an ignored .env.local file.
Never use a NEXT_PUBLIC_ prefix. Run `node --env-file-if-exists=.env.local scripts/smoke.mjs` once.
This can consume API credits. Bulbul generates a synthetic shoes case and Saaras transcribes that audio in memory.
If synthesis fails the transcription check is skipped. The other checks request structured item extraction and an evidence assessment.
Inspect the output for accuracy. Live access and model behavior are unverified.

[Speech recognition](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe.md) ·
[Speech synthesis](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md) ·
[Chat](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) ·
[Decisions](https://docs.sarvam.ai/api-reference/decisions/systemone.md)
