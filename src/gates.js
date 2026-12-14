// -----------------------------------------------------------------------------
// Gates, barriers and shutters: discovery payloads, status polling, commands
// and the `gate_state_changed` scene event.
//
// The gladys external id of a gate is built from the CAME device id: it never
// changes, unlike the name the user gives in the CAME app.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { PHASES } from './came.js';

const logger = createLogger({ name: 'gates' });

export const DEVICE_TYPE = 'gate';
export const GATE_STATE_CHANGED_TRIGGER = 'gate_state_changed';

const FEATURE = { STATE: 'state', POSITION: 'position' };

// Gladys cover state values.
export const COVER_STATE = { CLOSE: -1, STOP: 0, OPEN: 1 };

// Phase -> key used in scenes and widgets (values of the trigger's `state`).
export const PHASE_KEYS = {
  [PHASES.OPEN]: 'open',
  [PHASES.CLOSED]: 'closed',
  [PHASES.OPENING]: 'opening',
  [PHASES.CLOSING]: 'closing',
  [PHASES.STOPPED]: 'stopped',
};

// Phase -> Gladys cover state.
const PHASE_TO_COVER = {
  [PHASES.OPEN]: COVER_STATE.OPEN,
  [PHASES.OPENING]: COVER_STATE.OPEN,
  [PHASES.CLOSED]: COVER_STATE.CLOSE,
  [PHASES.CLOSING]: COVER_STATE.CLOSE,
  [PHASES.STOPPED]: COVER_STATE.STOP,
};

// Gladys polls at most once a minute; half of it absorbs the tick drift.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export const COMMANDS = ['open', 'close', 'stop'];

export class GateService {
  /**
   * @param {object} gladys SDK instance
   * @param {import('./came.js').CameClient} client
   * @param {() => object} getConfig
   */
  constructor(gladys, client, getConfig) {
    this.gladys = gladys;
    this.client = client;
    this.getConfig = getConfig;
    // CAME id -> { id, name, phase, position, error }
    this.gates = new Map();
    this.lastReads = new Map();
  }

  buildDevice(gate) {
    const ids = this.gladys.externalIds(DEVICE_TYPE, gate.id);
    return {
      name: gate.name,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Gate',
          external_id: ids.feature(FEATURE.STATE),
          category: DEVICE_FEATURE_CATEGORIES.SHUTTER,
          type: DEVICE_FEATURE_TYPES.SHUTTER.STATE,
          min: COVER_STATE.CLOSE,
          max: COVER_STATE.OPEN,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Position',
          external_id: ids.feature(FEATURE.POSITION),
          category: DEVICE_FEATURE_CATEGORIES.SHUTTER,
          type: DEVICE_FEATURE_TYPES.SHUTTER.POSITION,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  }

  /** Discovery: list the gates of the account and remember them. */
  async discover() {
    const found = await this.client.listDevices();
    for (const gate of found) {
      const known = this.gates.get(gate.id);
      this.gates.set(gate.id, { ...known, ...gate });
    }
    return found.map((gate) => this.buildDevice(gate));
  }

  /** CAME id of a Gladys device (from its external_id), or `null`. */
  platformId(device) {
    const externalId = typeof device === 'string' ? device : device?.external_id;
    for (const id of this.gates.keys()) {
      if (this.gladys.externalIds(DEVICE_TYPE, id).device === externalId) {
        return id;
      }
    }
    return null;
  }

  /** Name of a gate as shown in Gladys, `null` when unknown. */
  get(id) {
    return this.gates.get(id) ?? null;
  }

  /**
   * Read the status of a gate and publish it. The scene event fires only when
   * the phase CHANGES (never on the first read: that is a start, not news).
   */
  async refresh(id) {
    const gate = this.gates.get(id) ?? { id, name: `CAME ${id}` };
    let status;
    try {
      status = await this.client.getStatus(id);
    } catch (err) {
      this.gates.set(id, { ...gate, error: true });
      throw err;
    }
    if (!status || status.phase === null) {
      this.gates.set(id, { ...gate, error: false });
      return null;
    }
    const previousPhase = gate.phase;
    this.gates.set(id, { ...gate, ...status, error: false });
    const ids = this.gladys.externalIds(DEVICE_TYPE, id);
    if (status.phase in PHASE_TO_COVER) {
      await this.gladys.publishState(ids.feature(FEATURE.STATE), PHASE_TO_COVER[status.phase]);
    }
    if (status.position !== null) {
      await this.gladys.publishState(ids.feature(FEATURE.POSITION), status.position);
    }
    if (previousPhase !== undefined && previousPhase !== status.phase && PHASE_KEYS[status.phase]) {
      await this.fireStateChanged(id, status);
    }
    return status;
  }

  async fireStateChanged(id, status) {
    const ids = this.gladys.externalIds(DEVICE_TYPE, id);
    try {
      // Flat data: only keys declared in the trigger `fields`/`variables` stay.
      await this.gladys.publishSceneEvent(GATE_STATE_CHANGED_TRIGGER, {
        device: ids.device,
        state: PHASE_KEYS[status.phase],
        position: status.position ?? 0,
      });
    } catch (err) {
      logger.error('Scene event publication failed', err);
    }
  }

  /**
   * Gladys `onPoll`: honours the user's refresh interval by skipping polls.
   * Resolves `true` when the gate was read.
   */
  async poll(device) {
    const id = this.platformId(device);
    if (id === null) {
      return false;
    }
    const now = Date.now();
    const last = this.lastReads.get(id);
    if (
      last !== undefined &&
      now - last < this.getConfig().poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await this.refresh(id);
    this.lastReads.set(id, now);
    return true;
  }

  /** Send open / close / stop to a gate (CAME id). */
  async command(id, command) {
    if (!COMMANDS.includes(command)) {
      throw new Error(`Unknown command: ${command}`);
    }
    const commandId = this.getConfig()[`${command}_command`];
    logger.info(`Command ${command} -> gate ${id}`);
    await this.client.sendCommand(id, commandId);
  }

  /** Gladys `onSetValue` on the state feature. */
  async setValue(device, value) {
    const id = this.platformId(device);
    if (id === null) {
      throw new Error(`Unknown gate ${device.external_id}`);
    }
    const command = { [COVER_STATE.OPEN]: 'open', [COVER_STATE.CLOSE]: 'close' }[value] ?? 'stop';
    await this.command(id, command);
    // The gate answers asynchronously: the next poll publishes the real
    // state, we do not guess it here.
  }
}
