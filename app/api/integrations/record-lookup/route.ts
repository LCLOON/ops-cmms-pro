import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import {
  RecordLookupError,
  authorizeRecordLookupRequest,
  buildRecordLookupResult,
  getRecordLookupToken,
  parseRecordLookupRef,
} from '@/lib/record-lookup';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

/** Service-authenticated existence check of one work order by exact reference. */
export async function GET(request: Request) {
  try {
    const token = getRecordLookupToken();
    authorizeRecordLookupRequest(request, token);
    const ref = parseRecordLookupRef(request);
    const db = await getDb();
    // The work-order id doubles as the human-readable number in this schema.
    const row = (await db.execute({ sql: 'SELECT id, title, status FROM work_orders WHERE id=?', args: [ref] })).rows[0];
    return NextResponse.json(buildRecordLookupResult(row as Record<string, unknown> | undefined), { headers });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof RecordLookupError ? error.message : 'Record lookup unavailable' },
      { status: error instanceof RecordLookupError ? error.status : 503, headers },
    );
  }
}
