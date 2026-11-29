# hype-gps

**Radio-channel GPS, panic button and tracker devices for FiveM**

Players carry a GPS device, join numbered or job channels (optionally password protected), see channel members on the map, send a panic signal, and scan nearby vehicles or people. Tracker devices can be attached to vehicles or people and followed from the device. The UI is a Vue NUI in `web/`.

## Features

- **GPS device** item with a NUI: channel list, member map blips, join / leave, channel passwords (4-8 digits, owner only).
- **Job channels** that only the listed jobs can join, with on-duty checks.
- **Panic button** with a map blip for channel members.
- **Trackers** for vehicles and people. Only the installer sees them. Limit per player (`maxTrackers`), blip toggle, waypoint, rename, remove. Installing uses a progress bar; cancelling it shows no error.
- **Scan** nearby vehicles or people and keep the result for a short time.
- **Server-authoritative**: distance, job, item and rate limits are checked on the server.
- **Persistence** of trackers in the database. The SQL runs automatically.
- **Frameworks** detected automatically: ESX, Qbox and QBCore. Inventory adapters for ox_inventory, qs-inventory, codem-inventory and tgiann-inventory.

## Dependencies

- [ox_lib](https://github.com/overextended/ox_lib)
- [oxmysql](https://github.com/overextended/oxmysql)
- **OneSync** must be enabled.
- One framework: `es_extended`, `qbx_core` or `qb-core`.

## Installation

1. Put the resource in your resources folder.
2. Add the items from `INSTALL/items.md` to your inventory / framework.
3. Add to `server.cfg`, after the dependencies:

```
ensure ox_lib
ensure oxmysql
ensure <your framework>
ensure <your inventory>
ensure hype-gps
```

4. The tables are created on first start when `AutoRunSQL = true` in `config/config.lua`. To run it by hand, use `INSTALL/insert-me.sql`.

The built NUI lives in `web/build`. Rebuild it after web changes (see Tests).

> **Inventory note:** the export names used for qs-inventory, codem-inventory and tgiann-inventory were written from their public docs. Verify them against the version you run before going live.

## Configuration

Everything is in `config/config.lua`.

| Key | Meaning |
| --- | --- |
| `Items` | Item names for the GPS (`gps`), vehicle tracker and person tracker |
| `mode`, `leoJobs` | `everyone` lets any player use the device, `leo` restricts it to the jobs in `leoJobs` |
| `jobChannels` | Job-locked channels: `id`, `label`, allowed `jobs` |
| `playerTrackerJobs` | Jobs allowed to place trackers on people |
| `channelRange`, `passwordLength` | Allowed channel numbers and password length |
| `maxTrackers` | Active trackers per player |
| `Intervals` | `positions`, `itemCheck`, `persist` in milliseconds |
| `Trackers` | `installDistance`, `installDuration` |
| `Scan` | `distance`, `resultTtl` |
| `Blips` | Sprite, colour and scale for members, job members, panic, trackers and lost trackers |
| `Debug`, `AutoRunSQL` | Debug logging, automatic SQL |

Locales are in `locales/`.

## Tests

```
cd tests && pnpm install && pnpm test
cd web && pnpm install && pnpm test && pnpm build
```

`tests` runs the Lua logic tests and a syntax check of every Lua file. `pnpm build` runs `vue-tsc` and outputs to `web/build`.
