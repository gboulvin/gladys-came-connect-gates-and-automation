import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createHarness } from './helpers.js';

test('send_command posts the command and reports it', async () => {
  const { came, service } = createHarness();
  const [device] = await service.discover();
  const result = await SCENE_ACTIONS.send_command(service, {
    fields: { device: device.external_id, command: 'stop' },
  });
  assert.deepEqual(result, { sent: true });
  assert.ok(came.calls.at(-1).pathname.endsWith('/commands/129'));
});

test('send_command on an unknown gate sends nothing and says so', async () => {
  const { came, service } = createHarness();
  await service.discover();
  const before = came.calls.length;
  const result = await SCENE_ACTIONS.send_command(service, {
    fields: { device: 'unknown', command: 'open' },
  });
  assert.deepEqual(result, { sent: false });
  assert.equal(came.calls.length, before);
});

test('read_gate returns the live state and position', async () => {
  const { service } = createHarness({ phases: { 101: [33, 55] } });
  const [device] = await service.discover();
  const result = await SCENE_ACTIONS.read_gate(service, { fields: { device: device.external_id } });
  assert.deepEqual(result, { state: 'closing', position: 55 });
});

test('a command failure fails the action (the scene carries on)', async () => {
  const { service } = createHarness();
  await service.discover();
  service.client.sendCommand = async () => {
    throw new Error('boom');
  };
  await assert.rejects(
    SCENE_ACTIONS.send_command(service, {
      fields: { device: service.gladys.externalIds('gate', '101').device, command: 'open' },
    }),
  );
});
