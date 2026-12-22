import { onlineManager } from '@tanstack/svelte-query';
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateRobotMutationTestWrapper from './fixtures/CreateRobotMutationTestWrapper.svelte';

vi.mock('$lib/logger', () => ({
  createQueryLogger: () => ({
    request: vi.fn(),
    response: vi.fn(),
    error: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});

describe('createRobotMutation', () => {
  // A machine on a local network is reachable while the browser reports offline.
  it('sends the call at once while the browser reports offline', async () => {
    const stopAll = vi.fn().mockResolvedValue(undefined);
    render(CreateRobotMutationTestWrapper, {
      props: { current: { stopAll } as never },
    });
    onlineManager.setOnline(false);

    screen.getByRole('button', { name: 'Stop all' }).click();

    await vi.waitFor(() => expect(stopAll).toHaveBeenCalledTimes(1));
  });

  it('does not send the call again when the browser comes back online', async () => {
    const stopAll = vi.fn().mockResolvedValue(undefined);
    render(CreateRobotMutationTestWrapper, {
      props: { current: { stopAll } as never },
    });
    onlineManager.setOnline(false);
    screen.getByRole('button', { name: 'Stop all' }).click();
    await vi.waitFor(() => expect(stopAll).toHaveBeenCalledTimes(1));

    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(stopAll).toHaveBeenCalledTimes(1);
  });
});
