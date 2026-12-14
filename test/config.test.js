import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, hasCredentials, normalizeConfig } from '../src/config.js';

test('an empty config falls back to the defaults', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(config.open_command, 2);
  assert.equal(hasCredentials(config), false);
});

test('form strings are coerced and bounded', () => {
  const config = normalizeConfig({
    username: '  me@example.com ',
    password: ' pw ',
    poll_frequency: '10',
    close_command: '7',
    stop_command: 'abc',
  });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, ' pw ', 'a password is kept as typed');
  assert.equal(config.poll_frequency, 60);
  assert.equal(config.close_command, 7);
  assert.equal(config.stop_command, 129);
});

test('hasCredentials needs the four fields', () => {
  const full = { client_id: 'a', client_secret: 'b', username: 'c', password: 'd' };
  assert.equal(hasCredentials(normalizeConfig(full)), true);
  assert.equal(hasCredentials(normalizeConfig({ ...full, password: '' })), false);
});
