---
paths:
  - 'src/**/*.ts'
  - 'src/**/*.svelte'
---

# Viam SDK Conventions

What is specific to this repo. General Svelte, TypeScript, and testing guidance comes from the houserules rules (`svelte.md`, `typescript.md`, `testing.md`). Where they disagree with this file, this file wins.

## Overrides

- **Exported hooks and helpers are arrow-function consts**, `export const useThing = () => {}`, not `function` declarations.
- **Files are kebab-case**, including hooks: `use-polling.svelte.ts`, not `usePolling.svelte.ts`.
- **Context uses `getContext` and `setContext` with a `Symbol` key.** The `svelte` peer range is `>=5`, so `createContext` (5.40) is not available to every consumer. Keys are camelCase consts, such as `connectionKey`.

## Async state

Every async call into the Viam SDK goes through a `create*` hook built on `@tanstack/svelte-query`. Use `$state` and `$derived` only for UI-local values.

| Hooks                                                                          | Target                                   |
| ------------------------------------------------------------------------------ | ---------------------------------------- |
| `createRobotQuery`, `createRobotMutation`                                      | The connected robot client               |
| `createResourceQuery`, `createResourceMutation`, `createResourceStream`        | One resource, such as an arm or a camera |
| `createAppQuery`, `createAppMutation`, `createDataQuery`, `createDataMutation` | The Viam app and data APIs               |

- Reactive inputs are passed as getters, `partID: () => string`, so a change re-triggers the query.
- `provide*` puts a value into context. `use*` and `create*` consume it.
- Hooks return objects with getters, usually `current`, never plain snapshots.

## Tests

- Specs are `*.spec.ts` in `__tests__/`. A spec that touches runes or components is `*.svelte.spec.ts`, which routes it to the jsdom `client` project in `vite.config.ts`.
- Rune hooks are tested through a wrapper component in `__tests__/fixtures/`, named `<Subject>TestWrapper.svelte`.
