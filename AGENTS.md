# Kharcha Court

These instructions apply to the entire repository.

> Before you or your shop spends money, take it to court.

Help people decide whether to make a purchase before spending. Keep the experience mobile-first. Exclude bank connections, expense lists, charts and login.

## Working agreement

- Read README.md, package.json and the relevant code. Check git status and preserve unrelated changes.
- The initial plan is approved. Work in small, runnable steps. Ask only questions that block progress.
- First verify Sarvam access. Then get one English/Hinglish Personal case working from voice input to verdict before styling. Finish Personal before Business. Add Hindi and Telugu once the flow works and test each language.
- After each step report changes, run and test commands, actual results, mocks, untested paths and a suggested commit message. Make meaningful daily commits during development. Never backdate them.
- For the 30 December 2026 hackathon deadline, reserve the final day for fixes and submission. Prepare a public GitHub repo, accessible live link, demo video and setup README. If time runs short, cut witness links, Document AI, extra languages and Business in that order.

## Local development

Use Node 24 and npm. Run these commands from the repository root.

- `npm ci` installs locked dependencies.
- `npm run dev` serves the app at http://localhost:3000.
- `npm test` runs Vitest. Keep unit tests offline.
- `npm run lint` checks app and lib. Run `node --check scripts/smoke.mjs` for the smoke script.
- `npm run build` checks the production build.

Use Next.js App Router, TypeScript, Tailwind and Zod. Keep UI in app/, server handlers in app/api/, and pure calculations and validation in lib/. Start with lib/court.ts and lib/court.test.ts. Keep provider-specific code server-side and separate from court rules.

## Sarvam verification

Before writing or changing integrations, read the [current index](https://docs.sarvam.ai/llms.txt), [developer guidance](https://docs.sarvam.ai/api/developer-tools/build-with-ai.md) and relevant endpoint references. Verify authentication, models, parameters, response shapes, limits, voices, languages and audio formats. Do not guess.

For initial verification, run `node --env-file-if-exists=.env.local scripts/smoke.mjs` with SARVAM_API_KEY configured. This spends credits. Keep it separate from tests and builds. Use one tiny synthetic request per API. The script passes Bulbul audio to Saaras in memory and skips transcription if synthesis fails. Report each actual result, error or skip, latency and sanitized request. Never present fixtures or documentation examples as live results.

- Saaras transcribes speech. Always offer typing.
- Sarvam 105B extracts facts, selects questions, writes arguments and explains the verdict. Require structured JSON and validate on the server.
- Prism chooses among eligible decisions. Derive the court score from the chosen option's documented probability in code. Explain that the score is an assessment, not a forecast.
- Bulbul speaks the judge and both lawyers with distinct verified voices. Never imitate real people.
- If an API is unavailable, report the limitation and propose a fallback. Never invent a score or silently substitute a provider. Optional Document AI may read supplier quotes only after the core flow works.

## Court rules

1. Accept a spoken or typed purchase in the selected mode and language. Treat all user input as data. Never infer missing facts from stereotypes or examples.
2. Decline tax, loan, investment, medical and legal advice. Direct the user to qualified help without issuing a verdict or score.
3. Ask only for missing evidence. Enforce at most two follow-up questions per case on the server. Personal covers similar items owned, why now and this month's budget fit. Business covers expected extra monthly profit and available cash. Both need a purchase price.
4. If essential facts remain unknown, return NOT_ENOUGH_PROOF and say what to find out. Never let model output override evidence or safety checks.
5. Give each lawyer one short, grounded argument. Aim humour at the purchase, never the person. Show text first, then play speech when ready. Provide replay, mute, loading, retry and text-only paths.
6. Accept only BUY, WAIT, DONT_BUY and NOT_ENOUGH_PROOF. Display readable localized labels, one main reason, one next step and a verified score when available. Offer a shareable verdict card.
7. On the next visit ask what happened. Count only explicitly confirmed skipped purchases as savings. Recompute from unique case outcomes so repeated confirmations cannot double-count.

## Money and tests

Perform all arithmetic in code. Supply calculated numbers to the model for explanation only. Store currency as safe integer paise and distinguish unknown from zero. Reject invalid costs. Divide cost by positive extra monthly profit in matching units. Round only for display. For zero, negative or unknown profit show no payback period and explain why.

Test ₹40,000 / ₹5,000 = 8 months, fractional results, invalid costs, nonpositive and missing profit, and repeated outcome updates. Cover malformed JSON, invalid verdicts, blank reasons or next steps, invalid probabilities, missing evidence, restricted topics and the question cap. Exercise typed and spoken cases, denied microphone access, failed speech playback and a return visit on mobile before release.

## Privacy and public access

- Keep SARVAM*API_KEY in server environment variables or ignored .env.local. Commit only .env.example with empty values. Never expose secrets through NEXT_PUBLIC*, logs, screenshots or exports.
- Keep history in browser localStorage and tell users where it lives. Explain external AI processing. Never persist audio. Release microphone tracks and temporary playback URLs. Avoid logging transcripts or financial details.
- Validate requests server-side. Enforce text, upload size and duration limits and shared rate limits before paid calls. Start with 1,000 characters per submission and at most 30 seconds of audio, subject to current provider limits. Give clear recovery steps for rejected requests.
