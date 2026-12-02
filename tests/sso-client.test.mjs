import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT } from 'jose';
import { mapRole, verifySsoToken, getSsoClientConfig, SsoClientError } from '../lib/sso-client.ts';

const secret = 'test-sso-shared-secret-at-least-32-chars!!';
const env = { OPS_SSO_SECRET: secret, OPS_SSO_EHS_ORIGIN: 'http://localhost:3010', NODE_ENV: 'test' };

async function sign({ iss = 'ops-ehs-pro', aud = 'cmms', sub = 'safety.lead', name = 'Safety Lead', role = 'officer', key = secret, expired = false } = {}) {
  const now = Math.floor(Date.now() / 1000) - (expired ? 300 : 0);
  return await new SignJWT({ name, role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(iss)
    .setAudience(aud)
    .setSubject(sub)
    .setJti('00000000-0000-4000-8000-000000000000')
    .setIssuedAt(now)
    .setExpirationTime(now + 60)
    .sign(new TextEncoder().encode(key));
}

test('mapRole maps every EHS role and rejects unknown ones', () => {
  assert.equal(mapRole('admin'), 'admin');
  assert.equal(mapRole('manager'), 'manager');
  assert.equal(mapRole('officer'), 'technician');
  assert.equal(mapRole('viewer'), 'viewer');
  assert.equal(mapRole('technician'), null);
  assert.equal(mapRole(''), null);
  assert.equal(mapRole('toString'), null);
});

test('config requires a long secret and a clean https/loopback origin', () => {
  assert.deepEqual(getSsoClientConfig(env), { origin: 'http://localhost:3010', secret });
  assert.deepEqual(getSsoClientConfig({ ...env, OPS_SSO_EHS_ORIGIN: 'https://ehs.example.com' }).origin, 'https://ehs.example.com');
  const bad = (overrides) => assert.throws(() => getSsoClientConfig({ ...env, ...overrides }), (e) => e instanceof SsoClientError && e.status === 503);
  bad({ OPS_SSO_SECRET: 'short' });
  bad({ OPS_SSO_SECRET: undefined });
  bad({ OPS_SSO_EHS_ORIGIN: undefined });
  bad({ OPS_SSO_EHS_ORIGIN: 'not a url' });
  bad({ OPS_SSO_EHS_ORIGIN: 'http://ehs.example.com' });
  bad({ OPS_SSO_EHS_ORIGIN: 'http://localhost:3010', NODE_ENV: 'production' });
  bad({ OPS_SSO_EHS_ORIGIN: 'https://ehs.example.com/app' });
  bad({ OPS_SSO_EHS_ORIGIN: 'https://ehs.example.com/?x=1' });
  bad({ OPS_SSO_EHS_ORIGIN: 'https://user:pw@ehs.example.com' });
});

test('a valid token yields the mapped CMMS identity', async () => {
  const token = await sign();
  assert.deepEqual(await verifySsoToken(token, env), { username: 'safety.lead', displayName: 'Safety Lead', role: 'technician' });
  const admin = await sign({ sub: '  Admin ', name: 'The Admin', role: 'admin' });
  assert.deepEqual(await verifySsoToken(admin, env), { username: 'admin', displayName: 'The Admin', role: 'admin' });
});

test('wrong audience, issuer, key, expiry or claim shapes are rejected with 401', async () => {
  const is401 = (e) => e instanceof SsoClientError && e.status === 401;
  await assert.rejects(verifySsoToken(await sign({ aud: 'loto' }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ iss: 'someone-else' }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ key: 'x'.repeat(48) }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ expired: true }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ role: 'superuser' }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ sub: '  ' }), env), is401);
  await assert.rejects(verifySsoToken(await sign({ name: '' }), env), is401);
  await assert.rejects(verifySsoToken('not-a-jwt', env), is401);
});
