# Items

Three items. Names must match `Config.Items` (defaults below). `gps` opens the device, the two tracker items are used up when a tracker is placed.

## ox_inventory — `ox_inventory/data/items.lua`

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

## qb-core / qbx (without ox_inventory) — `qb-core/shared/items.lua`

```lua
gps = { name = 'gps', label = 'GPS Device', weight = 300, type = 'item', image = 'gps.png', unique = true, useable = true, shouldClose = true, description = 'A handheld GPS device for channels, panic signals and trackers.' },
gps_tracker = { name = 'gps_tracker', label = 'Vehicle GPS Tracker', weight = 150, type = 'item', image = 'gps_tracker.png', unique = false, useable = false, shouldClose = true, description = 'A small hidden tracker for vehicles.' },
gps_tracker_person = { name = 'gps_tracker_person', label = 'Personal GPS Tracker', weight = 100, type = 'item', image = 'gps_tracker_person.png', unique = false, useable = false, shouldClose = true, description = 'A small hidden tracker for people.' },
```

## ESX

```sql
INSERT INTO `items` (`name`, `label`, `weight`) VALUES
    ('gps', 'GPS Device', 1),
    ('gps_tracker', 'Vehicle GPS Tracker', 1),
    ('gps_tracker_person', 'Personal GPS Tracker', 1);
```

Add images named `gps.png`, `gps_tracker.png` and `gps_tracker_person.png` to your inventory's image folder if you want them.
