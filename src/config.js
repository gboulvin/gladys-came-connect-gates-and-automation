// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults
// (test/manifest.test.js checks it).

export const DEFAULT_CONFIG = {
  client_id: '',
  client_secret: '',
  username: '',
  password: '',
  // Seconds between two status reads of a gate. Gladys polls once a minute at
  // most: slower intervals are applied by skipping polls (see gates.js).
  poll_frequency: 60,
  // CAME cloud command ids. The community clients disagree on the open/close
  // pair, so they are configurable.
  open_command: 2,
  close_command: 5,
  stop_command: 129,
};

const toInt = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : fallback;
};

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    client_id: toText(raw.client_id),
    client_secret: toText(raw.client_secret),
    username: toText(raw.username),
    // Passwords are kept as typed: no trimming.
    password: typeof raw.password === 'string' ? raw.password : '',
    poll_frequency: Math.min(
      3600,
      Math.max(60, toInt(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency)),
    ),
    open_command: toInt(raw.open_command, DEFAULT_CONFIG.open_command),
    close_command: toInt(raw.close_command, DEFAULT_CONFIG.close_command),
    stop_command: toInt(raw.stop_command, DEFAULT_CONFIG.stop_command),
  };
}

export function hasCredentials(config) {
  return Boolean(config.client_id && config.client_secret && config.username && config.password);
}
