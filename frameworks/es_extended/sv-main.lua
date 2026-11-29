if Framework.Name ~= 'es_extended' then return end

local ESX = exports.es_extended:getSharedObject()

function Framework.Server.GetPlayer(src)
    return ESX.GetPlayerFromId(src)
end

function Framework.Server.GetIdentifier(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    return xPlayer and xPlayer.getIdentifier()
end

function Framework.Server.GetCharacterName(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    return xPlayer and xPlayer.getName()
end

function Framework.Server.GetJob(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    local job = xPlayer and xPlayer.job
    if not job then return end

    return { name = job.name, onDuty = true }
end

function Framework.Server.GetPlayerItems(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    return xPlayer and xPlayer.getInventory and xPlayer.getInventory()
end

function Framework.Server.RegisterUsableItem(itemName, cb)
    ESX.RegisterUsableItem(itemName, function(src) cb(src) end)
end

AddEventHandler('esx:playerLoaded', function(src)
    TriggerEvent('hype-gps:server:player-loaded', src)
end)

AddEventHandler('esx:setJob', function(src)
    TriggerEvent('hype-gps:server:job-changed', src)
end)

AddEventHandler('esx:playerLogout', function(src)
    TriggerEvent('hype-gps:server:player-unloaded', src)
end)
