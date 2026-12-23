import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CameClient, codeChallenge, parseStatus, PHASES } from '../src/came.js';
import { CONFIG, createFakeCame } from './helpers.js';

test('the PKCE challenge is the base64url SHA-256 of the verifier', () => {
  // Reference vector of RFC 7636, appendix B.
  assert.equal(
    codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
    'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
  );
});

test('parseStatus reads the phase and the position', () => {
  const status = parseStatus({ States: [{}, {}, { Data: [PHASES.OPENING, 40] }] });
  assert.deepEqual(status, { phase: PHASES.OPENING, position: 40 });
  assert.equal(parseStatus({ States: [] }), null);
  assert.equal(parseStatus(undefined), null);
  assert.equal(parseStatus({ States: [{}, {}, { Data: [17, 250] }] }).position, 100);
});

test('the client logs in once, then reuses the token', async () => {
  const { fetchImpl, calls } = createFakeCame();
  const client = new CameClient(() => CONFIG, { fetchImpl });
  assert.deepEqual(await client.listDevices(), [{ id: '101', name: 'Gate 101' }]);
  await client.getStatus('101');
  assert.equal(calls.filter((c) => c.pathname === '/api/oauth/token').length, 1);
  const login = calls.find((c) => c.pathname === '/api/oauth/auth-code');
  assert.equal(login.searchParams.get('code_challenge_method'), 'S256');
  assert.match(login.init.headers.Authorization, /^Basic /);
  const api = calls.find((c) => c.pathname === '/api/sites');
  assert.equal(api.init.headers.Authorization, 'Bearer token-1');
});

test('a 401 triggers one new login and a retry', async () => {
  const fake = createFakeCame();
  const client = new CameClient(() => CONFIG, { fetchImpl: fake.fetchImpl });
  await client.listDevices();
  fake.state.expireTokens = true;
  await client.getStatus('101');
  assert.equal(fake.calls.filter((c) => c.pathname === '/api/oauth/token').length, 2);
});

test('an expired token is renewed', async () => {
  const fake = createFakeCame();
  let now = 0;
  const client = new CameClient(() => CONFIG, { fetchImpl: fake.fetchImpl, now: () => now });
  await client.listDevices();
  now = 4_000_000;
  await client.listDevices();
  assert.equal(fake.calls.filter((c) => c.pathname === '/api/oauth/token').length, 2);
});

test('a command posts to the automation endpoint', async () => {
  const fake = createFakeCame();
  const client = new CameClient(() => CONFIG, { fetchImpl: fake.fetchImpl });
  await client.sendCommand('101', 129);
  const call = fake.calls.at(-1);
  assert.equal(call.method, 'POST');
  assert.equal(call.pathname, '/api/automations/101/commands/129');
});

test('errors carry the status and never the credentials', async () => {
  const client = new CameClient(() => CONFIG, {
    fetchImpl: async () => new Response('{}', { status: 400 }),
  });
  await assert.rejects(client.listDevices(), (err) => {
    assert.equal(err.status, 400);
    assert.ok(!err.message.includes(CONFIG.password));
    return true;
  });
});

test('every request carries a deadline, so a silent cloud cannot block the integration', async () => {
  const { fetchImpl, calls } = createFakeCame();
  const client = new CameClient(() => CONFIG, { fetchImpl });
  await client.listDevices();
  assert.ok(calls.length >= 3);
  for (const call of calls) assert.ok(call.init.signal instanceof AbortSignal, call.pathname);
});

test('a body cut by the deadline is reported, not read as an empty answer', async () => {
  const timeout = Object.assign(new Error('The operation was aborted due to timeout'), {
    name: 'TimeoutError',
  });
  const client = new CameClient(() => CONFIG, {
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => Promise.reject(timeout) }),
  });
  await assert.rejects(client.listDevices(), { name: 'TimeoutError' });
});
