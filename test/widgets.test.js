import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { GATES_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createHarness } from './helpers.js';

const widget = WIDGETS[GATES_STATUS_WIDGET];

test('the empty content is valid', async () => {
  const { service } = createHarness();
  assert.deepEqual(validateWidgetContent(await widget.get(service)), []);
});

test('the content lists the gates and is rendered exactly as sent', async () => {
  const { service } = createHarness({ phases: { 101: [17, 0], 102: [32, 40] } });
  await service.discover();
  await service.refresh('101');
  await service.refresh('102');
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 2);
  assert.equal(content.components.filter((c) => c.type === 'button').length, 4);
});

test('an unreachable gate shows as such', async () => {
  const { came, service } = createHarness();
  await service.discover();
  came.state.failStatus = true;
  await service.refresh('101').catch(() => {});
  const content = await widget.get(service);
  const [item] = content.components.find((c) => c.type === 'status').items;
  assert.equal(item.color, 'danger');
});

test('a button sends the command to the gate declared in its params', async () => {
  const { came, service } = createHarness();
  await service.discover();
  await widget.action(service, { actionKey: 'open_101', params: { gate: '101' } });
  assert.ok(came.calls.at(-1).pathname.endsWith('/commands/2'));
});

test('an unknown action or gate is refused', async () => {
  const { service } = createHarness();
  await service.discover();
  await assert.rejects(widget.action(service, { actionKey: 'explode', params: { gate: '101' } }));
  await assert.rejects(widget.action(service, { actionKey: 'open_999', params: { gate: '999' } }));
});

test('refreshWidgets nudges every widget', () => {
  const calls = [];
  refreshWidgets({ requestWidgetRefresh: (key) => calls.push(key) });
  assert.deepEqual(calls, [GATES_STATUS_WIDGET]);
});
