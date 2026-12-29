# Quiz App

Category-based quiz platform built as an Nx monorepo.

## Workspace

- `apps/web` — Next.js player-facing web application
- `apps/api` — NestJS API application
- `libs/quiz/domain` — shared quiz domain types

## Commands

```bash
npm install
npx nx serve web
npx nx serve api
npx nx lint web
npx nx build web
```
