<script lang="ts">
import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
import type { MotorClient } from '@viamrobotics/sdk';
import { createResourceMutation } from '../../create-resource-mutation.svelte';

interface Props {
  current: MotorClient;
}

let { current }: Props = $props();

setQueryClientContext(new QueryClient());

const stop = createResourceMutation(
  {
    get current() {
      return current;
    },
    partID: 'part-1',
    name: 'motor-1',
  },
  'stop'
);
</script>

<button onclick={() => stop.mutate([])}>Stop</button>
