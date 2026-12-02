// Server-only: OpsCMMSPro as an SSO client of OpsE&HSPro.
//
// The EHS suite hub signs a short-lived HS256 handoff token (see
// ops-ehs-pro/lib/sso.ts) with the shared secret OPS_SSO_SECRET. This module
// validates the client-side configuration and verifies that token. It carries
// only an identity statement (username, display name, EHS role); the CMMS
// session is minted separately by the callback route.
//
// Env (server-only, never NEXT_PUBLIC):
//   OPS_SSO_EHS_ORIGIN  EHS base origin (https, or loopback http outside production;
//                       no path, query or credentials)
//   OPS_SSO_SECRET      shared HS256 secret (>= 32 chars), same value on the EHS side

import { jwtVerify } from 'jose';

export const SSO_ISSUER = 'ops-ehs-pro';
export const SSO_AUDIENCE = 'cmms';

export type CmmsRole = 'admin' | 'manager' | 'technician' | 'viewer';

export class SsoClientError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

// EHS roles → CMMS roles. The EHS "officer" (safety officer) maps to the CMMS
// hands-on "technician" role; everything else lines up by name. Unknown roles
// are rejected rather than defaulted.
const ROLE_MAP: Record<string, CmmsRole> = {
  admin: 'admin',
  manager: 'manager',
  officer: 'technician',
  viewer: 'viewer',
};

export function mapRole(ehsRole: string): CmmsRole | null {
  return Object.prototype.hasOwnProperty.call(ROLE_MAP, ehsRole) ? ROLE_MAP[ehsRole] : null;
}

export interface SsoClientConfig { origin: string; secret: string }

export function getSsoClientConfig(
  env: Record<string, string | undefined> = process.env,
): SsoClientConfig {
  const secret = (env.OPS_SSO_SECRET || '').trim();
  const rawOrigin = (env.OPS_SSO_EHS_ORIGIN || '').trim();
  if (secret.length < 32) throw new SsoClientError('SSO is not configured', 503);
  let url: URL;
  try { url = new URL(rawOrigin); } catch { throw new SsoClientError('SSO is not configured', 503); }
  const loopback = env.NODE_ENV !== 'production' && url.protocol === 'http:'
    && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !loopback)
    || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new SsoClientError('SSO is not configured', 503);
  }
  return { origin: url.origin, secret };
}

export function isSsoConfigured(env: Record<string, string | undefined> = process.env): boolean {
  try { getSsoClientConfig(env); return true; } catch { return false; }
}

export interface SsoIdentity { username: string; displayName: string; role: CmmsRole }

/** Verifies an EHS handoff token and returns the mapped CMMS identity. */
export async function verifySsoToken(
  token: string,
  env: Record<string, string | undefined> = process.env,
): Promise<SsoIdentity> {
  const config = getSsoClientConfig(env);
  let payload: Record<string, unknown>;
  try {
    const result = await jwtVerify(token, new TextEncoder().encode(config.secret), {
      algorithms: ['HS256'],
      issuer: SSO_ISSUER,
      audience: SSO_AUDIENCE,
    });
    payload = result.payload as Record<string, unknown>;
  } catch {
    throw new SsoClientError('Invalid or expired SSO token', 401);
  }
  const username = typeof payload.sub === 'string' ? payload.sub.trim().toLowerCase() : '';
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const role = typeof payload.role === 'string' ? mapRole(payload.role) : null;
  if (!username || username.length > 128 || !name || name.length > 256 || !role) {
    throw new SsoClientError('Invalid or expired SSO token', 401);
  }
  return { username, displayName: name, role };
}
