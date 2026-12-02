import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getSsoClientConfig, SsoClientError } from '@/lib/sso-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SSO_STATE_COOKIE = 'sso_state';

export async function GET(request: Request) {
  let config;
  try {
    config = getSsoClientConfig();
  } catch (error) {
    const status = error instanceof SsoClientError ? error.status : 503;
    const message = error instanceof SsoClientError ? error.message : 'SSO is not configured';
    return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
  }

  const state = randomUUID();
  const redirect = new URL('/api/auth/sso/callback', request.url).toString();
  const target = new URL('/api/sso/authorize', config.origin);
  target.searchParams.set('client', 'cmms');
  target.searchParams.set('redirect', redirect);
  target.searchParams.set('state', state);

  const response = NextResponse.redirect(target.toString(), 302);
  response.cookies.set({
    name: SSO_STATE_COOKIE,
    value: state,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return response;
}
