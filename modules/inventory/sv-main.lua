local function getCount(src, name)
    if GetResourceState('ox_inventory') == 'started' then
        return exports.ox_inventory:GetItemCount(src, name)
    elseif GetResourceState('qs-inventory') == 'started' then
        return exports['qs-inventory']:GetItemTotalAmount(src, name)
    elseif GetResourceState('codem-inventory') == 'started' then
        return exports['codem-inventory']:GetItemsTotalAmount(src, name)
    elseif GetResourceState('tgiann-inventory') == 'started' then
        return exports['tgiann-inventory']:GetItemCount(src, name)
    end

    local total = 0

    for _, item in pairs(Framework.Server.GetPlayerItems(src) or {}) do
        if type(item) == 'table' and item.name == name then
            total = total + (tonumber(item.count or item.amount) or 1)
        end
    end

    return total
end

local function removeItem(src, name, count)
    if GetResourceState('ox_inventory') == 'started' then
        return exports.ox_inventory:RemoveItem(src, name, count)
    elseif GetResourceState('qs-inventory') == 'started' then
        return exports['qs-inventory']:RemoveItem(src, name, count)
    elseif GetResourceState('codem-inventory') == 'started' then
        return exports['codem-inventory']:RemoveItem(src, name, count)
    elseif GetResourceState('tgiann-inventory') == 'started' then
        return exports['tgiann-inventory']:RemoveItem(src, name, count)
    end

    local player = Framework.Server.GetPlayer(src)
    if not player then return false end

    if Framework.Name == 'es_extended' then
        local before = getCount(src, name)
        player.removeInventoryItem(name, count)
        return getCount(src, name) < before
    end

    return player.Functions.RemoveItem(name, count)
end

function Modules.Server.Inventory.HasItem(src, name)
    local ok, count = pcall(getCount, src, name)

    if not ok then
        Debug("couldn't read the inventory of %s: %s", src, count)
        return false
    end

    return (tonumber(count) or 0) > 0
end

function Modules.Server.Inventory.RemoveItem(src, name, count)
    local ok, removed = pcall(removeItem, src, name, count)

    if not ok then
        Debug("couldn't remove %s from %s: %s", name, src, removed)
        return false
    end

    return removed and true or false
end
