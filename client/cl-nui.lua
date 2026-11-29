local SETTINGS_KEY = 'hype-gps:settings'
local CALLSIGN_KEY = 'hype-gps:callsign'

local clockRun = 0

IsOpen = false

function SendNui(action, payload)
    SendNUIMessage({ action = action, payload = payload })
end

function CallServer(name, data)
    local ok, result = pcall(lib.callback.await, 'hype-gps:server:' .. name, false, data)
    return ok and type(result) == 'table' and result or { success = false }
end

local function forwardToServer(name)
    RegisterNUICallback(name, function(data, cb)
        cb(CallServer(name, data))
    end)
end

local function readSettings()
    local raw = GetResourceKvpString(SETTINGS_KEY)
    local ok, settings = pcall(json.decode, raw or '')

    if ok and type(settings) == 'table' and (settings.theme == 'dark' or settings.theme == 'light') and type(settings.sound) == 'boolean' then
        return { theme = settings.theme, sound = settings.sound }
    end
end

local function startClock(hour, minute)
    clockRun = clockRun + 1
    local run = clockRun

    CreateThread(function()
        while IsOpen and run == clockRun do
            Wait(1000)

            local h, m = GetClockHours(), GetClockMinutes()

            if IsOpen and (h ~= hour or m ~= minute) then
                hour, minute = h, m
                SendNui('nui/time', { hour = h, minute = m })
            end
        end
    end)
end

local function close()
    IsOpen = false
    SetNuiFocus(false, false)
end

RegisterNetEvent('hype-gps:client:open', function(payload)
    if type(payload) ~= 'table' then return end

    if type(payload.channel) ~= 'table' or not payload.channel.id then
        payload.channel = json.null
    end

    local savedCallsign = GetResourceKvpString(CALLSIGN_KEY) or ''

    if savedCallsign ~= '' and payload.callsign ~= savedCallsign then
        local result = CallServer('callsign:set', { callsign = savedCallsign })
        payload.callsign = result.success and result.data or payload.callsign
    end

    payload.settings = readSettings()
    payload.gameTime = { hour = GetClockHours(), minute = GetClockMinutes() }
    payload.locale = lib.getLocales()

    if type(payload.trackers) == 'table' then
        ReplaceTrackers(payload.trackers)
    end

    SetNuiFocus(true, true)
    SendNui('nui/open', payload)
    IsOpen = true

    startClock(payload.gameTime.hour, payload.gameTime.minute)
    SendMemberDistances()
    SendTrackerList()
end)

RegisterNetEvent('hype-gps:client:hide', function()
    SendNui('nui/hide')
    close()
end)

RegisterNetEvent('hype-gps:client:notify', function(data)
    if type(data) ~= 'table' or type(data.text) ~= 'string' then return end

    if IsOpen then
        SendNui('nui/notify', { type = data.type or 'info', text = data.text })
    else
        Modules.Client.Notify.Send(data.text, data.type)
    end
end)

RegisterNetEvent('hype-gps:client:player', function(player)
    if type(player) == 'table' then
        SendNui('nui/player', player)
    end
end)

RegisterNetEvent('hype-gps:client:access-lost', function()
    if IsOpen then
        SendNui('nui/hide')
        close()
    end
end)

RegisterNUICallback('close', function(_, cb)
    close()
    cb({ success = true })
end)

RegisterNUICallback('settings:save', function(data, cb)
    if type(data) == 'table' and (data.theme == 'dark' or data.theme == 'light') and type(data.sound) == 'boolean' then
        SetResourceKvp(SETTINGS_KEY, json.encode({ theme = data.theme, sound = data.sound }))
    end

    cb({ success = true })
end)

RegisterNUICallback('callsign:set', function(data, cb)
    local result = CallServer('callsign:set', data)

    if result.success then
        SetResourceKvp(CALLSIGN_KEY, result.data or '')
    end

    cb(result)
end)

for _, name in ipairs({
    'channel:join', 'channel:setPassword', 'channel:kick', 'panic:send', 'panic:cancel',
    'trackers:rename', 'trackers:toggleBlip', 'trackers:remove', 'scan:disable',
}) do
    forwardToServer(name)
end

AddEventHandler('ox_lib:setLocale', function()
    Wait(0)
    SendNui('nui/locale', lib.getLocales())
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() and IsOpen then
        SetNuiFocus(false, false)
    end
end)
