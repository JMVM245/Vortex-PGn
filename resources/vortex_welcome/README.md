# Vortex Welcome

Small standalone showcase resource by **VORTEX SCRIPTS**. It adds `/vortex`, which displays a configurable greeting in chat. The server applies its own cooldown, so changing or bypassing the client cooldown does not bypass the server check.

## Install

1. Copy `vortex_welcome` into your server's resources directory.
2. Edit `config.lua` to set your community name, greeting, and cooldown.
3. Add `ensure vortex_welcome` to `server.cfg`.

Requires the standard FiveM chat resource for chat messages. No framework or third-party dependency is required.

## Configuration

- `Config.Command`: player command without `/`.
- `Config.ServerName`: label shown in chat.
- `Config.WelcomeMessage`: greeting text.
- `Config.CooldownSeconds`: minimum interval between requests.
- `Config.ChatColor`: RGB chat color.

Author: VORTEX SCRIPTS
