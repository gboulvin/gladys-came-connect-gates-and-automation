// -----------------------------------------------------------------------------
// Dashboard widget `gates_status`: the state of every gate, with open / close
// buttons. Content is declarative (see the SDK README); buttons declare their
// `params` here and the handler never trusts anything else.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { PHASES } from './came.js';

const logger = createLogger({ name: 'widgets' });

export const GATES_STATUS_WIDGET = 'gates_status';

// The widget content has a size budget: show the first gates only.
const MAX_GATES = 4;

const STATES = {
  [PHASES.OPEN]: {
    label: { en: 'Open', fr: 'Ouvert', de: 'Offen', es: 'Abierto' },
    color: WIDGET_COLORS.WARNING,
  },
  [PHASES.CLOSED]: {
    label: { en: 'Closed', fr: 'Fermé', de: 'Geschlossen', es: 'Cerrado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [PHASES.OPENING]: {
    label: { en: 'Opening', fr: 'Ouverture', de: 'Öffnet', es: 'Abriendo' },
    color: WIDGET_COLORS.INFO,
  },
  [PHASES.CLOSING]: {
    label: { en: 'Closing', fr: 'Fermeture', de: 'Schließt', es: 'Cerrando' },
    color: WIDGET_COLORS.INFO,
  },
  [PHASES.STOPPED]: {
    label: { en: 'Stopped', fr: 'Arrêté', de: 'Gestoppt', es: 'Detenido' },
    color: WIDGET_COLORS.NEUTRAL,
  },
};

const UNKNOWN = {
  label: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
  color: WIDGET_COLORS.NEUTRAL,
};
const OFFLINE = {
  label: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
  color: WIDGET_COLORS.DANGER,
};

const BUTTONS = {
  open: { en: 'Open', fr: 'Ouvrir', de: 'Öffnen', es: 'Abrir' },
  close: { en: 'Close', fr: 'Fermer', de: 'Schließen', es: 'Cerrar' },
};

function describe(gate) {
  const state = gate.error ? OFFLINE : (STATES[gate.phase] ?? UNKNOWN);
  const position = Number.isFinite(gate.position) ? ` (${gate.position} %)` : '';
  return {
    color: state.color,
    value: gate.error ? state.label : withPosition(state.label, position),
  };
}

function withPosition(label, position) {
  return Object.fromEntries(Object.entries(label).map(([lang, text]) => [lang, text + position]));
}

export const WIDGETS = {
  [GATES_STATUS_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${GATES_STATUS_WIDGET}`);
      const gates = [...service.gates.values()].slice(0, MAX_GATES);
      if (gates.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'No gate yet: scan for devices in the integration.',
                fr: "Aucun portail : lancez la recherche d'appareils de l'intégration.",
                de: 'Noch kein Tor: Geräte in der Integration suchen.',
                es: 'Aún no hay puertas: busque dispositivos en la integración.',
              },
            },
          ],
        };
      }
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'status',
            items: gates.map((gate) => ({
              label: gate.name,
              icon: 'lock',
              ...describe(gate),
            })),
          },
          ...gates.flatMap((gate) =>
            ['open', 'close'].map((command) => ({
              type: 'button',
              label: Object.fromEntries(
                Object.entries(BUTTONS[command]).map(([lang, text]) => [
                  lang,
                  `${text} ${gate.name}`,
                ]),
              ),
              icon: command === 'open' ? 'unlock' : 'lock',
              style: 'secondary',
              // Action keys must be unique in a content: the gate id is part of it.
              action: { key: `${command}_${gate.id}`, params: { gate: gate.id } },
            })),
          ),
        ],
      };
    },

    async action(service, { actionKey, params }) {
      logger.info(`onWidgetAction <- ${GATES_STATUS_WIDGET}.${actionKey}`);
      const [, command, gateId] = /^(open|close)_(.+)$/.exec(actionKey) ?? [];
      if (!command || String(params?.gate) !== gateId || !service.get(gateId)) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await service.command(gateId, command);
      return {
        en: 'Command sent.',
        fr: 'Commande envoyée.',
        de: 'Befehl gesendet.',
        es: 'Comando enviado.',
      };
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
