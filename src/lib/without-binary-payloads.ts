type BinaryPayload = ArrayBuffer | SharedArrayBuffer | ArrayBufferView;

const isBinaryPayload = (value: object): value is BinaryPayload =>
  ArrayBuffer.isView(value) ||
  value instanceof ArrayBuffer ||
  // Browsers leave SharedArrayBuffer undefined on pages that are not
  // cross-origin isolated.
  (typeof SharedArrayBuffer !== 'undefined' &&
    value instanceof SharedArrayBuffer);

/** Large enough for an identifier or a hash, too small for media. */
const MAX_HEX_BYTES = 64;

const toHex = (payload: BinaryPayload): string => {
  const bytes = ArrayBuffer.isView(payload)
    ? new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength)
    : new Uint8Array(payload);

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    ''
  );
};

const describePayload = (payload: BinaryPayload): string => {
  const { byteLength } = payload;
  // A detached buffer also has no bytes, and throws when viewed.
  const hex =
    byteLength > 0 && byteLength <= MAX_HEX_BYTES ? `: ${toHex(payload)}` : '';

  return `${payload.constructor.name}(${byteLength} bytes${hex})`;
};

/** Stands in for an object reached again while it is still being walked. */
const CIRCULAR = '[Circular]';

interface Walk {
  /** What stands in for each object reached, or `CIRCULAR` while it is walked. */
  readonly replacements: Map<object, unknown>;
  /** The objects whose replacement leaves out a payload, a cycle or a value it could not read. */
  readonly omitting: Set<object>;
  /** Counts what the walk has left out so far. */
  omissions: number;
}

/**
 * Replaces each item of an array, or each own enumerable property of another
 * object. Returns a copy holding the replacements, or `undefined` when none
 * differs.
 */
const replaceChildren = (value: object, walk: Walk): object | undefined => {
  // Arrays go by index, since Object.keys would allocate a string per item.
  const keys = Array.isArray(value) ? undefined : Object.keys(value);
  const count = keys?.length ?? (value as unknown[]).length;
  // Collects what the loop reads, since reading a property again to copy it
  // could throw outside the `try`.
  const items: unknown[] = [];
  let differs = false;

  for (let index = 0; index < count; index += 1) {
    let item: unknown;
    let replaced: unknown;

    try {
      item = Reflect.get(value, keys?.[index] ?? index);
      replaced = replace(item, walk);
    } catch (error) {
      // Such as a getter that throws, or data nested deeper than the stack allows
      walk.omissions += 1;
      replaced = `[Unreadable: ${String(error)}]`;
    }

    items.push(replaced);
    differs ||= !Object.is(replaced, item);
  }

  if (!differs) return undefined;
  if (keys === undefined) return items;
  return Object.fromEntries(keys.map((key, index) => [key, items[index]]));
};

const replace = (value: unknown, walk: Walk): unknown => {
  if (typeof value === 'bigint') return value.toString();
  if (typeof value !== 'object' || value === null) return value;

  if (isBinaryPayload(value)) {
    walk.omissions += 1;
    return describePayload(value);
  }

  const known = walk.replacements.get(value);
  if (known !== undefined) {
    if (known === CIRCULAR || walk.omitting.has(value)) walk.omissions += 1;
    return known;
  }

  walk.replacements.set(value, CIRCULAR);
  const omissionsBefore = walk.omissions;
  const copy = replaceChildren(value, walk);
  const omits = walk.omissions > omissionsBefore;

  // A copy loses the prototype, and with it a `toJSON` like a protobuf
  // message's, so an object that serializes itself is copied only to leave
  // something out, not to convert a bigint it serializes on its own.
  const result =
    copy === undefined || (!omits && 'toJSON' in value) ? value : copy;

  walk.replacements.set(value, result);
  if (omits) walk.omitting.add(value);
  return result;
};

/**
 * Prepares the data of a log entry for the log buffer, which outlives the
 * queries it records. Replaces every binary payload, such as a point cloud or
 * an image, with a string naming its type and size, so the buffer does not
 * keep its bytes in memory. The string of a payload of up to 64 bytes, such as
 * a document ID, includes them as hex. Also replaces each bigint with a
 * decimal string, each cycle with `'[Circular]'`, and each value it cannot read
 * with its error, so the buffer always serializes as JSON.
 *
 * Copies only the arrays and objects on the way to a replacement and never
 * modifies `data`. An object with a `toJSON`, like a protobuf message, is
 * copied only when it holds a payload, a cycle or a value it cannot read.
 *
 * @param data - The data of a log entry, such as a query's response
 * @returns A copy of `data` with its replacements, or `data` itself when
 *   nothing in it is replaced
 * @example
 * withoutBinaryPayloads({ method: 'getPointCloud', response: new Uint8Array(1024) });
 * // { method: 'getPointCloud', response: 'Uint8Array(1024 bytes)' }
 * withoutBinaryPayloads({ response: new Uint8Array([1, 255]) });
 * // { response: 'Uint8Array(2 bytes: 01ff)' }
 */
export const withoutBinaryPayloads = (
  data: Record<string, unknown>
): Record<string, unknown> =>
  replace(data, {
    replacements: new Map(),
    omitting: new Set(),
    omissions: 0,
  }) as Record<string, unknown>;
