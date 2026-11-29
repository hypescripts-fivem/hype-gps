local Trackers = {}

local MAX_LABEL = 24

function Trackers.FromRow(row)
    return {
        id = row.id,
        owner = row.owner,
        type = row.type,
        label = row.label,
        plate = row.plate,
        model = row.model,
        target = row.target,
        status = row.status,
        blip = row.blip == 1 or row.blip == true,
        x = row.last_x,
        y = row.last_y,
        z = row.last_z,
        lastSeen = row.last_seen and row.last_seen * 1000 or nil,
    }
end

function Trackers.ToWeb(rec)
    return {
        id = tostring(rec.id),
        type = rec.type,
        label = rec.label,
        plate = rec.plate,
        model = rec.model,
        status = rec.status,
        blip = rec.blip == true,
        lastSeen = rec.lastSeen or 0,
    }
end

local function cutLabel(text)
    if #text <= MAX_LABEL then return text end

    local length = MAX_LABEL

    while length > 0 do
        local byte = text:byte(length + 1)
        if byte < 0x80 or byte >= 0xC0 then break end
        length = length - 1
    end

    return text:sub(1, length)
end

function Trackers.DefaultLabel(kind, plate, model, name)
    if kind == 'vehicle' then
        return cutLabel((plate or '') .. ' · ' .. (model or ''))
    end

    return cutLabel(name or '')
end

function Trackers.CountTowardLimit(records)
    local count = 0

    for _, rec in ipairs(records) do
        if rec.status ~= 'disabled' then
            count = count + 1
        end
    end

    return count
end

function Trackers.Resolve(rec, where, now)
    if rec.status == 'disabled' then return false end

    local before = rec.status
    local position

    if rec.type == 'vehicle' then
        position = where.vehicleAt(rec.plate)
    else
        position = where.playerAt(rec.target)
    end

    if position then
        rec.status = 'active'
        rec.x, rec.y, rec.z = position.x, position.y, position.z
        rec.lastSeen = now
    else
        rec.status = 'lost'
    end

    return rec.status ~= before
end

return Trackers
