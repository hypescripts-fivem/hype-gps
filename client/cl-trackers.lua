local trackerList = {}
local trackerCoords = {}
local installing = false

local function findTracker(id)
    for i, tracker in ipairs(trackerList) do
        if tracker.id == id then
            return tracker, i
        end
    end
end

local function withDistance(tracker, here)
    local coords = tracker.status == 'active' and trackerCoords[tracker.id]

    return {
        id = tracker.id,
        type = tracker.type,
        label = tracker.label,
        plate = tracker.plate,
        model = tracker.model,
        status = tracker.status,
        blip = tracker.blip,
        lastSeen = tracker.lastSeen,
        distance = coords and math.floor(#(coords - here) + 0.5) or nil,
    }
end

local function refreshTrackerBlips()
    local visible = {}

    for _, tracker in ipairs(trackerList) do
        local coords = trackerCoords[tracker.id]

        if coords and tracker.blip and tracker.status ~= 'disabled' then
            visible[#visible + 1] = { id = tracker.id, type = tracker.type, status = tracker.status, label = tracker.label, coords = coords }
        end
    end

    Blips.SetTrackers(visible)
end

function SendTrackerList(evenIfClosed)
    if not IsOpen and not evenIfClosed then return end

    local here = GetEntityCoords(PlayerPedId())
    local rows = {}

    for i, tracker in ipairs(trackerList) do
        rows[i] = withDistance(tracker, here)
    end

    SendNui('nui/trackers', rows)
end

function ReplaceTrackers(list)
    local coords = {}
    trackerList = {}

    for _, tracker in ipairs(list) do
        if type(tracker) == 'table' and type(tracker.id) == 'string' then
            trackerList[#trackerList + 1] = tracker

            if tracker.status ~= 'disabled' then
                coords[tracker.id] = trackerCoords[tracker.id]
            end
        end
    end

    trackerCoords = coords
    refreshTrackerBlips()
end

local function vehicleName(vehicle)
    local model = GetDisplayNameFromVehicleModel(GetEntityModel(vehicle))
    local label = GetLabelText(model)

    return (label ~= 'NULL' and label ~= '') and label or model
end

local function closestNetworkedVehicle(distance)
    local vehicle = lib.getClosestVehicle(GetEntityCoords(PlayerPedId()), distance, false)

    if vehicle and NetworkGetEntityIsNetworked(vehicle) then
        return vehicle
    end
end

local function playInstallProgress()
    local duration = Config.Trackers.installDuration
    if not duration or duration <= 0 then return true end

    SetNuiFocus(false, false)

    local ok, finished = pcall(lib.progressBar, {
        duration = duration,
        label = locale('progress_install_tracker'),
        canCancel = true,
        disable = { move = true, car = true, combat = true },
    })

    if IsOpen then
        SetNuiFocus(true, true)
    end

    return ok and finished == true
end

RegisterNetEvent('hype-gps:client:trackers', function(list)
    if type(list) ~= 'table' then return end

    ReplaceTrackers(list)
    SendTrackerList(true)
end)

RegisterNetEvent('hype-gps:client:tracker', function(tracker)
    if type(tracker) ~= 'table' or type(tracker.id) ~= 'string' then return end

    local _, index = findTracker(tracker.id)
    trackerList[index or #trackerList + 1] = tracker

    if tracker.status == 'disabled' then
        trackerCoords[tracker.id] = nil
    end

    refreshTrackerBlips()
    SendNui('nui/tracker', withDistance(tracker, GetEntityCoords(PlayerPedId())))
end)

RegisterNetEvent('hype-gps:client:tracker-positions', function(rows)
    if type(rows) ~= 'table' then return end

    for _, row in ipairs(rows) do
        local tracker = findTracker(row.id)

        if tracker then
            tracker.status = row.status
            tracker.lastSeen = row.lastSeen
            trackerCoords[tracker.id] = row.x and vec3(row.x, row.y, row.z) or nil
        end
    end

    refreshTrackerBlips()
    SendTrackerList()
end)

RegisterNetEvent('hype-gps:client:access-lost', function()
    if #trackerList > 0 then
        SendNui('nui/trackers', {})
    end

    trackerList = {}
    trackerCoords = {}
    Blips.SetTrackers({})
end)

RegisterNUICallback('trackers:install', function(data, cb)
    local kind = type(data) == 'table' and data.type
    if kind ~= 'vehicle' and kind ~= 'player' then return cb({ success = false, error = 'no_target' }) end
    if installing then return cb({ success = false, error = 'rate_limited' }) end

    local distance = Config.Trackers.installDistance
    local request = { type = kind }

    if kind == 'vehicle' then
        local vehicle = closestNetworkedVehicle(distance)
        if not vehicle then return cb({ success = false, error = 'no_target' }) end

        request.netId = NetworkGetNetworkIdFromEntity(vehicle)
        request.model = vehicleName(vehicle)
    else
        local player = lib.getClosestPlayer(GetEntityCoords(PlayerPedId()), distance, false)
        if not player then return cb({ success = false, error = 'no_target' }) end

        request.serverId = GetPlayerServerId(player)
    end

    installing = true

    if not playInstallProgress() then
        installing = false
        return cb({ success = false })
    end

    local result = CallServer('trackers:install', request)
    installing = false
    cb(result)
end)

RegisterNUICallback('scan:vehicle', function(_, cb)
    local vehicle = closestNetworkedVehicle(Config.Scan.distance)
    if not vehicle then return cb({ success = false, error = 'no_vehicle' }) end

    cb(CallServer('scan:vehicle', {
        netId = NetworkGetNetworkIdFromEntity(vehicle),
        model = vehicleName(vehicle),
    }))
end)

RegisterNUICallback('trackers:waypoint', function(data, cb)
    local tracker = type(data) == 'table' and findTracker(data.id)
    if not tracker then return cb({ success = false, error = 'not_found' }) end

    local coords = trackerCoords[tracker.id]
    if tracker.status ~= 'active' or not coords then return cb({ success = false, error = 'no_signal' }) end

    SetNewWaypoint(coords.x, coords.y)
    cb({ success = true })
end)
