local currentChannel
local memberCoords = {}
local memberStates = {} -- [id] = { job, vehicle, siren } (blip stili için)

local function selfId()
    return GetPlayerServerId(PlayerId())
end

local function findMember(id)
    if not currentChannel then return end

    for _, member in ipairs(currentChannel.members) do
        if member.id == id then
            return member
        end
    end
end

local function refreshMemberBlips()
    if not currentChannel then
        Blips.ClearMembers()
        return
    end

    local list = {}

    for _, member in ipairs(currentChannel.members) do
        local coords = memberCoords[member.id]
        local state = memberStates[member.id] or {}

        if coords then
            list[#list + 1] = {
                id = member.id,
                name = (member.callsign or '') ~= '' and ('[%s] %s'):format(member.callsign, member.name) or member.name,
                panic = member.panic,
                coords = coords,
                job = state.job,
                vehicle = state.vehicle,
                siren = state.siren,
            }
        end
    end

    Blips.SetMembers(list, selfId())
end

local function resetChannel()
    currentChannel = nil
    memberCoords = {}
    memberStates = {}
    Blips.ClearMembers()
end

function SendMemberDistances()
    if not IsOpen or not currentChannel then return end

    local me = selfId()
    local here = GetEntityCoords(PlayerPedId())
    local rows = {}

    for i, member in ipairs(currentChannel.members) do
        local coords = member.id ~= me and memberCoords[member.id]

        rows[i] = {
            id = member.id,
            name = member.name,
            callsign = member.callsign,
            joinedAt = member.joinedAt,
            panic = member.panic,
            distance = coords and math.floor(#(coords - here) + 0.5) or nil,
        }
    end

    SendNui('nui/channel:members', rows)
end

local function setPanic(memberId, active)
    local member = findMember(memberId)

    if member then
        member.panic = active
    end

    Blips.SetPanic(memberId, active)
end

RegisterNetEvent('hype-gps:client:channel', function(state)
    if type(state) == 'table' and type(state.members) == 'table' then
        currentChannel = state
        refreshMemberBlips()
    else
        resetChannel()
    end

    SendNui('nui/channel', currentChannel)
    SendMemberDistances()
end)

RegisterNetEvent('hype-gps:client:positions', function(list)
    if not currentChannel or type(list) ~= 'table' then return end

    memberCoords = {}
    memberStates = {}

    for _, position in ipairs(list) do
        memberCoords[position.id] = vec3(position.x, position.y, position.z)
        memberStates[position.id] = { job = position.job, vehicle = position.vehicle, siren = position.siren == true }
    end

    refreshMemberBlips()
    SendMemberDistances()
end)

RegisterNetEvent('hype-gps:client:panic', function(alert)
    if type(alert) ~= 'table' then return end

    setPanic(alert.memberId, true)
    SendNui('nui/panic', alert)
end)

RegisterNetEvent('hype-gps:client:panic-clear', function(data)
    if type(data) ~= 'table' then return end

    setPanic(data.memberId, false)
    SendNui('nui/panic:clear', data)
end)

RegisterNetEvent('hype-gps:client:access-lost', function()
    if currentChannel then
        SendNui('nui/channel', nil)
    end

    resetChannel()
end)

RegisterNUICallback('channel:leave', function(data, cb)
    local result = CallServer('channel:leave', data)

    if result.success then
        resetChannel()
    end

    cb(result)
end)

RegisterNUICallback('member:waypoint', function(data, cb)
    local memberId = type(data) == 'table' and tonumber(data.memberId)
    local coords = memberId and memberId ~= selfId() and findMember(memberId) and memberCoords[memberId]

    if not coords then
        cb({ success = false, error = 'not_found' })
        return
    end

    SetNewWaypoint(coords.x, coords.y)
    cb({ success = true })
end)
