local Queries = {
    GetTrackers = [[
        SELECT `id`, `owner`, `type`, `label`, `plate`, `model`, `target`, `status`, `blip`,
            `last_x`, `last_y`, `last_z`, UNIX_TIMESTAMP(`last_seen`) AS `last_seen`
        FROM `hype_gps_trackers`
    ]],
    InsertTracker = [[
        INSERT INTO `hype_gps_trackers`
            (`owner`, `type`, `label`, `plate`, `model`, `target`, `status`, `blip`, `last_x`, `last_y`, `last_z`, `last_seen`)
        VALUES (?, ?, ?, ?, ?, ?, 'active', 1, ?, ?, ?, FROM_UNIXTIME(?))
    ]],
    DeleteTracker = 'DELETE FROM `hype_gps_trackers` WHERE `id` = ?',
    UpdateLabel = 'UPDATE `hype_gps_trackers` SET `label` = ? WHERE `id` = ?',
    UpdateBlip = 'UPDATE `hype_gps_trackers` SET `blip` = ? WHERE `id` = ?',
    UpdateStatus = 'UPDATE `hype_gps_trackers` SET `status` = ? WHERE `id` = ?',
    UpdateState = [[
        UPDATE `hype_gps_trackers`
        SET `status` = ?, `last_x` = ?, `last_y` = ?, `last_z` = ?, `last_seen` = FROM_UNIXTIME(?)
        WHERE `id` = ?
    ]],
}

local installing = {}
local scans = {}

TrackerStore = {
    loaded = false,
    byId = {},
    byOwner = {},
}

local function toSeconds(ms)
    return ms and math.floor(ms / 1000)
end

local function sortedById(records)
    local list = {}

    for _, rec in pairs(records) do
        list[#list + 1] = rec
    end

    table.sort(list, function(a, b) return a.id < b.id end)
    return list
end

local function signalKey(rec)
    return ('%s|%.0f|%.0f|%.0f|%.0f'):format(rec.status, rec.x or 0, rec.y or 0, rec.z or 0, (rec.lastSeen or 0) // 60000)
end

function TrackerStore:Add(rec)
    self.byId[rec.id] = rec
    self.byOwner[rec.owner] = self.byOwner[rec.owner] or {}
    self.byOwner[rec.owner][rec.id] = rec
end

function TrackerStore:Remove(rec)
    self.byId[rec.id] = nil

    local owned = self.byOwner[rec.owner]
    if not owned then return end

    owned[rec.id] = nil

    if not next(owned) then
        self.byOwner[rec.owner] = nil
    end
end

function TrackerStore:Load()
    local rows = MySQL.query.await(Queries.GetTrackers)
    if type(rows) ~= 'table' then error('tracker query returned no result') end

    self.byId, self.byOwner = {}, {}

    for _, row in ipairs(rows) do
        local rec = Trackers.FromRow(row)
        rec.id = tonumber(rec.id)
        rec.sentKey = signalKey(rec)
        rec.savedAt = os.time() * 1000
        self:Add(rec)
    end

    self.loaded = true
    Debug('loaded %d tracker(s)', #rows)
end

function TrackerStore:Start()
    while true do
        local ok, err = pcall(self.Load, self)
        if ok then return end

        print(('^1[hype-gps] Loading trackers failed, retrying in 10 s: %s^0'):format(err))
        Wait(10000)
    end
end

function TrackerStore:ForOwner(citizenid)
    local owned = citizenid and self.byOwner[citizenid]
    return owned and sortedById(owned) or {}
end

function TrackerStore:WebList(citizenid)
    local list = {}

    for i, rec in ipairs(self:ForOwner(citizenid)) do
        list[i] = Trackers.ToWeb(rec)
    end

    return list
end

function TrackerStore:ResendPositions(citizenid)
    for _, rec in pairs(self.byOwner[citizenid] or {}) do
        rec.sentKey = nil
    end
end

function TrackerStore:HasLive(citizenid)
    for _, rec in pairs(self.byOwner[citizenid] or {}) do
        if rec.status ~= 'disabled' then
            return true
        end
    end

    return false
end

local function sourceOf(citizenid)
    for src, cid in pairs(Citizens) do
        if cid == citizenid then
            return src
        end
    end
end

local function pushTracker(src, rec)
    TriggerClientEvent('hype-gps:client:tracker', src, Trackers.ToWeb(rec))
end

local function vehiclePositions()
    local positions = {}

    for _, vehicle in ipairs(GetAllVehicles()) do
        local plate = Access.NormalizePlate(GetVehicleNumberPlateText(vehicle))

        if plate ~= '' then
            local coords = GetEntityCoords(vehicle)
            positions[plate] = { x = coords.x, y = coords.y, z = coords.z }
        end
    end

    return positions
end

local function playerPositions()
    local positions = {}

    for src, citizenid in pairs(Citizens) do
        local ped = GetPlayerPed(src)

        if ped ~= 0 then
            local coords = GetEntityCoords(ped)
            positions[citizenid] = { x = coords.x, y = coords.y, z = coords.z }
        end
    end

    return positions
end

local function saveStates(writes)
    if #writes == 0 then return end

    MySQL.transaction(writes, function(ok)
        if ok == false then
            print(('^1[hype-gps] Saving %d tracker state(s) failed^0'):format(#writes))
        end
    end)
end

function TrackerStore:Tick(now)
    local owners = {}
    local needsVehicles, needsPlayers = false, false

    for src, hasAccess in pairs(HasAccess) do
        local owned = hasAccess and self.byOwner[Citizens[src]]

        if owned then
            owners[src] = owned

            for _, rec in pairs(owned) do
                if rec.status ~= 'disabled' then
                    needsVehicles = needsVehicles or rec.type == 'vehicle'
                    needsPlayers = needsPlayers or rec.type == 'player'
                end
            end
        end
    end

    if not next(owners) then return end

    local vehicles = needsVehicles and vehiclePositions() or {}
    local players = needsPlayers and playerPositions() or {}
    local where = {
        vehicleAt = function(plate) return vehicles[plate] end,
        playerAt = function(citizenid) return players[citizenid] end,
    }

    local writes = {}
    local saveEvery = Config.Intervals.persist

    for src, owned in pairs(owners) do
        local changed = {}

        for _, rec in pairs(owned) do
            if rec.status ~= 'disabled' then
                local statusChanged = Trackers.Resolve(rec, where, now)
                local key = signalKey(rec)

                if key ~= rec.sentKey then
                    rec.sentKey = key
                    rec.moved = true
                    changed[#changed + 1] = {
                        id = tostring(rec.id),
                        status = rec.status,
                        x = rec.x, y = rec.y, z = rec.z,
                        lastSeen = rec.lastSeen or 0,
                    }
                end

                if statusChanged or (rec.moved and now - rec.savedAt >= saveEvery) then
                    writes[#writes + 1] = {
                        query = Queries.UpdateState,
                        values = { rec.status, rec.x, rec.y, rec.z, toSeconds(rec.lastSeen), rec.id },
                    }
                    rec.moved = false
                    rec.savedAt = now
                end
            end
        end

        if #changed > 0 then
            TriggerClientEvent('hype-gps:client:tracker-positions', src, changed)
        end
    end

    saveStates(writes)
end

local function owned(player, id)
    local rec = TrackerStore.byId[tonumber(id)]
    return rec and rec.owner == player.citizenid and rec or nil
end

local function cleanModel(model)
    if type(model) ~= 'string' then return end

    local name = model:gsub('%c', ''):match('^%s*(.-)%s*$')
    if name ~= '' and #name <= 32 and utf8.len(name) then
        return name
    end
end

local function nearbyVehicle(src, netId, reach)
    local ped = GetPlayerPed(src)
    netId = tonumber(netId)
    if ped == 0 or not netId then return end

    local vehicle = NetworkGetEntityFromNetworkId(netId)
    if vehicle == 0 or not DoesEntityExist(vehicle) or GetEntityType(vehicle) ~= 2 then return end

    local coords = GetEntityCoords(vehicle)
    if #(GetEntityCoords(ped) - coords) > reach then return end

    local plate = Access.NormalizePlate(GetVehicleNumberPlateText(vehicle))
    if plate == '' then return end

    return vehicle, plate, coords
end

local function findTarget(src, kind, data)
    local reach = Config.Trackers.installDistance + 2.0

    if kind == 'vehicle' then
        local vehicle, plate, coords = nearbyVehicle(src, data.netId, reach)
        if not vehicle then return end

        return { plate = plate, model = cleanModel(data.model) or tostring(GetEntityModel(vehicle)), coords = coords }
    end

    local target = tonumber(data.serverId)
    if not target or target == src then return end

    local ped, targetPed = GetPlayerPed(src), GetPlayerPed(target)
    local citizenid = Framework.Server.GetIdentifier(target)
    if ped == 0 or targetPed == 0 or not citizenid then return end

    local coords = GetEntityCoords(targetPed)
    if #(GetEntityCoords(ped) - coords) > reach then return end

    return { target = citizenid, name = Framework.Server.GetCharacterName(target) or tostring(target), coords = coords }
end

local function install(src, player, kind, data)
    if kind == 'player' then
        if not Access.Contains(Config.playerTrackerJobs, player.job) then
            return { success = false, error = 'not_allowed' }
        end

        if not player.onDuty then
            return { success = false, error = 'off_duty' }
        end
    end

    if Trackers.CountTowardLimit(TrackerStore:ForOwner(player.citizenid)) >= Config.maxTrackers then
        return { success = false, error = 'limit' }
    end

    local item = kind == 'vehicle' and Config.Items.vehicleTracker or Config.Items.personTracker

    if not Modules.Server.Inventory.HasItem(src, item) then
        return { success = false, error = 'no_item' }
    end

    local target = findTarget(src, kind, data)
    if not target then return { success = false, error = 'no_target' } end

    local now = os.time() * 1000
    local rec = {
        owner = player.citizenid,
        type = kind,
        label = Trackers.DefaultLabel(kind, target.plate, target.model, target.name),
        plate = target.plate,
        model = target.model,
        target = target.target,
        status = 'active',
        blip = true,
        x = target.coords.x,
        y = target.coords.y,
        z = target.coords.z,
        lastSeen = now,
        savedAt = now,
    }

    local id = MySQL.insert.await(Queries.InsertTracker, {
        rec.owner, rec.type, rec.label, rec.plate, rec.model, rec.target, rec.x, rec.y, rec.z, toSeconds(now),
    })
    if not id then return { success = false } end

    rec.id = tonumber(id)

    if not Modules.Server.Inventory.RemoveItem(src, item, 1) then
        local deleted, err = pcall(MySQL.update.await, Queries.DeleteTracker, { rec.id })

        if not deleted then
            print(('^1[hype-gps] Tracker %s has no paid item and could not be deleted (%s). Remove it from hype_gps_trackers.^0')
                :format(rec.id, err))
        end

        return { success = false, error = 'no_item' }
    end

    TrackerStore:Add(rec)
    pushTracker(src, rec)

    return { success = true, data = Trackers.ToWeb(rec) }
end

local function registerTrackerCallback(name, handler)
    RegisterCallback(name, function(src, player, data)
        if not TrackerStore.loaded then
            return { success = false }
        end

        return handler(src, player, data)
    end)
end

registerTrackerCallback('trackers:install', function(src, player, data)
    local kind = data.type
    if kind ~= 'vehicle' and kind ~= 'player' then return { success = false, error = 'no_target' } end
    if installing[src] then return { success = false, error = 'rate_limited' } end

    installing[src] = true
    local ok, result = pcall(install, src, player, kind, data)
    installing[src] = nil

    if not ok then
        print(('^1[hype-gps] Tracker install failed for %s: %s^0'):format(src, result))
        return { success = false }
    end

    return result
end)

registerTrackerCallback('trackers:rename', function(src, player, data)
    local rec = owned(player, data.id)
    if not rec then return { success = false, error = 'not_found' } end

    local label = Access.CleanLabel(data.label)

    while label and label ~= '' and not utf8.len(label) do
        label = label:sub(1, -2)
    end

    if not label or label == '' then return { success = false, error = 'invalid_label' } end

    MySQL.update.await(Queries.UpdateLabel, { label, rec.id })
    rec.label = label
    pushTracker(src, rec)

    return { success = true }
end)

registerTrackerCallback('trackers:toggleBlip', function(src, player, data)
    local rec = owned(player, data.id)
    if not rec then return { success = false, error = 'not_found' } end

    rec.blip = data.visible == true
    MySQL.update.await(Queries.UpdateBlip, { rec.blip and 1 or 0, rec.id })
    pushTracker(src, rec)

    return { success = true }
end)

registerTrackerCallback('trackers:remove', function(src, player, data)
    local rec = owned(player, data.id)
    if not rec then return { success = false, error = 'not_found' } end

    MySQL.update.await(Queries.DeleteTracker, { rec.id })
    TrackerStore:Remove(rec)
    TriggerClientEvent('hype-gps:client:trackers', src, TrackerStore:WebList(player.citizenid))

    return { success = true }
end)

registerTrackerCallback('scan:vehicle', function(src, _, data)
    local vehicle, plate = nearbyVehicle(src, data.netId, Config.Scan.distance + 2.0)
    if not vehicle then return { success = false, error = 'no_vehicle' } end

    local found = {}
    local ids = {}

    for _, rec in pairs(TrackerStore.byId) do
        if rec.type == 'vehicle' and rec.status == 'active' and rec.plate == plate then
            local id = tostring(rec.id)
            found[#found + 1] = { id = id }
            ids[id] = true
        end
    end

    scans[src] = { ids = ids, expires = GetGameTimer() + Config.Scan.resultTtl }

    return {
        success = true,
        data = {
            plate = plate,
            model = cleanModel(data.model) or tostring(GetEntityModel(vehicle)),
            trackers = found,
        },
    }
end)

registerTrackerCallback('scan:disable', function(src, _, data)
    local id = data.trackerId
    local scan = scans[src]

    if type(id) ~= 'string' or not scan or GetGameTimer() > scan.expires or not scan.ids[id] then
        return { success = false, error = 'not_found' }
    end

    local rec = TrackerStore.byId[tonumber(id)]
    if not rec or rec.status == 'disabled' then return { success = false, error = 'not_found' } end

    local previous = rec.status
    rec.status = 'disabled'
    rec.moved = false

    local ok, affected = pcall(MySQL.update.await, Queries.UpdateStatus, { 'disabled', rec.id })

    if not ok or not affected then
        rec.status = previous
        return { success = false }
    end

    scan.ids[id] = nil

    local ownerSrc = sourceOf(rec.owner)

    if ownerSrc and HasAccess[ownerSrc] then
        pushTracker(ownerSrc, rec)
        Modules.Server.Notify.Send(ownerSrc, locale('tracker_disabled'), 'info')
    end

    return { success = true }
end)

CreateThread(function()
    while true do
        Wait(Config.Intervals.positions)

        if TrackerStore.loaded then
            local ok, err = pcall(TrackerStore.Tick, TrackerStore, os.time() * 1000)

            if not ok then
                print(('^1[hype-gps] Tracker update failed: %s^0'):format(err))
            end
        end
    end
end)

AddEventHandler('playerDropped', function()
    scans[source] = nil
    installing[source] = nil
end)
