# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)

## Artifacts

### DealWhisperer Lite (`artifacts/deal-whisperer`)
Voice-enabled AI buying assistant that works for ANY product category.
- React + Vite frontend with advanced dark glassmorphism design
- **Landing page**: animated gradient orbs, trust badge grid, 8 product category cards, how-it-works steps, social proof
- **Chat interface**: selective numbered choice buttons (AI provides 3-5 options per question), typing indicator, progress stepper
- **Deal card**: score meter with conic gradient, animated score bar, red flag cards, negotiation script with copy button, expandable alternatives
- Voice input via Web Speech API, voice output via ElevenLabs
- Follow-up action chips after deal results (compare, refurbished, EMI, wait, warranty, alternatives)

### API Server (`artifacts/api-server`)
Express 5 backend with 4 API routes:
- `GET /api/healthz` — health check
- `POST /api/chat` — Gemini AI conversation (returns message + numbered choices array + sessionData)
- `POST /api/search` — 4 parallel Firecrawl searches + Gemini deal analysis (best deal, alternatives, score, red flags, negotiation line)
- `POST /api/voice` — ElevenLabs text-to-speech synthesis

## External APIs / Integrations

- **AI_INTEGRATIONS_GEMINI_BASE_URL / API_KEY** — Replit-managed Gemini 2.5 Flash (no personal API key needed)
- **FIRECRAWL_API_KEY** — Real-time web search for prices and deals (4 parallel searches per request)
- **ELEVENLABS_API_KEY** — Voice output synthesis (Rachel voice)
- **GOOGLE_API_KEY** — Legacy (no longer used; Replit integration takes priority)

## Key Design Decisions

- `@workspace/integrations-gemini-ai` lib provides the Gemini client proxied via Replit AI Integrations
- `@google/*` removed from esbuild externals so `@google/genai` is bundled correctly
- OpenAPI `SessionData` fields are all `nullable: true` to allow null from AI responses
- `choices` field added to `ChatResponse` schema for numbered option display
- Search uses targeted retailer-specific queries (e.g., `site:amazon.com OR site:bestbuy.com`) for better price accuracy

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/              # Express API server
│   │   └── src/routes/
│   │       ├── chat.ts          # Gemini chat with choices
│   │       ├── search.ts        # Firecrawl + Gemini analysis
│   │       └── voice.ts         # ElevenLabs TTS
│   └── deal-whisperer/          # React+Vite frontend
│       └── src/
│           ├── pages/home.tsx   # Main page (landing + chat + deal)
│           └── components/
│               └── deal-card.tsx
├── lib/
│   ├── api-spec/                # OpenAPI spec + Orval codegen config
│   ├── api-client-react/        # Generated React Query hooks
│   ├── api-zod/                 # Generated Zod schemas from OpenAPI
│   ├── db/                      # Drizzle ORM schema + DB connection
│   └── integrations-gemini-ai/  # Replit Gemini proxy client
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client hooks + Zod schemas

## Packages

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server.
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle

### `artifacts/deal-whisperer` (`@workspace/deal-whisperer`)
React + Vite frontend.
- `pnpm --filter @workspace/deal-whisperer run dev` — run the dev server
- `pnpm --filter @workspace/deal-whisperer run build` — production build

### `lib/db` (`@workspace/db`)
Database layer using Drizzle ORM with PostgreSQL.
- `pnpm --filter @workspace/db run push` — push schema changes

### `lib/api-spec` (`@workspace/api-spec`)
OpenAPI 3.1 spec and Orval codegen config.
- `pnpm --filter @workspace/api-spec run codegen` — run codegen
