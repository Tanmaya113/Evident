# Changelog

## 2.0.0

### Honest results

- Demo mode only gives a verdict to its exact example sentences, and shared reports say that they are demo reports.
- The overall verdict and the counts leave out claims without enough evidence. A failed check no longer counts as a verdict.
- Starting two checks at once no longer duplicates claims.
- Results are marked as outdated when the text was edited after the check.
- Long texts are read in parts instead of failing, with at most 50 claims per text.
- Text inside a transcript can no longer give instructions to the AI as easily: it is passed as marked data.

### Privacy

- Deleting a session removes its text, files and results for good. Before, it was only hidden.
- New: download your data, change your password, and delete your account.
- `GET /auth/me` no longer returns the password hash.
- Turning off "Keep recordings" or "Keep the full text" now also covers failed files and normal checks.
- Shared reports ask search engines not to list them.

### Interface

- New look, built around marking up a transcript: claims are highlighted in the text in the colour of their verdict, and picking one shows its verdict and sources.
- New landing page with an example to try, icons instead of emoji, and a new typeface.
- Paste a text on the home page and check it in one step.
- Each session type shows what it needs first, with results at the top and each claim listed once.
- One status per session instead of two.
- Light theme, readable contrast, keyboard access and a layout that fits phones.
- Settings that did nothing were removed.
- Error messages say what went wrong and offer to try again.

### For administrators

- New: Groq as a free AI provider for claims and recordings (`GROQ_API_KEY`). It is used before Gemini and OpenAI, and requests are paced to stay under its limit of 10 a minute.
- Behind a proxy, set `TRUST_PROXY` (see `.env.prod.example`), or all visitors share one rate limit.
- The database schema did not change.
