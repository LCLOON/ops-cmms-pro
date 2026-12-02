import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RecordLookupError, authorizeRecordLookupRequest, buildRecordLookupResult, getRecordLookupToken, parseRecordLookupRef } from '../lib/record-lookup.ts';

const token = 't'.repeat(40);
const call = (url, headers = {}) => new Request(url, { headers });
const base = 'https://cmms.invalid/api/integrations/record-lookup';

test('the lookup token must be configured and non-empty', () => {
  assert.throws(() => getRecordLookupToken({}), (e) => e instanceof RecordLookupError && e.status === 503);
  assert.throws(() => getRecordLookupToken({ OPS_EHS_LOOKUP_TOKEN: '  ' }), (e) => e.status === 503);
  assert.equal(getRecordLookupToken({ OPS_EHS_LOOKUP_TOKEN: token }), token);
});

test('either Bearer or x-api-key authenticates; anything else is 401', () => {
  assert.doesNotThrow(() => authorizeRecordLookupRequest(call(base, { authorization: `Bearer ${token}` }), token));
  assert.doesNotThrow(() => authorizeRecordLookupRequest(call(base, { 'x-api-key': token }), token));
  assert.throws(() => authorizeRecordLookupRequest(call(base), token), (e) => e.status === 401);
  assert.throws(() => authorizeRecordLookupRequest(call(base, { authorization: `Bearer ${'x'.repeat(40)}` }), token), (e) => e.status === 401);
  assert.throws(() => authorizeRecordLookupRequest(call(base, { 'x-api-key': token.slice(0, -1) }), token), (e) => e.status === 401);
});

test('ref must be present exactly once, non-empty after trimming, and short', () => {
  assert.equal(parseRecordLookupRef(call(`${base}?ref=%20WO-001%20`)), 'WO-001');
  assert.throws(() => parseRecordLookupRef(call(base)), (e) => e.status === 400);
  assert.throws(() => parseRecordLookupRef(call(`${base}?ref=`)), (e) => e.status === 400);
  assert.throws(() => parseRecordLookupRef(call(`${base}?ref=a&ref=b`)), (e) => e.status === 400);
  assert.throws(() => parseRecordLookupRef(call(`${base}?ref=${'a'.repeat(129)}`)), (e) => e.status === 400);
});

test('the payload is id, title and status only — or a null record', () => {
  const row = { id: 'WO-001', title: 'Chiller repair', status: 'in_progress', parts_cost: 350, assigned_to: 'Tech' };
  const result = buildRecordLookupResult(row);
  assert.deepEqual(result, { record: { id: 'WO-001', title: 'Chiller repair', status: 'in_progress' } });
  assert.deepEqual(buildRecordLookupResult(undefined), { record: null });
});
