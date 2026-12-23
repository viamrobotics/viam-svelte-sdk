# viam-svelte-sdk

<!-- houserules:claude-md start -->

@.claude/houserules.md

<!-- houserules:claude-md end -->

A Svelte 5 library providing components and hooks for building apps with Viam-powered machines. Wraps the `@viamrobotics/sdk` TypeScript SDK with Svelte-native patterns: reactive hooks, TanStack Query integration, and provider components.

## Tech stack

| Layer           | Technology            |
| --------------- | --------------------- |
| Frontend        | Svelte 5 (runes)      |
| Styling         | TailwindCSS           |
| Async state     | TanStack Svelte Query |
| Package manager | pnpm                  |
| Testing         | Vitest + Playwright   |

## Commands

```
pnpm dev           # start dev server
pnpm build         # build for production
pnpm check         # svelte-check
pnpm lint          # prettier + eslint + knip
pnpm format        # prettier --write
pnpm test          # vitest unit tests
pnpm test:e2e      # Playwright E2E
```

## Generated code — never hand-edit

- Any files included in `.gitignore` should not be edited

## Code organization

Organize code by feature with **one focused unit per file**. File names should describe what the code does. Avoid generic bucket files (`utils`, `helpers`, `constants`).

Public exports live in `src/lib/index.ts`. Hooks go in `src/lib/hooks/`, components in `src/lib/components/`.

PR descriptions group changes under these layers: **Components** (`src/lib/components/`), **Hooks** (`src/lib/hooks/`), **Types** (exported types), and **Tests**.

## CI runs

In GitHub Actions, the workflow prompt decides who commits. When it asks you to commit, push, or open a PR, do it. The houserules convention that the user always handles those applies to interactive sessions only.

## Topic-specific rules

Most of `.claude/` is installed by [houserules](https://github.com/DTCurrie/houserules), gitignored, and rebuilt by `pnpm install`. Change it through `.claude/houserules.config.json`, not by editing the files. `pnpm houserules doctor` validates the setup.

These rules are written by hand and committed:

| Rule                      | Loads when                           | Covers                                                  |
| ------------------------- | ------------------------------------ | ------------------------------------------------------- |
| `viam-sdk-conventions.md` | editing `.ts` or `.svelte` in `src/` | Hook patterns, and where this repo overrides houserules |
| `viam-context.md`         | editing `.ts` or `.svelte` in `src/` | Where to verify Viam APIs and SDK types                 |
