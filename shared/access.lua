local Access = {}

local function isInt(n)
  return type(n) == 'number' and n % 1 == 0
end

function Access.Contains(list, value)
  for i = 1, #(list or {}) do
    if list[i] == value then return true end
  end
  return false
end

function Access.CanUseDevice(player, cfg)
  if cfg.mode ~= 'leo' then return true end
  return Access.Contains(cfg.leoJobs, player.job)
end

function Access.HasDeviceAccess(hasItem, player, cfg)
  return hasItem == true and Access.CanUseDevice(player, cfg)
end

function Access.FindJobChannel(id, cfg)
  local list = cfg.jobChannels or {}
  for i = 1, #list do
    if list[i].id == id then return list[i] end
  end
  return nil
end

function Access.ChannelAccess(id, player, cfg)
  local range = cfg.channelRange
  if not isInt(id) or id < range[1] or id > range[2] then return 'out_of_range' end
  local ch = Access.FindJobChannel(id, cfg)
  if not ch then return 'ok' end
  if not Access.Contains(ch.jobs, player.job) then return 'job_locked' end
  if not player.onDuty then return 'off_duty' end
  return 'ok'
end

function Access.CanTrackPlayers(player, cfg)
  return player.onDuty == true and Access.Contains(cfg.playerTrackerJobs, player.job)
end

function Access.ValidPassword(pw, cfg)
  if type(pw) ~= 'string' or not pw:match('^%d+$') then return false end
  local range = cfg.passwordLength
  return #pw >= range[1] and #pw <= range[2]
end

function Access.CleanLabel(label)
  if type(label) ~= 'string' then return nil end
  local s = label:match('^%s*(.-)%s*$')
  if s == '' then return nil end
  return s:sub(1, 24)
end

function Access.CleanCallsign(value)
  if type(value) ~= 'string' then return '' end
  return (value:gsub('[^%w%-%s]', ''):match('^%s*(.-)%s*$') or ''):sub(1, 10)
end

function Access.NormalizePlate(plate)
  if plate == nil then return '' end
  return (tostring(plate):match('^%s*(.-)%s*$')):upper()
end

local WEB_KEYS = { 'mode', 'leoJobs', 'jobChannels', 'playerTrackerJobs', 'channelRange', 'passwordLength', 'maxTrackers' }

function Access.WebConfig(cfg)
  local out = {}
  for _, k in ipairs(WEB_KEYS) do out[k] = cfg[k] end
  return out
end

function Access.ValidateConfig(cfg)
  local errs = {}
  local range = cfg.channelRange
  local seen = {}
  for i, ch in ipairs(cfg.jobChannels or {}) do
    local id = type(ch) == 'table' and ch.id or nil
    if not isInt(id) then
      errs[#errs + 1] = ('jobChannel #%d has no valid id (%s)'):format(i, tostring(id))
    else
      if id < range[1] or id > range[2] then
        errs[#errs + 1] = ('jobChannel id %s is out of range'):format(tostring(id))
      end
      if seen[id] then
        errs[#errs + 1] = ('jobChannel id %s is duplicated'):format(tostring(id))
      end
      seen[id] = true
    end
  end
  if cfg.passwordLength[1] > cfg.passwordLength[2] then
    errs[#errs + 1] = 'passwordLength min is greater than max'
  end
  if cfg.maxTrackers < 0 then
    errs[#errs + 1] = 'maxTrackers must not be negative'
  end
  return errs
end

return Access
