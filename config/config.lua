return {
    Debug = false,
    AutoRunSQL = true, -- creates the tracker table on start

    Items = {
        gps = 'gps',
        vehicleTracker = 'gps_tracker',
        personTracker = 'gps_tracker_person', -- can be the same item as vehicleTracker
    },

    mode = 'everyone', -- 'everyone' or 'leo' (only leoJobs can open the device)
    leoJobs = { 'police', 'sheriff' },

    -- Fixed channels for jobs: no owner, no password, on duty only
    jobChannels = {
        { id = 1, label = 'LSPD', jobs = { 'police', 'sheriff' } },
        { id = 2, label = 'EMS', jobs = { 'ambulance' } },
    },

    playerTrackerJobs = { 'police' }, -- who can put a tracker on a person
    channelRange = { 1, 999 },
    passwordLength = { 4, 8 },
    maxTrackers = 5, -- per character, removed trackers don't count

    Intervals = {
        positions = 2000, -- ms between map updates
        itemCheck = 5000, -- ms between checks that the player still has the device
        persist = 60000, -- ms between saving the position of a moving tracker
    },

    Trackers = {
        installDistance = 3.0,
        installDuration = 3000, -- progress bar in ms, 0 to install instantly
    },

    Scan = {
        distance = 5.0,
        resultTtl = 60000, -- ms a scan result stays valid for disabling
    },

    --[[
        Every blip style takes:
          enabled     false hides this kind of blip entirely (default true)
          sprite      https://docs.fivem.net/docs/game-references/blips/
          color       blip colour id (same page)
          scale       size, 0.8 is a normal blip
          alpha       0-255 transparency (default 255)
          shortRange  true = only shown on the minimap when nearby (default false)
          display     2 = map + minimap, 3 = map only, 5 = minimap only (optional)
          category    legend group, e.g. 7 = "Other Players" (optional)
          priority    draw order, higher is drawn on top (optional)
          flash       true = blinks (default false)
        Channel member blips are picked in this order:
          in a vehicle with a job from `jobs` -> emergencyHelicopter (air) / emergencySiren (siren on) / emergencyVehicle
          in a vehicle                        -> helicopter (helis + planes) / motorcycle / boat / vehicle
          on foot with a job from `jobs`      -> that job's style
          on foot                             -> member
        Jobs only count while on duty. A job's `name` is added after the member's name in every state.
        `panic` is applied on top of the member's style and `lost` on top of the tracker styles,
        so any field set there wins (e.g. a different sprite while panicking).
    ]]
    Blips = {
        member = { sprite = 1, color = 5, scale = 0.8 },

        jobs = {
            police = { name = ' [LSPD]', sprite = 373, color = 54, scale = 0.5 },
            ambulance = { name = ' [EMS]', sprite = 373, color = 1, scale = 0.5 },
            fire = { name = ' [LSFD]', sprite = 373, color = 1, scale = 0.5 },
            sheriff = { name = ' [LSSD]', sprite = 373, color = 5, scale = 0.5 },
        },

        emergencyVehicle = { sprite = 373, color = 1, scale = 0.8 },
        emergencySiren = { sprite = 42, color = 0, scale = 0.7 },
        emergencyHelicopter = { sprite = 15, color = 0, scale = 0.7 },

        vehicle = { sprite = 225, color = 3, scale = 0.8 },
        motorcycle = { sprite = 226, color = 4, scale = 0.7 },
        helicopter = { sprite = 353, color = 5, scale = 0.7 },
        boat = { sprite = 427, color = 5, scale = 0.7 },

        panic = { color = 1, flash = true },

        vehicleTracker = { sprite = 225, color = 1, scale = 0.8 },
        personTracker = { sprite = 480, color = 5, scale = 0.8 },
        lost = { color = 4 },
    },
}
