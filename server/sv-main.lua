Citizens = {}

local lastCall = {}

function GetGpsPlayer(src)
    local citizenid = Framework.Server.GetIdentifier(src)
    Citizens[src] = citizenid
    if not citizenid then return end

    local job = Framework.Server.GetJob(src)

    return {
        id = src,
        citizenid = citizenid,
        name = Framework.Server.GetCharacterName(src) or '',
        job = job and job.name or 'unemployed',
        onDuty = job and job.onDuty or false,
    }
end

function HasGps(src)
    return Modules.Server.Inventory.HasItem(src, Config.Items.gps)
end

local function isRateLimited(src, name)
    local now = GetGameTimer()
    local calls = lastCall[src]

    if not calls then
        calls = {}
        lastCall[src] = calls
    end

    if calls[name] and now - calls[name] < 250 then
        return true
    end

    calls[name] = now
    return false
end

function RegisterCallback(name, handler, worksWithoutDevice)
    lib.callback.register('hype-gps:server:' .. name, function(src, data)
        if isRateLimited(src, name) then
            return { success = false, error = 'rate_limited' }
        end

        local player = GetGpsPlayer(src)

        if not worksWithoutDevice and not (player and Access.HasDeviceAccess(HasGps(src), player, Config)) then
            return { success = false, error = 'access_denied' }
        end

        return handler(src, player, type(data) == 'table' and data or {})
    end)
end

local function openDevice(src)
    if not HasGps(src) then
        Modules.Server.Notify.Send(src, locale('error_no_item'), 'error')
        return
    end

    local player = GetGpsPlayer(src)

    if not player then
        Modules.Server.Notify.Send(src, locale('error_no_player'), 'error')
        return
    end

    TriggerClientEvent('hype-gps:client:open', src, {
        player = player,
        config = Access.WebConfig(Config),
        channel = ChannelToWeb(ChannelStore:ChannelOf(src)),
        callsign = Callsigns[src] or '',
        trackers = Access.CanUseDevice(player, Config) and TrackerStore:WebList(player.citizenid) or {},
    })
end

local function forgetCharacter(src, notifyClient)
    local hadState = HasAccess[src] ~= nil or ChannelStore:ChannelOf(src) ~= nil

    HasAccess[src] = nil
    Citizens[src] = nil
    Callsigns[src] = nil
    RemoveMember(src, 'dropped')

    if notifyClient or hadState then
        TriggerClientEvent('hype-gps:client:access-lost', src)
    end
end

local function trackCharacter(src)
    local citizenid = Framework.Server.GetIdentifier(src)
    Citizens[src] = citizenid

    if citizenid and TrackerStore:HasLive(citizenid) then
        RefreshAccess(src)
    end
end

if Framework.Name then
    Framework.Server.RegisterUsableItem(Config.Items.gps, openDevice)
end

AddEventHandler('hype-gps:server:player-loaded', function(src)
    forgetCharacter(src, false)
    trackCharacter(src)
end)

AddEventHandler('hype-gps:server:player-unloaded', function(src)
    forgetCharacter(src, true)
end)

AddEventHandler('hype-gps:server:job-changed', function(src)
    local hasAccess, player = RefreshAccess(src)
    if not player then return end

    if hasAccess then
        CheckJobChannel(src, player)
    end

    TriggerClientEvent('hype-gps:client:player', src, player)
end)

AddEventHandler('playerDropped', function()
    local src = source

    RemoveMember(src, 'dropped')
    HasAccess[src] = nil
    Citizens[src] = nil
    Callsigns[src] = nil
    lastCall[src] = nil
end)

local ok, configErrors = pcall(Access.ValidateConfig, Config)

for _, err in ipairs(ok and configErrors or { configErrors }) do
    print(('^1[hype-gps] Config error: %s^0'):format(err))
end

MySQL.ready(function()
    InitSQL()
    TrackerStore:Start()

    for _, id in ipairs(GetPlayers()) do
        local src = tonumber(id)
        HasAccess[src] = nil
        trackCharacter(src)
    end
end)
