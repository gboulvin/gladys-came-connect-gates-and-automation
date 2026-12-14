// -----------------------------------------------------------------------------
// Entry point: wires the SDK to the CAME client and the gate service.
// Handlers are registered BEFORE connect(). The SDK reads GLADYS_HOST_API_URL,
// GLADYS_INTEGRATION_TOKEN and GLADYS_INTEGRATION_SELECTOR by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { CameClient } from './src/came.js';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { GateService } from './src/gates.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

let config = normalizeConfig();
const getConfig = () => config;
const client = new CameClient(getConfig);
const service = new GateService(gladys, client, getConfig);

async function publishGates() {
  if (!hasCredentials(config)) {
    return;
  }
  await gladys.publishDiscoveredDevices(await service.discover());
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the gates');
  await publishGates();
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await service.setValue(device, value);
});

gladys.onPoll(async (device) => {
  if (!(await service.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler({ client, getConfig }));
}

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, { fields }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, () => widget.get(service));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(key, (actionKey, params) =>
      widget.action(service, { actionKey, params }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // New credentials: the old token is worthless.
  client.reset();
  await publishGates().catch((err) => logger.error('Discovery failed', err.message));
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    if (!hasCredentials(config)) {
      await gladys.setConnectionStatus(false, {
        en: 'Enter your CAME Connect credentials in the configuration.',
        fr: 'Renseignez vos identifiants CAME Connect dans la configuration.',
        de: 'Geben Sie Ihre CAME-Connect-Zugangsdaten in der Konfiguration ein.',
        es: 'Introduzca sus credenciales de CAME Connect en la configuración.',
      });
      return;
    }
    await publishGates();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log more than the message: a request error must not leak secrets.
    logger.error('Post-connection initialization failed', err.message);
    await gladys
      .setConnectionStatus(false, {
        en: 'Could not reach CAME Connect, check the credentials and the logs.',
        fr: 'CAME Connect est injoignable, vérifiez les identifiants et les logs.',
        de: 'CAME Connect nicht erreichbar, prüfen Sie Zugangsdaten und Logs.',
        es: 'No se puede acceder a CAME Connect, revise credenciales y registros.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the CAME Connect integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
