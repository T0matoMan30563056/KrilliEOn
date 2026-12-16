# KrilliEOn — Deep-Sea LAN Party Trivia for Elevorganisasjonen (EO)

**KrilliEOn** combines **Kahoot's** effortless PIN-entry lobby and Host/Player screen split with **Krillion.io's** deep-sea ocean aesthetic, bioluminescent UI, and answer-rarity depth mechanics. Built for **Elevorganisasjonen (EO)** events and school visits in Oslo.

## Features
- **Zero-Install LAN Play:** Run `npm start` on the host laptop. The terminal and Host Lobby display the local Wi-Fi URL and a scannable **QR code** so students can join immediately from their phones.
- **Norwegian (Bokmål) Default + English Toggle:** Instant `NO / EN` switch in the UI, with bilingual support for AI generation and grading.
- **5 Rarity Tiers & Crowd Penalty:**
  - **Plankton** (10 pts / 100m) → **Schooler / Stimfisk** (30 pts / 300m) → **Rare / Sjelden** (60 pts / 600m) → **Deep Cut / Dypdykk** (85 pts / 850m) → **One in a KrilliEOn** (100 pts / 1,000m).
  - **Dynamic Crowd Penalty:** If too many players in the lobby submit the same answer, its rarity tier automatically scales down (`>40%` drops to Plankton with a *"Folkefavoritt! Sjeldenhet nedgradert"* badge).
- **Gemini 3.5 Flash-Lite Integration (`@google/genai`):**
  - **Quiz Builder Auto-Generator:** Generate 18–24 categorized answers across all 5 rarity tiers from a single prompt.
  - **Live Fallback Judge:** Evaluates unexpected answers during a live match if they aren't in the pre-saved bank and caches newly accepted answers for the round.
- **Local JSON Persistence:** Quizzes are saved in `./data/quizzes/*.json`, including the pre-loaded **`eo-oslo-intro.json`** sample quiz.

## Quick Setup

1. **Install dependencies (root + client):**
   ```bash
   npm run install:all
   ```

2. **Build the frontend:**
   ```bash
   npm run build
   ```

3. **Optional — Configure Gemini AI Key:**
   Copy `.env.example` to `.env` and add your free `GEMINI_API_KEY` from Google AI Studio, **or** paste it inside the app via **Host a Game → AI Settings**.
   ```bash
   cp .env.example .env
   ```

4. **Start the LAN Server:**
   ```bash
   npm start
   ```
   Open `http://localhost:3000` on the projector/host laptop, click **Host et spill**, and let students scan the QR code or enter the 6-digit PIN on their phones!

### Development Mode (Hot Reload)
```bash
npm run dev
```
- Backend runs on `http://localhost:3000`
- Vite dev server runs on `http://localhost:5173` (proxying `/api` and `/socket.io` to port `3000`)

### Running Unit Tests
```bash
npm test
```

## Project Structure
- `shared/gameConfig.js` — Centralized rarity tiers, depth scaling, crowd-penalty rules, ocean zones, and avatar palettes.
- `server/index.js` — Express + Socket.io setup, REST API, static hosting, and terminal LAN QR startup.
- `server/roomManager.js` — Room PIN generation, lobby state, player lifecycle, and round timers.
- `server/gradingEngine.js` — Normalization, Levenshtein fuzzy matching, Gemini 3.5 Flash-Lite judge/generator, and crowd-rarity penalty math.
- `server/quizStore.js` — Local JSON quiz & settings persistence (`./data/quizzes/*.json`).
- `client/src/i18n/translations.js` — Centralized Norwegian (`no`) and English (`en`) UI copy.
- `client/src/components/host/*` & `client/src/components/player/*` — Modular host/projector and mobile-first (`100dvh`) player views.
