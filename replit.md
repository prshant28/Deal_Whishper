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
- **Build**: esbuild (CJS bundle)

## Artifacts

### DealWhisperer Lite (`artifacts/deal-whisperer`)
Voice-enabled AI buying assistant for MacBook and iPhone.
- React + Vite frontend with dark mode glassmorphism design
- Chat interface with typing animations and voice waveform
- Deal result cards with score, red flags, negotiation script
- Voice input via Web Speech API, voice output via ElevenLabs

### API Server (`artifacts/api-server`)
Express 5 backend with 4 API routes:
- `GET /api/healthz` — health check
- `POST /api/chat` — Claude AI conversation for collecting product specs
- `POST /api/search` — Firecrawl parallel web search + Claude analysis for best deals
- `POST /api/voice` — ElevenLabs text-to-speech synthesis

## External APIs

- **ANTHROPIC_API_KEY** — Claude for chat Q&A and deal analysis
- **FIRECRAWL_API_KEY** — Real-time web search for prices and deals
- **ELEVENLABS_API_KEY** — Voice output synthesis

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── deal-whisperer/     # React+Vite frontend (DealWhisperer Lite)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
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
