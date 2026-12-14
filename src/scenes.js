// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`.
// The trigger `gate_state_changed` is fired by src/gates.js.
// Never fire a scene event as a consequence of an action received here: a
// scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { COMMANDS, PHASE_KEYS } from './gates.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // fields: device (external_id), command (open | close | stop)
  async send_command(service, { fields }) {
    const id = service.platformId(fields.device);
    if (id === null || !COMMANDS.includes(fields.command)) {
      // A scene action never is a condition: report it in the output.
      logger.warn(`send_command: unknown gate or command (${fields.command})`);
      return { sent: false };
    }
    await service.command(id, fields.command);
    return { sent: true };
  },

  // fields: device (external_id). Outputs the phase and the position.
  async read_gate(service, { fields }) {
    const id = service.platformId(fields.device);
    if (id === null) {
      return { state: 'unknown', position: 0 };
    }
    const status = await service.refresh(id);
    return {
      state: PHASE_KEYS[status?.phase] ?? 'unknown',
      position: status?.position ?? 0,
    };
  },
};
