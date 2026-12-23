import { render, cleanup, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CreateStreamClientTestWrapper from './fixtures/CreateStreamClientTestWrapper.svelte';
import { refreshSharedStream } from '../create-stream-client.svelte';

const { mockStreamClient, fakeRobotClient, builtOptions, mutationOptions } =
  vi.hoisted(() => ({
    mockStreamClient: {
      getStream: vi.fn(),
      remove: vi.fn(),
      getOptions: vi.fn(),
      setOptions: vi.fn(),
      resetOptions: vi.fn(),
    },
    fakeRobotClient: { fakeClient: true },
    /** The options handed to Tanstack, which the wrapper does not otherwise expose. */
    builtOptions: {
      current: undefined as Record<string, unknown> | undefined,
    },
    mutationOptions: {
      current: undefined as Record<string, unknown> | undefined,
    },
  }));

vi.mock('@viamrobotics/sdk', () => ({
  StreamClient: vi.fn(function StreamClient() {
    return mockStreamClient;
  }),
  MachineConnectionEvent: { CONNECTED: 'connected' },
}));

vi.mock('../robot-clients.svelte', () => ({
  useRobotClient: () => ({ current: fakeRobotClient }),
  useConnectionStatus: () => ({ current: 'connected' }),
}));

vi.mock('../use-enabled-queries.svelte', () => ({
  useEnabledQueries: () => ({ streams: true }),
}));

vi.mock('@tanstack/svelte-query', () => ({
  createQuery: (options: () => Record<string, unknown>) => {
    builtOptions.current = options();
    return { data: undefined };
  },
  createMutation: (options: () => Record<string, unknown>) => {
    mutationOptions.current = options();
    return { mutate: vi.fn() };
  },
  queryOptions: (opts: unknown) => opts,
}));

vi.mock('$lib/logger', () => ({
  createQueryLogger: () => ({
    request: vi.fn(),
    response: vi.fn(),
    error: vi.fn(),
  }),
}));

const flushMicrotasks = async (rounds = 50) => {
  for (let i = 0; i < rounds; i++) {
    await Promise.resolve();
  }
};

describe('createStreamClient', () => {
  beforeEach(() => {
    mockStreamClient.getStream.mockReset();
    mockStreamClient.remove.mockReset();
    mockStreamClient.remove.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it('dedupes getStream across subscribers to the same camera', async () => {
    const fakeStream = {} as MediaStream;
    mockStreamClient.getStream.mockResolvedValue(fakeStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-1' },
    });
    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-1' },
    });

    await flushMicrotasks();

    expect(mockStreamClient.getStream).toHaveBeenCalledTimes(1);
  });

  it('re-acquires the track when the camera is rebuilt', async () => {
    const before = { id: 'before' } as unknown as MediaStream;
    const after = { id: 'after' } as unknown as MediaStream;
    mockStreamClient.getStream.mockResolvedValueOnce(before);

    const { getByTestId } = render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-2' },
    });

    await flushMicrotasks();
    expect(getByTestId('stream-wrapper').textContent).toContain('has-stream');

    mockStreamClient.getStream.mockResolvedValueOnce(after);
    await refreshSharedStream('part-1', 'camera-2', 'camera:200.0');
    await flushMicrotasks();

    // The rebuilt resource does not know it owes anyone a stream, so the old
    // track goes silent with no error to reconnect from.
    expect(mockStreamClient.remove).toHaveBeenCalledWith('camera-2');
    expect(mockStreamClient.getStream).toHaveBeenCalledTimes(2);
  });

  it('re-acquires once for every subscriber to the rebuilt camera', async () => {
    mockStreamClient.getStream.mockResolvedValue({} as MediaStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-3' },
    });
    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-3' },
    });

    await flushMicrotasks();
    expect(mockStreamClient.getStream).toHaveBeenCalledTimes(1);

    await refreshSharedStream('part-1', 'camera-3', 'camera:200.0');
    await refreshSharedStream('part-1', 'camera-3', 'camera:200.0');
    await flushMicrotasks();

    expect(mockStreamClient.getStream).toHaveBeenCalledTimes(2);
  });

  it('retries a failed stream for the next subscriber', async () => {
    mockStreamClient.getStream
      .mockRejectedValueOnce(new Error('timed out'))
      .mockResolvedValueOnce({} as MediaStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-4' },
    });
    await flushMicrotasks();

    expect(screen.getByTestId('stream-wrapper').textContent).toContain(
      'error:timed out'
    );

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-4' },
    });
    await flushMicrotasks();

    expect(mockStreamClient.getStream).toHaveBeenCalledTimes(2);
    for (const wrapper of screen.getAllByTestId('stream-wrapper')) {
      expect(wrapper.textContent).toContain('has-stream');
    }
  });

  it('sets the resolution without consulting the browser online state', () => {
    mockStreamClient.getStream.mockResolvedValue({} as MediaStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-5' },
    });

    expect(mutationOptions.current?.networkMode).toBe('always');
  });

  it('fetches the resolutions without consulting the browser online state', () => {
    mockStreamClient.getStream.mockResolvedValue({} as MediaStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-6' },
    });

    expect(builtOptions.current?.networkMode).toBe('always');
  });

  it('still refetches the resolutions on reconnect, which `always` would otherwise turn off', () => {
    mockStreamClient.getStream.mockResolvedValue({} as MediaStream);

    render(CreateStreamClientTestWrapper, {
      props: { partID: 'part-1', resourceName: 'camera-7' },
    });

    expect(builtOptions.current?.refetchOnReconnect).toBe(true);
  });

  it('ignores a refresh for a camera nothing is watching', async () => {
    await refreshSharedStream('part-1', 'camera-absent', 'camera:200.0');

    expect(mockStreamClient.getStream).not.toHaveBeenCalled();
    expect(mockStreamClient.remove).not.toHaveBeenCalled();
  });
});
