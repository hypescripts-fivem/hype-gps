if Framework.Name ~= 'qbx_core' then return end

local QBX = exports.qbx_core

function Framework.Server.GetPlayer(src)
    return QBX:GetPlayer(src)
end

function Framework.Server.GetIdentifier(src)
    local player = QBX:GetPlayer(src)
    return player and player.PlayerData.citizenid
end

function Framework.Server.GetCharacterName(src)
    local player = QBX:GetPlayer(src)
    local charinfo = player and player.PlayerData.charinfo
    if not charinfo or not charinfo.firstname then return end

    return ('%s %s'):format(charinfo.firstname, charinfo.lastname or '')
end

function Framework.Server.GetJob(src)
    local player = QBX:GetPlayer(src)
    local job = player and player.PlayerData.job
    if not job then return end

    return { name = job.name, onDuty = job.onduty == true }
end

function Framework.Server.GetPlayerItems(src)
    local player = QBX:GetPlayer(src)
    return player and player.PlayerData.items
end

function Framework.Server.RegisterUsableItem(itemName, cb)
    QBX:CreateUseableItem(itemName, function(src) cb(src) end)
end

RegisterNetEvent('QBCore:Server:OnPlayerLoaded', function()
    TriggerEvent('hype-gps:server:player-loaded', source)
end)

AddEventHandler('QBCore:Server:OnJobUpdate', function(src)
    TriggerEvent('hype-gps:server:job-changed', src)
end)

AddEventHandler('QBCore:Server:SetDuty', function(src)
    TriggerEvent('hype-gps:server:job-changed', src)
end)

AddEventHandler('QBCore:Server:OnPlayerUnload', function(src)
    TriggerEvent('hype-gps:server:player-unloaded', src)
end)
