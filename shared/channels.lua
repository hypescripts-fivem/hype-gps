local Channels = {}
Channels.__index = Channels

function Channels.New(cfg, Access)
  return setmetatable({ cfg = cfg, Access = Access, channels = {}, playerChannel = {} }, Channels)
end

local function sortedMembers(ch)
  local list = {}
  for src, m in pairs(ch.members) do list[#list + 1] = { src = src, joinedAt = m.joinedAt, panic = m.panic } end
  table.sort(list, function(a, b)
    if a.joinedAt ~= b.joinedAt then return a.joinedAt < b.joinedAt end
    return a.src < b.src
  end)
  return list
end

function Channels:ToWeb(id, nameOf)
  local ch = self.channels[id]
  if not ch then return nil end
  local members = {}
  for i, m in ipairs(sortedMembers(ch)) do
    members[i] = { id = m.src, name = nameOf and nameOf(m.src) or tostring(m.src), joinedAt = m.joinedAt, panic = m.panic }
  end
  return {
    id = ch.id, label = ch.label, jobLocked = ch.jobLocked, hasPassword = ch.password ~= nil,
    ownerId = (not ch.jobLocked) and ch.ownerId or nil, members = members,
  }
end

function Channels:Leave(src)
  local id = self.playerChannel[src]
  if not id then return nil end
  local ch = self.channels[id]
  local m = ch.members[src]
  local result = { channelId = id, wasPanic = m.panic == true, newOwner = nil, removed = false }
  ch.members[src] = nil
  self.playerChannel[src] = nil
  if next(ch.members) == nil then
    self.channels[id] = nil
    result.removed = true
  elseif not ch.jobLocked and ch.ownerId == src then
    ch.ownerId = sortedMembers(ch)[1].src
    result.newOwner = ch.ownerId
  end
  return result
end

function Channels:Join(src, player, id, password, nowMs)
  local access = self.Access.ChannelAccess(id, player, self.cfg)
  if access ~= 'ok' then return nil, access end
  if self.playerChannel[src] == id then return self:ToWeb(id) end
  local ch = self.channels[id]
  local jobCh = self.Access.FindJobChannel(id, self.cfg)
  if ch and not jobCh and ch.password ~= nil then
    if password == nil then return nil, 'password_required' end
    if password ~= ch.password then return nil, 'wrong_password' end
  end
  local left = self:Leave(src)
  ch = self.channels[id]
  if not ch then
    ch = { id = id, jobLocked = jobCh ~= nil, label = jobCh and jobCh.label or nil, members = {} }
    if not jobCh then ch.ownerId = src end
    self.channels[id] = ch
  end
  ch.members[src] = { joinedAt = nowMs, panic = false }
  self.playerChannel[src] = id
  return self:ToWeb(id), nil, left
end

function Channels:SetPassword(src, pw)
  local id = self.playerChannel[src]
  if not id then return nil, 'no_channel' end
  local ch = self.channels[id]
  if ch.jobLocked or ch.ownerId ~= src then return nil, 'not_owner' end
  if pw ~= nil and not self.Access.ValidPassword(pw, self.cfg) then return nil, 'invalid_password' end
  ch.password = pw
  return self:ToWeb(id)
end

function Channels:Kick(src, memberId)
  local id = self.playerChannel[src]
  if not id then return nil, 'no_channel' end
  local ch = self.channels[id]
  if ch.jobLocked or ch.ownerId ~= src then return nil, 'not_owner' end
  if memberId == src or self.playerChannel[memberId] ~= id then return nil, 'not_found' end
  local result = self:Leave(memberId)
  return self:ToWeb(id), nil, result
end

function Channels:SetPanic(src, on)
  local id = self.playerChannel[src]
  if not id then return nil, 'no_channel' end
  self.channels[id].members[src].panic = on == true
  return id
end

function Channels:ChannelOf(src) return self.playerChannel[src] end

function Channels:Members(id)
  local ch = self.channels[id]
  local out = {}
  if not ch then return out end
  for i, m in ipairs(sortedMembers(ch)) do out[i] = m.src end
  return out
end

function Channels:IsPanic(src)
  local id = self.playerChannel[src]
  return id ~= nil and self.channels[id].members[src].panic == true
end

function Channels:AllMembers()
  local out = {}
  for src in pairs(self.playerChannel) do out[#out + 1] = src end
  table.sort(out)
  return out
end

return Channels
