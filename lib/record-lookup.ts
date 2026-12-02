import { timingSafeEqual } from 'node:crypto';

/**
 * OpsE&HSPro verifies that a work-order reference it stores still points at a
 * real CMMS record. This module answers with the bare minimum: id, title and
 * status — no costs, assignments or notes ever leave CMMS through it.
 *
 * In this schema the work-order id IS the human-readable number (e.g. WO-001),
 * so an exact id match covers both forms of the reference.
 */

export class RecordLookupError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export function getRecordLookupToken(env: Record<string, string | undefined> = process.env): string {
  const token = (env.OPS_EHS_LOOKUP_TOKEN || '').trim();
  if (!token) throw new RecordLookupError('Not configured', 503);
  return token;
}

const matches = (supplied: string, expected: string): boolean => {
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

/** Accepts the token as `Authorization: Bearer <token>` or `x-api-key: <token>`. */
export function authorizeRecordLookupRequest(request: Request, token: string): void {
  const bearerOk = matches(request.headers.get('authorization') || '', `Bearer ${token}`);
  const apiKeyOk = matches(request.headers.get('x-api-key') || '', token);
  if (!bearerOk && !apiKeyOk) throw new RecordLookupError('Unauthorized', 401);
}

/** Exactly one non-empty `ref` of at most 128 characters. */
export function parseRecordLookupRef(request: Request): string {
  const values = new URL(request.url).searchParams.getAll('ref');
  if (values.length !== 1) throw new RecordLookupError('Invalid ref', 400);
  const ref = values[0].trim();
  if (!ref || ref.length > 128) throw new RecordLookupError('Invalid ref', 400);
  return ref;
}

export interface RecordLookupResult {
  record: { id: string; title: string; status: string } | null;
}

/** Pure: shapes the response from a work-order row, leaking nothing else. */
export function buildRecordLookupResult(row: Record<string, unknown> | undefined): RecordLookupResult {
  if (!row) return { record: null };
  return {
    record: {
      id: String(row.id ?? ''),
      title: String(row.title ?? ''),
      status: String(row.status ?? ''),
    },
  };
}
