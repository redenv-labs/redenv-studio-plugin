# Changelog

All notable changes to this project will be documented in this file.

## [1.1.0] - 2026-01-26

### Features

- **Secret Reference Autocomplete**: Added intelligent autocomplete for secret references in the value editor. Type `$` to trigger a popup listing available secrets.
- **Strict Validation**: Typing references manually (e.g. `${KEY}`) is now strictly validated.
- **Reference Awareness**: The editor now understands when the cursor is inside a reference block `${...}` and provides suggestions accordingly.
- **Resolved Value View**: The Data Browser table now displays the _resolved_ value of secrets (e.g., `12345`) instead of the raw reference string (e.g., `${API_KEY}`).
- **Visual Reference Indicators**: Added a "link" icon indicator in the Data Browser for secrets that reference other values, making dependencies instantly visible.

## [1.0.1] - 2026-01-17

### Changes

- Migrate to bun ws to node ws

## [1.0.0] - 2026-01-17

### Changes

- Initial release of Redenv Studio, the visual management dashboard for Redenv.
- **Data Browser**: Interactive modification of encrypted secrets across environments.
- **Environment Management**: Create, delete, and manage environments visually.
- **Access Tokens**: Service token generation and management UI.
- **Security**: Zero-knowledge encryption architecture; all operations are performed locally using your Project Encryption Key.
- **Backup & Restore**: Full project configuration backup capabilities.
- **Quick Start**: Integrated interactive guide for new users.
