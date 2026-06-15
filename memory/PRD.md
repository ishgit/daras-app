# DARAS — Product Requirements

## Vision
DARAS (दरस) is a Hindi-first financial-literacy mobile app for underprivileged
Indians — daily-wage workers, farmers, rickshaw drivers, house-maids and small
shopkeepers. It explains loans, EMIs, government schemes and money rights in
the user's own language and refuses to invent answers.

## v1 Scope (this build)
- **7 sections**: Home, Learn, Government Schemes, Calculator, AI Chatbot, About, Privacy.
- **3 languages**: English, Hindi, Bengali — switchable globally from the top-right pill.
- **Offline reading** of Learn + Schemes content (per-language cache in AsyncStorage).
- **Tap-to-listen TTS** via `expo-speech` (native, free) on every content/answer.
- **JWT auth + Guest mode** — every section works without an account; login is optional.
- **AI Chatbot**: Google Gemini 2.5 Flash via Emergent Universal Key (or operator
  Gemini key), grounded by RAG over the 81-file knowledge base using multilingual
  sentence-transformers (`paraphrase-multilingual-MiniLM-L12-v2`). Refuses to answer
  when the KB doesn't cover it. Renders `[[OPTIONS: a | b | c]]` as tappable chips.
- **Calculator**: exact formulas preserved from source `calculator.py` — verified
  bit-identical (EMI, FOIR, DSCR, max safe loan, kul-jama, cross-check).
- **Admin panel** (in-app at `/admin`): stats, chats per day, KB stats, recent
  chat logs, re-index button.

## Stack
- **Frontend**: Expo Router + React Native (low-end Android target).
- **Backend**: FastAPI + Motor (MongoDB), sentence-transformers for embeddings,
  emergentintegrations.LlmChat for Gemini.
- **DB**: MongoDB (users, chat_logs, calc_runs).
- **Auth**: JWT (HS256), bcrypt-hashed passwords.

## Future
- Voice input (STT) — needs a dev build, not Expo Go; opt-in upgrade.
- Push notifications for scheme deadlines (only on explicit request).
- Admin user-list + chat moderation actions.
