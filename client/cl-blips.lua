Blips = {}

local memberBlips = {}
local trackerBlips = {}

--- Config.Blips'te yazılmayan alanların değerleri
--- display / category / priority sadece config'de yazılırsa uygulanır (oyunun kendi varsayılanı korunur)
local DEFAULTS = { sprite = 1, scale = 0.8, alpha = 255, shortRange = false, flash = false }
local FIELDS = { 'enabled', 'sprite', 'color', 'scale', 'alpha', 'shortRange', 'display', 'category', 'priority', 'flash' }

--- Varsayılanlar < temel stil < durum stili (panic / lost)
local function style(base, override)
    local out = {}

    for _, source in ipairs({ DEFAULTS, base or {}, override or {} }) do
        for key, value in pairs(source) do
            out[key] = value
        end
    end

    return out
end

local function exists(entry)
    return entry and entry.handle and DoesBlipExist(entry.handle)
end

local function remove(entry)
    if exists(entry) then
        RemoveBlip(entry.handle)
    end
end

--- Blip'i oluşturur/taşır; stil kapalıysa (enabled = false) siler ve nil döner
local function place(entry, coords, look, name)
    if look.enabled == false then
        remove(entry)
        return nil
    end

    if exists(entry) then
        SetBlipCoords(entry.handle, coords.x, coords.y, coords.z)
    else
        entry = { handle = AddBlipForCoord(coords.x, coords.y, coords.z) }
    end

    local parts = { name }
    for i, field in ipairs(FIELDS) do parts[i + 1] = tostring(look[field]) end
    local key = table.concat(parts, '|')

    if entry.look ~= key then
        local handle = entry.handle
        entry.look = key

        SetBlipSprite(handle, look.sprite)
        SetBlipScale(handle, look.scale + 0.0)
        if look.color then SetBlipColour(handle, look.color) end
        SetBlipAlpha(handle, look.alpha)
        SetBlipAsShortRange(handle, look.shortRange == true)
        if look.display then SetBlipDisplay(handle, look.display) end
        if look.category then SetBlipCategory(handle, look.category) end
        if look.priority then SetBlipPriority(handle, look.priority) end
        SetBlipFlashes(handle, look.flash == true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentSubstringPlayerName(name)
        EndTextCommandSetBlipName(handle)
    end

    return entry
end

local function removeAll(blips, keep)
    for id, entry in pairs(blips) do
        if not keep or not keep[id] then
            remove(entry)
            blips[id] = nil
        end
    end
end

local VEHICLE_STYLES = { air = 'helicopter', bike = 'motorcycle', boat = 'boat', car = 'vehicle' }

--- Üyenin durumuna göre temel stil (sıra config'deki Blips açıklamasında)
local function memberBase(member)
    local cfg = Config.Blips
    local jobStyle = member.job and cfg.jobs and cfg.jobs[member.job]

    if member.vehicle then
        if jobStyle then
            if member.vehicle == 'air' and cfg.emergencyHelicopter then return cfg.emergencyHelicopter, jobStyle end
            if member.siren and cfg.emergencySiren then return cfg.emergencySiren, jobStyle end
            if cfg.emergencyVehicle then return cfg.emergencyVehicle, jobStyle end
        end

        local vehicleStyle = cfg[VEHICLE_STYLES[member.vehicle] or 'vehicle'] or cfg.vehicle
        if vehicleStyle then return vehicleStyle, jobStyle end
    end

    return jobStyle or cfg.member, jobStyle
end

local function placeMember(id, member)
    local base, jobStyle = memberBase(member)
    local look = style(base, member.panic and Config.Blips.panic or nil)
    local name = member.name .. (jobStyle and jobStyle.name or '')

    -- Blip kapalı olsa da üye bilgisi tutulur (panik açılınca SetPanic yeniden yerleştirir)
    local entry = place(memberBlips[id], member.coords, look, name) or {}
    entry.member = member
    memberBlips[id] = entry
end

function Blips.SetMembers(list, selfId)
    local keep = {}

    for _, member in ipairs(list) do
        if member.id ~= selfId then
            keep[member.id] = true
            placeMember(member.id, {
                name = member.name or tostring(member.id),
                panic = member.panic == true,
                coords = member.coords,
                job = member.job,
                vehicle = member.vehicle,
                siren = member.siren == true,
            })
        end
    end

    removeAll(memberBlips, keep)
end

function Blips.SetPanic(id, active)
    local entry = memberBlips[id]
    if not entry then return end

    entry.member.panic = active
    placeMember(id, entry.member)
end

function Blips.ClearMembers()
    removeAll(memberBlips)
end

function Blips.SetTrackers(list)
    local keep = {}

    for _, tracker in ipairs(list) do
        local base = tracker.type == 'vehicle' and Config.Blips.vehicleTracker or Config.Blips.personTracker
        local look = style(base, tracker.status == 'lost' and Config.Blips.lost or nil)
        local name = tracker.label or locale(tracker.type == 'vehicle' and 'blip_vehicle_tracker' or 'blip_person_tracker')

        keep[tracker.id] = true
        trackerBlips[tracker.id] = place(trackerBlips[tracker.id], tracker.coords, look, name)
    end

    removeAll(trackerBlips, keep)
end

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        removeAll(memberBlips)
        removeAll(trackerBlips)
    end
end)
