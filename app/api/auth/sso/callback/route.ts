import { NextRequest, NextResponse } from 'next/server';
import { createSession, sessionCookieOptions } from '@/lib/auth';
import {
  seedDatabase,
  getUserByUsernameAnyStatus,
  createSsoUser,
  updateLastLogin,
} from '@/lib/operations';
import { verifySsoToken, SsoClientError } from '@/lib/sso-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SSO_STATE_COOKIE = 'sso_state';
const noStore = { 'Cache-Control': 'private, no-store' };

function clearStateCookie(response: NextResponse): NextResponse {
  response.cookies.set({ name: SSO_STATE_COOKIE, value: '', httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}

function fail(message: string, status: number): NextResponse {
  return clearStateCookie(NextResponse.json({ error: message }, { status, headers: noStore }));
}

export async function GET(request: NextRequest) {
  try {
    await seedDatabase();

    const params = request.nextUrl.searchParams;
    const token = params.get('token') || '';
    const state = params.get('state') || '';
    const cookieState = request.cookies.get(SSO_STATE_COOKIE)?.value || '';
    if (!state || !cookieState || state !== cookieState) {
      return fail('Invalid SSO state', 401);
    }

    let identity;
    try {
      identity = await verifySsoToken(token);
    } catch (error) {
      if (error instanceof SsoClientError) return fail(error.message, error.status);
      throw error;
    }

    let user = await getUserByUsernameAnyStatus(identity.username);
    if (!user) {
      // First SSO sign-in: provision the account. Existing users are reused
      // as-is — SSO never changes a local role or password.
      user = await createSsoUser({
        username: identity.username,
        display_name: identity.displayName,
        role: identity.role,
      });
      if (!user) return fail('Could not provision user', 500);
    } else if (!user.active) {
      return fail('Account is deactivated', 403);
    }

    await updateLastLogin(user.id);
    const session = {
      userId: user.id,
      username: user.username,
      displayName: user.display_name,
      role: user.role as 'admin' | 'manager' | 'technician' | 'viewer',
      forcePasswordChange: !!user.force_password_change,
    };
    const sessionToken = await createSession(session);
    const cookie = sessionCookieOptions(sessionToken);

    const response = NextResponse.redirect(new URL('/app', request.url), 302);
    response.cookies.set(cookie);
    return clearStateCookie(response);
  } catch (error) {
    console.error('SSO callback error:', error);
    return fail('Internal server error', 500);
  }
}
