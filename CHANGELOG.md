# @viamrobotics/svelte-sdk

## 1.6.3

### Patch Changes

- e901dd9: Fix the SDK log buffer keeping every binary query response, such as point clouds and images, in memory
- 2275cc5: Refetch robot queries when a resource finishes building or goes away

## 1.6.2

### Patch Changes

- 7505e92: Fix robot, resource, and stream mutations, `stop` included, and the stream resolutions query being held until reconnect when the browser reports itself offline

## 1.6.1

### Patch Changes

- 2be1842: Retry a failed camera stream when the next subscriber arrives, instead of replaying the error

## 1.6.0

### Minor Changes

- 2869ef9: Accept an `AccessTokenProvider` as `ViamAppProvider` credentials, so the app client fetches a fresh token before every request. Requires `@viamrobotics/sdk` 0.80 or later

## 1.5.5

### Patch Changes

- 68d777a: Queries and streams fetch with the arguments of their own key, so a query whose arguments change no longer corrupts another query sharing its old key.

## 1.5.4

### Patch Changes

- 083d6db: Fix `useMachineStatus` and `useResourceStatuses` reporting a resource twice when a remote shares its name with a local resource

## 1.5.3

### Patch Changes

- 33f8020: Stop polling while the document is hidden, honouring `refetchIntervalInBackground`
- 33f8020: Fix robot and resource queries pausing when the browser reports itself offline

## 1.5.2

### Patch Changes

- 8ae2111: Fix robot queries serving an answer from a previous machine configuration

## 1.5.1

### Patch Changes

- 7f75edf: Ship types for `useResourceStatuses`, which 1.5.0 exported untyped.

## 1.5.0

### Minor Changes

- 9112b8e: Adds `useResourceStatuses`, listing a part's configured resources with the state and error the machine reports for each.

## 1.4.0

### Minor Changes

- b0b778d: The provider now polls `getMachineStatus` once a second for every part it knows about, taking over the poll `useResourceNames` previously owned.
- d183204: Refetch `resourceNames` when a resource registers or disappears, so a remote or module that comes up after the machine reports running no longer stays invisible until the page reloads.
- b73af4b: Refresh a resource's queries and camera track after the server rebuilds it under the same name, which previously kept serving the old resource until the page reloaded.

## 1.3.0

### Minor Changes

- 0598554: Key queries, streams, and mutations on the addressed part and resource instead
  of on the live client, so a disconnect no longer re-keys them onto empty cache
  entries and blanks their data.

### Patch Changes

- 75c5e6f: Fix CameraStream teardown so it can be remounted. The stream client now calls
  `StreamClient.remove()` when its effect is destroyed, and stops its getStream
  retry loop once aborted. Previously, unmounting a `CameraStream` left the stream
  registered on the peer connection, so a later remount hit "stream already
  active", never received a track, and looped on the 5s getStream timeout —
  producing a blank video and a flood of AddStream requests.
- cb77666: Share MediaStream across stream subscribers

## 1.2.3

### Patch Changes

- 96bffeb: Fix reconnect race where robot data could be wiped while status still reported CONNECTED, by gating connect/disconnect state mutations and the query reset on a per-part connection generation.

## 1.2.2

### Patch Changes

- a7c9afd: fix: issue with config refreshing connections"
- 2dae805: Do not enable queries until machine has connected

## 1.2.1

### Patch Changes

- 1457689: Security updates

## 1.2.0

### Minor Changes

- 79a26b4: feat: make robot connection provider expose explicit connect and disconnect functions for consumer

## 1.1.7

### Patch Changes

- 539d56c: Fix usePolling stopping after deps change while a fetch is in-flight

## 1.1.6

### Patch Changes

- 3322dfa: Add `knip` to linter
- 794a917: Fix svelte reactivity warnings

## 1.1.5

### Patch Changes

- b9c6c09: Attempt retries if streams timeout

## 1.1.4

### Patch Changes

- d814e54: hotfix: fix polling on reactive options/args changes
- 631b8ef: hotfix: fix logging

## 1.1.3

### Patch Changes

- 5323ccf: Remove `queueMicrotask` wrapper for logger

## 1.1.2

### Patch Changes

- 2a1acbb: Fix mutation `error` type

## 1.1.1

### Patch Changes

- 1a3eae2: Use VIAM as global scope to match viam-typescript-sdk, add trace logging
- 995e957: Pass shouldRetryOnError to TS SDK dial config to keep retrying non-retryable errors while dial config exists

## 1.1.0

### Minor Changes

- 39bfff9: Use `loglevel` for logging interface, better logs, include connection logs
- e3e7f09: feat: enable optimistic updates on resource mutations

## 1.0.3

### Patch Changes

- 670a7fe: Update camera component to use getImages

## 1.0.2

### Patch Changes

- 084e9ed: Add abort controller to use polling and tests

## 1.0.1

### Patch Changes

- 32082dc: Allow passing in query configs

## 1.0.0

### Major Changes

- e342820: Upgrade to Tanstack 6

## 0.7.3

### Patch Changes

- 59019a5: Persist query logging settings in local storage
- b97b6ec: Only execute robot queries when connected

## 0.7.2

### Patch Changes

- 530af6c: do not create resource clients until connected

## 0.7.1

### Patch Changes

- 7712e9a: Don't poll when disabled, include errors in hooks
- cb37189: Update machine status hook to include pending field and sort resource statuses by name.

## 0.7.0

### Minor Changes

- 7e38d05: Export usePolling hook
- cd4b20f: Add enable queries hook

## 0.6.2

### Patch Changes

- 79604ac: Export streamQueryKey factory to help with query management
- eb67d3d: Fix create-resource-stream params

## 0.6.1

### Patch Changes

- 92cfb39: Fix tanstack stream query options
- 5c0c4b4: Use new `robotClient.dial` method for connection

## 0.6.0

### Minor Changes

- e4a8e83: Add createResourceStream hook

## 0.5.0

### Minor Changes

- de190dc: Add app client hooks

## 0.4.7

### Patch Changes

- c0ecc42: Add configurable query logging.
- ea611c1: Only fetch resourceNames if machine status is 'Running'

## 0.4.6

### Patch Changes

- 57fef62: Refetch resourceNames if list is empty and connection established

## 0.4.5

### Patch Changes

- f96b59c: Remove throwOnError from usePolling

## 0.4.4

### Patch Changes

- b08f0ae: Throw errors on polling refetch

## 0.4.3

### Patch Changes

- ad0acfb: Cancel and reset queries on part disconnect

## 0.4.2

### Patch Changes

- 8f5af82: Replace structuredClone call with state.snapshot
- 2eaea47: Ensure consistent streamClient and resourceName in stream related effects

## 0.4.1

### Patch Changes

- e5aaa88: Fix reactivity updates for useResourceNames

## 0.4.0

### Minor Changes

- e7e2093: Only poll once request round trips have finished

### Patch Changes

- 5fb0fe4: Memoize useResourceNames results

## 0.3.3

### Patch Changes

- 47e988a: Clone previous configs for diffing

## 0.3.2

### Patch Changes

- 8d93517: Do not mutate configs passed to viam provider

## 0.3.1

### Patch Changes

- f435207: Improve query keys

## 0.3.0

### Minor Changes

- f8074e0: Set retry defaults

## 0.2.1

### Patch Changes

- 6a77b17: Fix disconnect issue

## 0.2.0

### Minor Changes

- 59452ac: Add CameraImage and CameraStream components

## 0.1.4

### Patch Changes

- 39a3855: Enable machine status and resource names queries only when robot client is defined

## 0.1.3

### Patch Changes

- 3172a77: Add useMachineStatus hook

## 0.1.2

### Patch Changes

- d0ea498: Remove lodash dependency

## 0.1.1

### Patch Changes

- 2fb26fc: Add createStreamClient hook

## 0.1.0

### Minor Changes

- a2ad53b: Initial release
