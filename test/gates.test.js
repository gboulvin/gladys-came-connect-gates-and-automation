import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { GATE_STATE_CHANGED_TRIGGER } from '../src/gates.js';
import { normalizeConfig } from '../src/config.js';
import { CONFIG, createHarness } from './helpers.js';

test('discovery publishes one valid device per gate', async () => {
  const { gladys, service } = createHarness({ phases: { 101: [17, 0], 102: [16, 100] } });
  // The SDK fake validates the payload like Gladys does.
  await gladys.publishDiscoveredDevices(await service.discover());
  assert.equal(gladys.fake.discoveredDevices.length, 2);
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { service } = createHarness();
  for (const device of await service.discover()) {
    assert.ok(device.features.length > 0);
    for (const feature of device.features) {
      assert.ok(feature.name, 'name');
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
      assert.ok(feature.min <= feature.max);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
      assert.equal(feature.category, DEVICE_FEATURE_CATEGORIES.SHUTTER);
    }
  }
});

test('the external id comes from the CAME id, not the name', async () => {
  const { gladys, service } = createHarness();
  const [device] = await service.discover();
  assert.equal(device.external_id, gladys.externalIds('gate', '101').device);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('a poll publishes the state and position, without a scene event the first time', async () => {
  const { gladys, service } = createHarness({ phases: { 101: [17, 0] } });
  const [device] = await service.discover();
  assert.equal(await service.poll(device), true);
  const states = gladys.fake.states.map((s) => s.state);
  assert.deepEqual(states, [-1, 0]);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a phase change fires gate_state_changed, an identical phase does not', async () => {
  const { gladys, came, service } = createHarness({ phases: { 101: [17, 0] } });
  const [device] = await service.discover();
  await service.refresh('101');
  await service.refresh('101');
  assert.equal(gladys.fake.sceneEvents.length, 0);
  came.state.phases[101] = [32, 30];
  await service.refresh('101');
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const event = gladys.fake.sceneEvents[0];
  assert.equal(event.key, GATE_STATE_CHANGED_TRIGGER);
  assert.equal(event.data.state, 'opening');
  assert.equal(event.data.position, 30);
  assert.equal(event.data.device, device.external_id);
});

test('polls are skipped until the user refresh interval has elapsed', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const slow = normalizeConfig({ ...CONFIG, poll_frequency: 300 });
  const { service } = createHarness(undefined, slow);
  const [device] = await service.discover();
  assert.equal(await service.poll(device), true);
  t.mock.timers.tick(60_000);
  assert.equal(await service.poll(device), false);
  t.mock.timers.tick(240_000);
  assert.equal(await service.poll(device), true);
});

test('a failing status read marks the gate and rethrows', async () => {
  const { came, service } = createHarness();
  await service.discover();
  came.state.failStatus = true;
  await assert.rejects(service.refresh('101'));
  assert.equal(service.get('101').error, true);
});

test('setValue sends open, close and stop with the configured command ids', async () => {
  const { came, service } = createHarness();
  const [device] = await service.discover();
  await service.setValue(device, 1);
  await service.setValue(device, -1);
  await service.setValue(device, 0);
  const posted = came.calls.filter((c) => c.method === 'POST' && c.pathname.includes('commands'));
  assert.deepEqual(
    posted.map((c) => c.pathname.split('/').pop()),
    ['2', '5', '129'],
  );
});

test('setValue on an unknown device throws', async () => {
  const { service } = createHarness();
  await assert.rejects(service.setValue({ external_id: 'nope' }, 1));
});
