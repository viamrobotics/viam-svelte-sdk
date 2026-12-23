import { beforeEach, describe, expect, it } from 'vitest';

import { createQueryLogger } from '../logger';

describe('the SDK log buffer', () => {
  beforeEach(() => {
    globalThis.VIAM?.clearSDKLogs?.();
  });

  it('records a binary response as its type and size, not its bytes', () => {
    const pointCloud = new Uint8Array(1024);

    createQueryLogger('camera-1', 'getPointCloud').response(pointCloud);

    const entries = globalThis.VIAM?.getSDKLogs?.() ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]?.data).toMatchObject({
      method: 'getPointCloud',
      response: 'Uint8Array(1024 bytes)',
    });
  });

  it('records entries that serialize as JSON', () => {
    const response: Record<string, unknown> = {
      count: 2n,
      bytes: new Uint8Array(4),
    };
    response.self = response;

    createQueryLogger('sensor-1', 'getReadings').response(response);

    const [entry] = JSON.parse(JSON.stringify(globalThis.VIAM?.getSDKLogs?.()));
    expect(entry.data).toMatchObject({
      response: {
        count: '2',
        bytes: 'Uint8Array(4 bytes: 00000000)',
        self: '[Circular]',
      },
    });
  });
});
