HasAccess = {}

function CheckJobChannel(src, player)
    local id = ChannelStore:ChannelOf(src)

    if id and Access.FindJobChannel(id, Config) and Access.ChannelAccess(id, player, Config) ~= 'ok' then
        RemoveMember(src, 'off_duty')
    end
end

function RefreshAccess(src)
    local player = GetGpsPlayer(src)
    local hasItem = player ~= nil and HasGps(src)
    local hasAccess = player ~= nil and Access.HasDeviceAccess(hasItem, player, Config)
    local hadAccess = HasAccess[src]

    HasAccess[src] = hasAccess

    if hasAccess then
        if hadAccess ~= true then
            TrackerStore:ResendPositions(player.citizenid)
            TriggerClientEvent('hype-gps:client:trackers', src, TrackerStore:WebList(player.citizenid))
        end
    elseif ChannelStore:ChannelOf(src) then
        RemoveMember(src, hasItem and 'access_denied' or 'no_item')
        TriggerClientEvent('hype-gps:client:access-lost', src)
    elseif hadAccess == true then
        TriggerClientEvent('hype-gps:client:access-lost', src)
        Modules.Server.Notify.Send(src, locale('notify_access_lost'), 'error')
    end

    return hasAccess, player
end

local function accessTargets()
    local targets = {}

    for _, src in ipairs(ChannelStore:AllMembers()) do
        targets[src] = true
    end

    for src, citizenid in pairs(Citizens) do
        if TrackerStore:HasLive(citizenid) then
            targets[src] = true
        end
    end

    return targets
end

CreateThread(function()
    while true do
        Wait(Config.Intervals.itemCheck)

        for src in pairs(accessTargets()) do
            local ok, err = pcall(function()
                local hasAccess, player = RefreshAccess(src)

                if hasAccess then
                    CheckJobChannel(src, player)
                end
            end)

            if not ok then
                print(('^1[hype-gps] Access check failed for %s: %s^0'):format(src, err))
            end
        end
    end
end)
