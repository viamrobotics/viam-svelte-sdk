import { describe, expect, it } from 'vitest';

import { withoutBinaryPayloads } from '../without-binary-payloads';

/** Stands in for a protobuf message: a class instance that serializes itself. */
class Message {
  toJSON(): string {
    return 'serialized by the message';
  }
}

const createMessage = <Fields extends object>(
  fields: Fields
): Message & Fields => Object.assign(new Message(), fields);

describe('withoutBinaryPayloads()', () => {
  it.each([
    { payload: new Uint8Array(8), expected: 'Uint8Array(8 bytes)' },
    { payload: new Float32Array(4), expected: 'Float32Array(16 bytes)' },
    { payload: new ArrayBuffer(32), expected: 'ArrayBuffer(32 bytes)' },
    {
      payload: new SharedArrayBuffer(16),
      expected: 'SharedArrayBuffer(16 bytes)',
    },
    {
      payload: new DataView(new ArrayBuffer(2)),
      expected: 'DataView(2 bytes)',
    },
  ])('replaces a payload with $expected', ({ payload, expected }) => {
    expect(withoutBinaryPayloads({ response: payload })).toEqual({
      response: expected,
    });
  });

  it('replaces payloads nested in arrays and messages', () => {
    const data = {
      response: {
        images: [
          createMessage({ mimeType: 'image/jpeg', image: new Uint8Array(3) }),
        ],
        metadata: { capturedAt: 1 },
      },
    };

    expect(withoutBinaryPayloads(data)).toEqual({
      response: {
        images: [{ mimeType: 'image/jpeg', image: 'Uint8Array(3 bytes)' }],
        metadata: { capturedAt: 1 },
      },
    });
  });

  it('leaves its input unmodified', () => {
    const bytes = new Uint8Array(3);
    const message = createMessage({ image: bytes });
    const data = { response: { images: [message] } };

    withoutBinaryPayloads(data);

    expect(data.response.images[0]).toBe(message);
    expect(message.image).toBe(bytes);
  });

  it('returns data that holds no payload as is', () => {
    const data = { queryId: 1, args: [{ name: 'camera-1' }] };

    expect(withoutBinaryPayloads(data)).toBe(data);
  });

  it('keeps a message that holds no payload, bigints and all', () => {
    const data = { response: { capturedAt: createMessage({ seconds: 5n }) } };

    expect(withoutBinaryPayloads(data)).toBe(data);
  });

  it('shares the branches that hold no payload', () => {
    const metadata = { capturedAt: 1 };

    const result = withoutBinaryPayloads({
      response: { image: new Uint8Array(2), metadata },
    });

    expect(result.response).toEqual({ image: 'Uint8Array(2 bytes)', metadata });
    expect((result.response as { metadata: unknown }).metadata).toBe(metadata);
  });

  it('copies a message it had to copy as JSON-safe data', () => {
    const tensor = createMessage({ shape: [1n, 4n], data: new Uint8Array(4) });

    const result = withoutBinaryPayloads({ response: tensor });

    expect(JSON.stringify(result)).toBe(
      '{"response":{"shape":["1","4"],"data":"Uint8Array(4 bytes)"}}'
    );
  });

  it('replaces a branch reached twice with one copy', () => {
    const frame = { bytes: new Uint8Array(2) };

    const result = withoutBinaryPayloads({
      response: { latest: frame, message: createMessage({ frame }) },
    });

    expect(result).toEqual({
      response: {
        latest: { bytes: 'Uint8Array(2 bytes)' },
        message: { frame: { bytes: 'Uint8Array(2 bytes)' } },
      },
    });
    const response = result.response as {
      latest: unknown;
      message: { frame: unknown };
    };
    expect(response.message.frame).toBe(response.latest);
  });

  it('replaces a cycle with a marker', () => {
    const node: Record<string, unknown> = { bytes: new Uint8Array(2) };
    node.self = node;

    expect(withoutBinaryPayloads({ response: node })).toEqual({
      response: { bytes: 'Uint8Array(2 bytes)', self: '[Circular]' },
    });
  });

  it('copies a message on a cycle back to a payload', () => {
    const child = createMessage<{ parent?: unknown }>({});
    const parent = { bytes: new Uint8Array(2), child };
    child.parent = parent;

    expect(withoutBinaryPayloads({ response: parent })).toEqual({
      response: {
        bytes: 'Uint8Array(2 bytes)',
        child: { parent: '[Circular]' },
      },
    });
  });

  it('replaces a value it cannot read with its error', () => {
    const response = {};
    Object.defineProperty(response, 'image', {
      enumerable: true,
      get: () => {
        throw new Error('released');
      },
    });

    expect(withoutBinaryPayloads({ queryId: 1, response })).toEqual({
      queryId: 1,
      response: '[Unreadable: Error: released]',
    });
  });

  it('stops at data nested deeper than the stack allows', () => {
    let response: object = { bytes: new Uint8Array(2) };
    for (let depth = 0; depth < 100_000; depth += 1) {
      response = { next: response };
    }

    let node: unknown = withoutBinaryPayloads({ response }).response;
    while (typeof node === 'object' && node !== null) {
      node = (node as { next: unknown }).next;
    }

    expect(node).toMatch(/^\[Unreadable: RangeError/);
  });
});
