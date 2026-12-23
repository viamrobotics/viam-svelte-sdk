<script lang="ts">
import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
import type { RobotClient } from '@viamrobotics/sdk';
import { createRobotMutation } from '../../create-robot-mutation.svelte';

interface Props {
  current: RobotClient;
}

let { current }: Props = $props();

setQueryClientContext(new QueryClient());

const stopAll = createRobotMutation(
  {
    get current() {
      return current;
    },
    partID: 'part-1',
  },
  'stopAll'
);
</script>

<button onclick={() => stopAll.mutate([])}>Stop all</button>
