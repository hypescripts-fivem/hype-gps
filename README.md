<div align="center">

<img src="tebex/thumbnail-1920x1080.png" alt="hype-gps" width="100%">

# hype-gps

**Handheld GPS device for FiveM**

Radio-style channels with live member blips, a panic button, and vehicle and person trackers
that are saved in the database. Everything runs from one item, checked on the server.

![FiveM](https://img.shields.io/badge/FiveM-cerulean-f40552?style=flat-square)
![Lua](https://img.shields.io/badge/Lua-5.4-2c2d72?style=flat-square&logo=lua)
![Frameworks](https://img.shields.io/badge/ESX%20·%20QB%20·%20QBX-auto%20detected-3b82f6?style=flat-square)
![Version](https://img.shields.io/badge/version-1.0.0-22c55e?style=flat-square)
![License](https://img.shields.io/badge/license-GPL--3.0-eab308?style=flat-square)

[Features](#features) · [Screenshots](#screenshots) · [Installation](#installation) · [Configuration](#configuration) · [Controls](#controls) · [Developers](#developers)

</div>

---

## Support

This project is free and will stay that way. If it saved you some time and you'd like to say thanks, you can buy me a coffee. Most of what comes in is passed on to stray animals, children fighting cancer and women affected by violence, so even a small coffee goes a long way.

<a href="https://buymeacoffee.com/vezironidev"><img src=".github/assets/bmc-button.svg" alt="Buy me a coffee" height="48"></a>

## Features

| | |
| --- | --- |
| **GPS device** | Using the `gps` item opens the device. Channel, Trackers, Scan and Settings tabs, with dark and light themes. |
| **Channels** | Join any channel number in the configured range (1-999 by default). Members see each other on the map with their distance in the member list, and can set a waypoint to any member. |
| **Channel owner** | The player who opens a channel owns it, can set a 4-8 digit password and kick members. When the owner leaves, the next member who joined takes over. |
| **Job channels** | Fixed channels for the jobs you list, e.g. LSPD and EMS. No owner, no password, on duty only. Members who go off duty are removed. |
| **Panic button** | Hold to send a panic signal to the channel, hold again to cancel. The member's blip turns red and flashes (by default), an optional alarm tone plays, and a short alert card appears even when the device is closed. |
| **Smart blips** | Member blips change for vehicles, motorcycles, helicopters and boats, for on-duty job members, and for emergency vehicles with the siren on. Every style is set in the config. |
| **Vehicle trackers** | Attach a tracker to the nearest vehicle. It follows the plate, shows its position and distance, and turns *lost* with the last known position when the vehicle is gone. |
| **Person trackers** | Allowed jobs can place an electronic tag on a nearby person while on duty. It follows the character until removed. |
| **Tracker control** | Only the installer sees their trackers. Toggle the blip, set a waypoint, rename or remove. A per-character limit applies, removed trackers don't count. |
| **Scan** | Sweep a nearby vehicle for active GPS trackers and remove them. The owner gets a notification. |
| **Callsign** | Set a callsign (up to 10 characters) that is shown next to your name in the channel and on blips. |
| **Server-authoritative** | Distance, job, duty, item and rate limits are checked on the server. Losing the item removes you from your channel and pauses tracker updates. |
| **Persistence** | Trackers and their last position are stored in the database. The table is created automatically. |

## Screenshots

<table>
  <tr>
    <td width="25%"><img src="tebex/screenshots/04-channel.png" alt="Channel" width="100%"></td>
    <td width="25%"><img src="tebex/screenshots/01-channel-panic.png" alt="Panic alert" width="100%"></td>
    <td width="25%"><img src="tebex/screenshots/02-trackers.png" alt="Trackers" width="100%"></td>
    <td width="25%"><img src="tebex/screenshots/03-scan.png" alt="Scan" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub>Job channel with members and distances</sub></td>
    <td align="center"><sub>Panic alert from a channel member</sub></td>
    <td align="center"><sub>Vehicle and person trackers</sub></td>
    <td align="center"><sub>Scan a vehicle for trackers</sub></td>
  </tr>
</table>

## Requirements

| Type | Supported | Notes |
| --- | --- | --- |
| Required | [`ox_lib`](https://github.com/overextended/ox_lib/releases/latest), [`oxmysql`](https://github.com/overextended/oxmysql/releases/latest) | |
| Server | OneSync | Must be enabled |
| Framework | `qbx_core`, `qb-core`, `es_extended` | Detected automatically |
| Inventory | `ox_inventory`, `qs-inventory`, `codem-inventory`, `tgiann-inventory` | Falls back to the framework inventory |
| Notifications | `okokNotify`, `ps-ui`, `ox_lib` | Picked automatically, in that order |

> [!NOTE]
> The export names used for `qs-inventory`, `codem-inventory` and `tgiann-inventory` were written from their public docs.
> Check them against the version you run before going live. The adapter is open in [`modules/inventory/sv-main.lua`](modules/inventory/sv-main.lua).

> [!NOTE]
> ESX has no duty system, so on ESX every player counts as on duty for job channels and person trackers.

## Installation

**1. Download** or clone this repository and place it in your `resources` folder.

**2. Start it** in `server.cfg`, after its dependencies:

```cfg
ensure ox_lib
ensure oxmysql
ensure qbx_core          # or qb-core / es_extended
ensure ox_inventory      # or your inventory
ensure hype-gps
```

**3. Add the items** for your inventory (only one of them). The names must match `Items` in the config. `gps` opens the device, the two tracker items are used up when a tracker is placed:

<details>
<summary><b>ox_inventory</b></summary>

Add to `ox_inventory/data/items.lua`:

```lua
['gps'] = {
    label = 'GPS Device',
    weight = 300,
    stack = false,
    close = true,
    description = 'A handheld GPS device for channels, panic signals and trackers.',
},
['gps_tracker'] = {
    label = 'Vehicle GPS Tracker',
    weight = 150,
    stack = true,
    close = true,
    description = 'A small hidden tracker for vehicles.',
},
['gps_tracker_person'] = {
    label = 'Personal GPS Tracker',
    weight = 100,
    stack = true,
    close = true,
    description = 'A small hidden tracker for people.',
},
```

</details>

<details>
<summary><b>qb-core / qbx_core</b> (without ox_inventory)</summary>

Add to `qb-core/shared/items.lua`:

```lua
gps = { name = 'gps', label = 'GPS Device', weight = 300, type = 'item', image = 'gps.png', unique = true, useable = true, shouldClose = true, description = 'A handheld GPS device for channels, panic signals and trackers.' },
gps_tracker = { name = 'gps_tracker', label = 'Vehicle GPS Tracker', weight = 150, type = 'item', image = 'gps_tracker.png', unique = false, useable = false, shouldClose = true, description = 'A small hidden tracker for vehicles.' },
gps_tracker_person = { name = 'gps_tracker_person', label = 'Personal GPS Tracker', weight = 100, type = 'item', image = 'gps_tracker_person.png', unique = false, useable = false, shouldClose = true, description = 'A small hidden tracker for people.' },
```

</details>

<details>
<summary><b>es_extended</b></summary>

Run on your database:

```sql
INSERT INTO `items` (`name`, `label`, `weight`) VALUES
    ('gps', 'GPS Device', 1),
    ('gps_tracker', 'Vehicle GPS Tracker', 1),
    ('gps_tracker_person', 'Personal GPS Tracker', 1);
```

</details>

No item images are included. Add `gps.png`, `gps_tracker.png` and `gps_tracker_person.png` to your inventory's image folder if you want them. The same definitions are in [`INSTALL/items.md`](INSTALL/items.md).

**4. Database.** The `hype_gps_trackers` table is created on start from [`INSTALL/insert-me.sql`](INSTALL/insert-me.sql) while `AutoRunSQL = true`. You can also run that file yourself.

**5. Configure** `config/config.lua`: at least `mode`, `jobChannels` and `playerTrackerJobs` (see below).

**6. Set the language** (`en`, `tr`, `de`, `es`, `fr`, `pt`, `ar`, `zh`, `hi` and `bn` included, add more in `locales/`):

```cfg
setr ox:locale "en"
```

## Configuration

Everything lives in [`config/config.lua`](config/config.lua). The most important options:

| Option | Description |
| --- | --- |
| `Items` | Item names for the GPS device, the vehicle tracker and the person tracker (the two trackers can be the same item) |
| `mode` / `leoJobs` | `"everyone"` lets any player use the device, `"leo"` limits it to the jobs in `leoJobs` |
| `jobChannels` | Fixed job channels: `id`, `label` and the allowed `jobs` |
| `playerTrackerJobs` | Jobs that can place trackers on people |
| `channelRange` / `passwordLength` | Allowed channel numbers and password length |
| `maxTrackers` | Active trackers per character |
| `Intervals` | `positions`, `itemCheck` and `persist` in milliseconds |
| `Trackers` | `installDistance` and `installDuration` (progress bar, `0` installs instantly) |
| `Scan` | Scan `distance` and `resultTtl`, how long a scan result can be used to remove a tracker |
| `Blips` | Sprite, colour, scale and more for members, jobs, vehicle types, panic, trackers and lost trackers |
| `Debug` / `AutoRunSQL` | Debug logging and automatic table creation |

Mistakes in `jobChannels`, `passwordLength` and `maxTrackers` are printed to the server console on start.

<details>
<summary><b>Example: job channels and blips</b></summary>

```lua
mode = 'everyone', -- 'everyone' or 'leo' (only leoJobs can open the device)
leoJobs = { 'police', 'sheriff' },

jobChannels = {
    { id = 1, label = 'LSPD', jobs = { 'police', 'sheriff' } },
    { id = 2, label = 'EMS', jobs = { 'ambulance' } },
},

Blips = {
    member = { sprite = 1, color = 5, scale = 0.8 },
    jobs = {
        police = { name = ' [LSPD]', sprite = 373, color = 54, scale = 0.5 },
    },
    panic = { color = 1, flash = true },   -- applied on top of the member's style
    -- ...
},
```

Every blip style also takes `enabled`, `alpha`, `shortRange`, `display`, `category`, `priority` and `flash`. The full list and the order in which member styles are picked are documented in the config.

</details>

## Controls

The device has no command or keybind, it opens when the `gps` item is used.

| Key | Action |
| --- | --- |
| Use the `gps` item | Open the device |
| Hold *Hold for PANIC* | Send a panic signal, hold again to cancel |
| <kbd>ESC</kbd> | Close the device (not while typing in a field) |

## Developers

hype-gps has no exports. The framework, inventory and notification bridges are open so you can adapt them to your server:

| Path | Description |
| --- | --- |
| [`frameworks/main.lua`](frameworks/main.lua) | Framework detection |
| `frameworks/<name>/sv-main.lua` | Player, identifier, name, job, items and usable item for each framework |
| [`modules/inventory/sv-main.lua`](modules/inventory/sv-main.lua) | Item count and removal per inventory |
| `modules/notify/` | Client and server notifications |

A framework bridge tells the script about character changes with these server events:

| Event | Side | Description |
| --- | --- | --- |
| `hype-gps:server:player-loaded` | server | A character was loaded |
| `hype-gps:server:player-unloaded` | server | A character logged out, leaves its channel |
| `hype-gps:server:job-changed` | server | Job or duty changed, job channel access is checked again |

```lua
-- Server: a custom framework bridge firing the hype-gps events
AddEventHandler('myframework:characterLoaded', function(src)
    TriggerEvent('hype-gps:server:player-loaded', src)
end)

AddEventHandler('myframework:jobUpdated', function(src)
    TriggerEvent('hype-gps:server:job-changed', src)
end)
```

<details>
<summary><b>Building the UI</b></summary>

The interface ships prebuilt in `web/build`. To modify it, edit the Vue source in `web/` and rebuild:

```bash
cd web
pnpm install
pnpm build
```

`pnpm test` runs the UI tests.

</details>

## License

Free and open source, released under the [GNU General Public License v3.0](LICENSE).

<div align="center">
<sub>Made by <b>HypeScripts</b></sub>
</div>
