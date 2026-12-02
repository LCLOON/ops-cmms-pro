import { NextResponse } from 'next/server';
import { RecordLookupError, authorizeRecordLookupRequest, getRecordLookupToken } from '@/lib/record-lookup';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

/** Service-authenticated liveness check for sibling apps (OpsE&HSPro). */
export async function GET(request: Request) {
  try {
    const token = getRecordLookupToken();
    authorizeRecordLookupRequest(request, token);
    return NextResponse.json({ ok: true, app: 'OpsCMMSPro' }, { headers });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof RecordLookupError ? error.message : 'Unavailable' },
      { status: error instanceof RecordLookupError ? error.status : 503, headers },
    );
  }
}
