# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- A CAME Connect server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-14

### Added

- First version of the CAME Connect integration, created from the Gladys JavaScript template: CAME gates, barriers and shutters through the CAME Connect cloud (sign-in, discovery, open/close/stop, state and position).
- Scene trigger `gate_state_changed`, scene actions `send_command` and `read_gate`, dashboard widget `gates_status`.
- Documentation and manifest texts in English, French, German and Spanish; cover image.

### Changed

- Gladys integration SDK checked: `0.16.1` is the latest release.

### Removed

- The template's demo devices (weather, plug, light, switch, motion sensor, camera) and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-came-connect-gates-and-automation/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-came-connect-gates-and-automation/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-came-connect-gates-and-automation/releases/tag/v1.1.0
