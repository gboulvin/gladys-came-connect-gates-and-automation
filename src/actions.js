// Manifest `actions` (buttons of the Configuration screen), keyed by `key`.

import { hasCredentials } from './config.js';

export const ACTIONS = {
  // Log in to the CAME cloud and count the gates found.
  async test_connection({ client, getConfig }) {
    if (!hasCredentials(getConfig())) {
      return {
        en: 'Fill in the four credential fields and save first.',
        fr: "Renseignez d'abord les quatre champs d'identifiants et enregistrez.",
        de: 'Füllen Sie zuerst die vier Zugangsfelder aus und speichern Sie.',
        es: 'Rellene primero los cuatro campos de acceso y guarde.',
      };
    }
    client.reset();
    try {
      const devices = await client.listDevices();
      return {
        en: `Connected to CAME Connect: ${devices.length} device(s) found.`,
        fr: `Connecté à CAME Connect : ${devices.length} appareil(s) trouvé(s).`,
        de: `Mit CAME Connect verbunden: ${devices.length} Gerät(e) gefunden.`,
        es: `Conectado a CAME Connect: ${devices.length} dispositivo(s) encontrado(s).`,
      };
    } catch (err) {
      // The message holds the HTTP status only, never a secret.
      return {
        en: `Connection failed: ${err.message}`,
        fr: `Échec de la connexion : ${err.message}`,
        de: `Verbindung fehlgeschlagen: ${err.message}`,
        es: `Error de conexión: ${err.message}`,
      };
    }
  },
};
