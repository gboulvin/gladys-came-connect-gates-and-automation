# CAME Connect

CAME-Tore, Schranken und motorisierte Rollläden, gesteuert über die CAME-Connect-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen.
2. Suchen Sie **CAME Connect** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und füllen Sie aus:

- **Benutzername** und **Passwort**: Ihr CAME-Connect-Konto.
- **Client-ID** und **Client-Secret**: die öffentlichen Werte `clientId` und `clientSecret` der CAME-Connect-Web-App (sie stehen im JavaScript der Anmeldeseite von cameconnect.net; CAME veröffentlicht sie nicht). Sie werden für die Anmeldung benötigt.
- **Aktualisierungsintervall**: wie oft der Torstatus gelesen wird (mindestens eine Minute).
- **Befehls-IDs** (erweitert): die CAME-Befehle zum Öffnen, Schließen und Stoppen. Standard: 2, 5 und 129. Community-Clients sind sich beim Paar Öffnen/Schließen uneinig: Fährt Ihr Tor verkehrt herum, tauschen Sie sie.

Speichern Sie und klicken Sie auf **Verbindung testen**. Die Integration nutzt nur die Cloud: Internet und die CAME-Server sind nötig. Sie ist inoffiziell und beruht auf der undokumentierten API der CAME-Connect-Web-App, die CAME jederzeit ändern kann. Sie funktioniert in allen Ländern.

## Verwendung

Öffnen Sie den Reiter **Erkennung** und fügen Sie Ihre Tore hinzu. Jedes Tor hat eine Funktion **Tor** (öffnen, schließen, stoppen) und eine schreibgeschützte **Position** (0 bis 100 %). Der Status wird bei jedem Abfrageintervall gelesen. CAME meldet Änderungen in Echtzeit nur, solange sich das Tor bewegt.

## Szenen und Dashboards

- **Auslöser „Torstatus geändert“**: wird ausgelöst, wenn ein Tor offen, geschlossen, öffnend, schließend oder gestoppt ist. Filter: Tor und neuer Status. Variablen: `state`, `position`.
- **Aktion „Tor öffnen, schließen oder stoppen“**: sendet einen Befehl. Ausgabe: `sent`.
- **Aktion „Torstatus lesen“**: liest das Tor sofort. Ausgaben: `state`, `position`.
- **Widget „Tore“**: der Status jedes Tors (höchstens vier) mit Schaltflächen zum Öffnen und Schließen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-came-connect-gates-and-automation/issues).
