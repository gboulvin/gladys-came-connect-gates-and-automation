// Fake CAME cloud for the tests: a `fetch` replacement, no network.

import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CameClient } from '../src/came.js';
import { GateService } from '../src/gates.js';
import { normalizeConfig } from '../src/config.js';

export const CONFIG = normalizeConfig({
  client_id: 'cid',
  client_secret: 'csecret',
  username: 'me@example.com',
  password: 'pw',
});

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * @param {{ phases?: Record<string, number[]>, failStatus?: boolean }} [options]
 *   `phases`: device id -> [phase, position] returned by devicestatus.
 */
export function createFakeCame({ phases = { 101: [17, 0] } } = {}) {
  const calls = [];
  const state = { phases, failStatus: false, expireTokens: false };
  const fetchImpl = async (url, init = {}) => {
    const { pathname, searchParams } = new URL(url);
    calls.push({ method: init.method ?? 'GET', pathname, searchParams, init });
    if (pathname === '/api/oauth/auth-code') {
      return json({ code: 'code-1', state: 's' });
    }
    if (pathname === '/api/oauth/token') {
      return json({ access_token: 'token-1', expires_in: 3600 });
    }
    if (state.expireTokens) {
      state.expireTokens = false;
      return json({}, 401);
    }
    if (pathname === '/api/sites') {
      return json({
        Data: [
          {
            Devices: Object.keys(state.phases).map((id) => ({
              Id: Number(id),
              Name: `Gate ${id}`,
            })),
          },
        ],
      });
    }
    if (pathname === '/api/devicestatus') {
      if (state.failStatus) {
        return json({}, 500);
      }
      const id = searchParams.get('devices').replace(/[[\]]/g, '');
      return json({ Data: [{ States: [{}, {}, { Data: state.phases[id] }] }] });
    }
    if (pathname.startsWith('/api/automations/')) {
      return json({ Success: true });
    }
    return json({}, 404);
  };
  return { fetchImpl, calls, state };
}

export function createHarness(options, config = CONFIG) {
  const gladys = createFakeGladys();
  const came = createFakeCame(options);
  const client = new CameClient(() => config, { fetchImpl: came.fetchImpl });
  const service = new GateService(gladys, client, () => config);
  return { gladys, came, client, service };
}
