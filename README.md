# Aura — holographic AI assistant

A full-stack AI assistant: real conversations, browser voice, camera vision and a
study mode inside one futuristic interface.

- **Frontend** React 18 + Vite (single page, no framework beyond React)
- **Backend** Node.js + Express; the OpenAI key never leaves the server
- **AI** Google Gemini by default, through its OpenAI-compatible endpoint
  (`https://generativelanguage.googleapis.com/v1beta/openai`), so text **and**
  images work with the same code path. OpenAI is one env var away.

## Run locally

```bash
npm install
cp .env.example .env      # then add your key
npm run dev               # Vite on :5173, API on :3000
# or, production-style:
npm run build && npm start   # http://localhost:3000
```

## Configuration

Everything is an environment variable; nothing is read by the browser.

| Variable | Default | Meaning |
| --- | --- | --- |
| `AI_PROVIDER` | `gemini` | `gemini` or `openai` |
| `GEMINI_API_KEY` | – | key from https://aistudio.google.com/apikey (free, no card) |
| `OPENAI_API_KEY` | – | only when `AI_PROVIDER=openai` |
| `AI_MODEL` | auto | pins one model; leave empty to let the server pick |
| `AI_VISION_MODEL` | = `AI_MODEL` | model used for camera frames |
| `AI_BASE_URL` | provider default | any OpenAI-compatible endpoint |
| `PORT` | `3000` | HTTP port |
| `MAX_MESSAGE_CHARS` | `4000` | per-message limit |
| `MAX_HISTORY_MESSAGES` | `24` | turns sent per request |
| `MAX_IMAGE_BYTES` | `6000000` | camera/upload limit |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `20` / `60000` | per-IP request budget |

### Model selection

If `AI_MODEL` is unset the server asks the provider for its model list, filters
out models that cannot answer a chat completion (audio, image, embedding), and
walks a preference list. Free tiers answer `503` for busy models, so a request
tries up to three models before failing, and a watchdog abandons a model that
never starts streaming. This is why a deprecated model name never breaks the app.

## Free tier limits (Gemini)

- Rate limited per minute and per day. Busy models return `503`; Aura retries the
  next model automatically.
- **The free tier may use your prompts and images to improve Google's products.**
  Do not send private material you would not share. Move to a paid key (change
  `AI_PROVIDER` and add the key) when that matters.
- Vision answers are slower than text on the free tier.

## Deploy on Render (free)

`render.yaml` is a blueprint: **New + → Blueprint → this repo**, then set
`GEMINI_API_KEY` in the dashboard. Build `npm ci && npm run build`, start
`npm start`, health check `/api/health`. The free instance sleeps after 15
minutes idle; the first request afterwards takes ~50 s.

## Security notes

- No credential is ever sent to the browser; the frontend only asks `/api/health`
  whether the server is configured.
- Requests are validated (roles, lengths, history size) and rate limited per IP.
- Camera frames are posted once, kept in tab memory only, and are never written
  to storage; the camera stops the moment a frame is captured.
- Chat history and the scratchpad live in the visitor's own `localStorage`.

## Layout

```
server/            Express API
  config.js        provider catalogue + env parsing
  services/ai.js   provider adapters (responses | chat), model fallback, streaming
  routes/chat.js   /api/chat, /api/vision (SSE)
  routes/health.js /api/health
  lib/             validation, rate limit, prompts, errors
src/               React app
  components/      AICore, ChatPanel, VoicePanel, VisionPanel, StudyPanel, Dashboard…
  hooks/           useAura (state/streaming), useVoice, useCamera
```
