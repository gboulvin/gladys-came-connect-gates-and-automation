# CAME Connect

CAME gates, barriers and motorized shutters, controlled through the CAME Connect cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **CAME Connect** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Username** and **Password**: your CAME Connect account.
- **Client id** and **Client secret**: the public `clientId` and `clientSecret` values of the CAME Connect web app (they are in the JavaScript of the login page of cameconnect.net; CAME does not publish them). They are needed for the sign-in.
- **Refresh interval**: how often the gate status is read (one minute minimum).
- **Command ids** (advanced): the CAME commands sent to open, close and stop. Defaults: 2, 5 and 129. Community clients disagree on the open/close pair: if your gate does the opposite, swap them.

Save, then press **Test the connection**. The integration uses the cloud only: it needs Internet and CAME's servers. It is unofficial and relies on the undocumented API of the CAME Connect web app, which CAME can change at any time. It works in every country.

## Usage

Open the **Discovery** tab and add your gates. Each gate has a **Gate** feature (open, close, stop) and a read-only **Position** (0 to 100 %). The state is read every poll interval. CAME only reports real-time changes while the gate is moving.

## Scenes and dashboards

- **Trigger "Gate state changed"**: fired when a gate becomes open, closed, opening, closing or stopped. Filter on the gate and the new state. Variables: `state`, `position`.
- **Action "Open, close or stop a gate"**: sends a command. Output: `sent`.
- **Action "Read a gate state"**: reads the gate now. Outputs: `state`, `position`.
- **Widget "Gates"**: the state of each gate (up to four) with open and close buttons.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-came-connect-gates-and-automation/issues).
