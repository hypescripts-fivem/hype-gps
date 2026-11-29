ChannelStore = Channels.New(Config, Access)
Callsigns = {}

local leaveNotices = {
    kicked = { 'notify_kicked', 'error' },
    no_item = { 'notify_channel_no_item', 'error' },
    access_denied = { 'notify_channel_access_denied', 'error' },
    off_duty = { 'notify_channel_off_duty', 'info' },
}

function ChannelToWeb(id)
    if not id then return end

    local state = ChannelStore:ToWeb(id, function(src)
        return Framework.Server.GetCharacterName(src) or tostring(src)
    end)

    if state then
        for _, member in ipairs(state.members) do
            member.callsign = Callsigns[member.id] or ''
        end
    end

    return state
end

local function sendToMembers(id, event, payload, except)
    for _, member in ipairs(ChannelStore:Members(id)) do
        if member ~= except then
            TriggerClientEvent(event, member, payload)
        end
    end
end

local function broadcastChannel(id)
    local state = ChannelToWeb(id)

    if state then
        sendToMembers(id, 'hype-gps:client:channel', state)
    end
end

local function afterLeave(src, left, reason)
    if not left.removed then
        if left.wasPanic then
            sendToMembers(left.channelId, 'hype-gps:client:panic-clear', { memberId = src })
        end

        broadcastChannel(left.channelId)
    end

    local notice = leaveNotices[reason]

    if notice then
        TriggerClientEvent('hype-gps:client:channel', src, nil)
        Modules.Server.Notify.Send(src, locale(notice[1]), notice[2])
    end
end

function RemoveMember(src, reason)
    local left = ChannelStore:Leave(src)

    if left then
        afterLeave(src, left, reason)
    end
end

RegisterCallback('channel:join', function(src, player, data)
    local state, err, left = ChannelStore:Join(src, player, data.id, data.password, os.time() * 1000)
    if not state then return { success = false, error = err } end

    if left then
        afterLeave(src, left, 'leave')
    end

    broadcastChannel(data.id)
    return { success = true, data = ChannelToWeb(data.id) }
end)

RegisterCallback('channel:leave', function(src)
    RemoveMember(src, 'leave')
    return { success = true }
end, true)

RegisterCallback('channel:setPassword', function(src, _, data)
    local state, err = ChannelStore:SetPassword(src, data.password)
    if not state then return { success = false, error = err } end

    broadcastChannel(state.id)
    return { success = true, data = ChannelToWeb(state.id) }
end)

RegisterCallback('channel:kick', function(src, _, data)
    local memberId = math.tointeger(tonumber(data.memberId))
    if not memberId then return { success = false, error = 'not_found' } end

    local state, err, left = ChannelStore:Kick(src, memberId)
    if not state then return { success = false, error = err } end

    afterLeave(memberId, left, 'kicked')
    return { success = true, data = ChannelToWeb(state.id) }
end)

RegisterCallback('panic:send', function(src, player)
    local id, err = ChannelStore:SetPanic(src, true)
    if not id then return { success = false, error = err } end

    sendToMembers(id, 'hype-gps:client:panic', {
        memberId = src,
        name = player.name,
        callsign = Callsigns[src] or '',
        channelId = id,
        time = os.time() * 1000,
    }, src)

    broadcastChannel(id)
    return { success = true }
end)

RegisterCallback('callsign:set', function(src, _, data)
    Callsigns[src] = Access.CleanCallsign(data.callsign)

    local id = ChannelStore:ChannelOf(src)
    if id then broadcastChannel(id) end

    return { success = true, data = Callsigns[src] }
end)

RegisterCallback('panic:cancel', function(src)
    local wasPanic = ChannelStore:IsPanic(src)
    local id, err = ChannelStore:SetPanic(src, false)
    if not id then return { success = false, error = err } end

    if wasPanic then
        sendToMembers(id, 'hype-gps:client:panic-clear', { memberId = src }, src)
        broadcastChannel(id)
    end

    return { success = true }
end, true)

--- Blip stili için araç grubu (Config.Blips): air / bike / boat / car
local function vehicleKind(vehicle)
    local kind = GetVehicleType(vehicle)
    if kind == 'heli' or kind == 'plane' then return 'air' end
    if kind == 'bike' then return 'bike' end
    if kind == 'boat' or kind == 'submarine' then return 'boat' end
    return 'car'
end

--- Sadece mesaideyken meslek blip'i kullanılır
local function dutyJob(src)
    local job = Framework.Server.GetJob(src)
    return job and job.onDuty and job.name or nil
end

CreateThread(function()
    while true do
        Wait(Config.Intervals.positions)

        local positions = {}

        for _, src in ipairs(ChannelStore:AllMembers()) do
            local id = ChannelStore:ChannelOf(src)
            local ped = GetPlayerPed(src)

            if ped ~= 0 then
                local coords = GetEntityCoords(ped)
                local vehicle = GetVehiclePedIsIn(ped, false)
                local list = positions[id] or {}

                list[#list + 1] = {
                    id = src,
                    x = coords.x,
                    y = coords.y,
                    z = coords.z,
                    job = dutyJob(src),
                    vehicle = vehicle ~= 0 and vehicleKind(vehicle) or nil,
                    siren = vehicle ~= 0 and IsVehicleSirenOn(vehicle) or nil,
                }
                positions[id] = list
            end
        end

        for id, list in pairs(positions) do
            if #ChannelStore:Members(id) > 1 then
                sendToMembers(id, 'hype-gps:client:positions', list)
            end
        end
    end
end)
