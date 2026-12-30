<script lang="ts">
import type { robotApi } from '@viamrobotics/sdk';
import { useQueryClient } from '@tanstack/svelte-query';

import { useMachineStatus } from '$lib/hooks/machine-status.svelte';
import { useResourceGenerationsPublisher } from '$lib/hooks/resource-generation.svelte';
import { resourceGenerationsFromStatus } from '$lib/hooks/resource-generations-from-status';
import { resourceQueryKeyPrefix } from '$lib/hooks/resource-query-key';
import { robotQueryKeyPrefix } from '$lib/hooks/robot-query-key';
import {
  STATE_CONFIGURING,
  STATE_REMOVING,
  STATE_UNCONFIGURED,
} from '$lib/hooks/resource-status-state';
import { refreshSharedStream } from '$lib/hooks/create-stream-client.svelte';

interface Props {
  partID: string;
}

let { partID }: Props = $props();

// A resource rebuild is only visible on the next poll, so this is the worst-case
// delay before a query notices that its resource was replaced.
const POLL_INTERVAL_MS = 1000;

const queryClient = useQueryClient();
const publisher = useResourceGenerationsPublisher();

const { query } = useMachineStatus(() => partID, {
  refetchInterval: POLL_INTERVAL_MS,
});

const generations = $derived(
  resourceGenerationsFromStatus(query.data?.resources ?? [])
);

$effect(() => {
  publisher?.publish(partID, generations);
});

$effect(() => {
  const watched = partID;
  return () => publisher?.withdraw(watched);
});

const resourceIdentity = ({ name }: robotApi.ResourceStatus) =>
  `${name?.namespace ?? ''}/${name?.type ?? ''}/${name?.subtype ?? ''}/${name?.name ?? ''}`;

// `resourceNames` lists only what `HasResource` accepts, so an unconfigured,
// removing, or errored node is in the status but not in the list. Mirroring that
// is what lets a resource becoming ready register as a change. Full identity, so
// a new subtype under an existing name counts too.
const listedResources = $derived(
  (query.data?.resources ?? [])
    .filter(
      ({ state, error }) =>
        state !== STATE_UNCONFIGURED && state !== STATE_REMOVING && !error
    )
    .map((status) => resourceIdentity(status))
    .toSorted()
    .join('|')
);

// A configuring node counts as listed because a reconfigure keeps its old
// instance. A first build or a module rebuild has no instance, though, and the
// status does not say which it is, so finishing has to count as a change too.
const configuringResources = $derived(
  (query.data?.resources ?? [])
    .filter(({ state }) => state === STATE_CONFIGURING)
    .map((status) => resourceIdentity(status))
);

let lastListed: string | undefined;
let lastConfiguring: string[] = [];

// Robot queries such as `resourceNames` and `frameSystemConfig` answer only for
// built resources and never refetch on their own. A module or remote that
// registers late leaves the config revision alone, so this is what catches it.
$effect(() => {
  if (!query.data) {
    return;
  }

  const listChanged = listedResources !== lastListed;
  const finishedConfiguring = lastConfiguring.some(
    (identity) => !configuringResources.includes(identity)
  );

  lastListed = listedResources;
  lastConfiguring = configuringResources;

  if (!listChanged && !finishedConfiguring) {
    return;
  }

  queryClient.invalidateQueries({
    queryKey: robotQueryKeyPrefix(partID),
  });
});

const configRevision = $derived(query.data?.config?.revision);

let lastRevision: string | undefined;

// A moved config revision means the machine was reconfigured. Robot queries
// are keyed by the part rather than by a resource, so a resource generation
// never marks them stale.
$effect(() => {
  if (!configRevision || configRevision === lastRevision) {
    return;
  }

  lastRevision = configRevision;

  // Fires on the first revision too, deliberately. A robot query may have
  // answered before this watcher had a revision to compare against.
  queryClient.invalidateQueries({
    queryKey: robotQueryKeyPrefix(partID),
  });
});

const invalidated = new Map<string, string>();

$effect(() => {
  for (const [name, { generation, canQuery }] of Object.entries(generations)) {
    if (!generation || !canQuery) {
      continue;
    }

    const previous = invalidated.get(name);
    invalidated.set(name, generation);

    if (previous === undefined || previous === generation) {
      continue;
    }

    // Invalidating rather than refetching marks entries with no live observer
    // stale too, so a query mounted after the rebuild cannot serve the previous
    // instance's response even under `staleTime: Infinity`.
    queryClient.invalidateQueries({
      queryKey: resourceQueryKeyPrefix(partID, name),
    });

    // A camera's track is held outside the query cache, so invalidation cannot
    // reach it.
    void refreshSharedStream(partID, name, generation);
  }
});
</script>
