// -----------------------------------------------------------------------------
// Client of the CAME Connect cloud (https://app.cameconnect.net/api).
//
// There is no public documentation: the calls below follow the ones the web
// app and the community clients make. Authentication is the OAuth
// authorization-code flow with PKCE, with the client id/secret of the web app
// and the user's own login. The access token lives in memory only.
// Nothing here is ever logged: no token, no password.
// -----------------------------------------------------------------------------

import { createHash, randomBytes } from 'node:crypto';

export const API_BASE = 'https://app.cameconnect.net/api';
const REDIRECT_URI = 'https://www.cameconnect.net/role';
// Renew a token a little before it really expires.
const EXPIRY_MARGIN_MS = 60_000;
// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this deadline.
export const REQUEST_TIMEOUT_MS = 15_000;

// Phase codes reported by the gate controller.
export const PHASES = {
  OPEN: 16,
  CLOSED: 17,
  STOPPED: 19,
  OPENING: 32,
  CLOSING: 33,
};

export class CameError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'CameError';
    this.status = status;
  }
}

const base64url = (buffer) => buffer.toString('base64url');

/** PKCE S256 challenge of a verifier. */
export function codeChallenge(verifier) {
  return base64url(createHash('sha256').update(verifier).digest());
}

function basicAuth(config) {
  return `Basic ${Buffer.from(`${config.client_id}:${config.client_secret}`).toString('base64')}`;
}

/**
 * Turn the raw `devicestatus` entry into `{ phase, position }`.
 * The controller reports `[phase, position%]` in the third state block.
 * Resolves `null` when the payload has no such block.
 */
export function parseStatus(entry) {
  const raw = entry?.States?.[2]?.Data;
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }
  const phase = Number(raw[0]);
  const position = raw.length > 1 ? Number(raw[1]) : null;
  return {
    phase: Number.isFinite(phase) ? phase : null,
    position: Number.isFinite(position) ? Math.min(100, Math.max(0, position)) : null,
  };
}

export class CameClient {
  /**
   * @param {() => object} getConfig current normalized config
   * @param {{ fetchImpl?: typeof fetch, now?: () => number }} [options]
   */
  constructor(getConfig, { fetchImpl = globalThis.fetch, now = Date.now } = {}) {
    this.getConfig = getConfig;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  /** Forget the token (credentials changed). */
  reset() {
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  /** `fetch` with a deadline. */
  fetch(url, init) {
    return this.fetchImpl(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  }

  async json(response, what) {
    let body = null;
    try {
      body = await response.json();
    } catch (err) {
      // A body cut by the deadline is not an empty answer.
      if (err?.name === 'TimeoutError') throw err;
      // Empty or non-JSON body: handled below through the status.
    }
    if (!response.ok) {
      throw new CameError(`${what} failed (HTTP ${response.status})`, { status: response.status });
    }
    return body;
  }

  async authenticate() {
    const config = this.getConfig();
    const verifier = randomBytes(48).toString('base64url');
    const query = new URLSearchParams({
      client_id: config.client_id,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      state: randomBytes(16).toString('hex'),
      nonce: randomBytes(16).toString('hex'),
      code_challenge: codeChallenge(verifier),
      code_challenge_method: 'S256',
    });
    const headers = {
      Authorization: basicAuth(config),
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    const authResponse = await this.fetch(`${API_BASE}/oauth/auth-code?${query}`, {
      method: 'POST',
      headers,
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: config.client_id,
        username: config.username,
        password: config.password,
      }),
    });
    const auth = await this.json(authResponse, 'CAME login');
    if (!auth?.code) {
      throw new CameError('CAME login refused: check the credentials');
    }
    const tokenResponse = await this.fetch(`${API_BASE}/oauth/token`, {
      method: 'POST',
      headers,
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: auth.code,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
      }),
    });
    const token = await this.json(tokenResponse, 'CAME token request');
    if (!token?.access_token) {
      throw new CameError('CAME token request returned no token');
    }
    this.token = token.access_token;
    this.tokenExpiresAt = this.now() + Number(token.expires_in || 3600) * 1000 - EXPIRY_MARGIN_MS;
  }

  async ensureToken() {
    if (!this.token || this.now() >= this.tokenExpiresAt) {
      await this.authenticate();
    }
  }

  /** Authenticated call; one new login on a 401 (revoked token). */
  async request(method, path, { query } = {}) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await this.ensureToken();
      const url = `${API_BASE}${path}${query ? `?${query}` : ''}`;
      const response = await this.fetch(url, {
        method,
        headers: { Authorization: `Bearer ${this.token}` },
        ...(method === 'POST' ? { body: '{}' } : {}),
      });
      if (response.status === 401 && attempt === 0) {
        this.reset();
        continue;
      }
      return this.json(response, `CAME ${method} ${path}`);
    }
    throw new CameError('CAME request unauthorized', { status: 401 });
  }

  /** All the devices of all the sites: `[{ id, name }]`. */
  async listDevices() {
    const sites = await this.request('GET', '/sites');
    const devices = [];
    for (const site of sites?.Data ?? []) {
      for (const device of site?.Devices ?? []) {
        if (device?.Id === undefined || device?.Id === null) {
          continue;
        }
        const id = String(device.Id);
        devices.push({ id, name: String(device.AliasName || device.Name || `CAME ${id}`) });
      }
    }
    return devices;
  }

  /** Status of one device: `{ phase, position }` or `null`. */
  async getStatus(id) {
    const body = await this.request('GET', '/devicestatus', { query: `devices=[${id}]` });
    return parseStatus(body?.Data?.[0]);
  }

  async sendCommand(id, commandId) {
    await this.request('POST', `/automations/${encodeURIComponent(id)}/commands/${commandId}`);
  }
}
