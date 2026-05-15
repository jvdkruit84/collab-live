# Contributing to Collab Live

## Development Setup

1. Clone the repo: `git clone https://github.com/jvdkruit84/collab-live.git`
2. Install pnpm: `npm install -g pnpm`
3. Install dependencies: `pnpm install`
4. Copy env files: `cp apps/server/.env.example apps/server/.env`
5. Start dev: `pnpm dev`

## Branch Strategy

- `main` — production-ready code
- `develop` — integration branch
- `feature/your-feature` — feature branches
- `fix/your-fix` — bug fixes

## Pull Requests

- Branch from `develop`
- Keep PRs focused — one feature or fix per PR
- Add tests for new functionality
- Run `pnpm lint && pnpm typecheck` before opening a PR

## Code Style

- TypeScript everywhere
- Prettier for formatting (`pnpm format`)
- No `any` types
