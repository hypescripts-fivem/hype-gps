function Modules.Client.Notify.Send(text, kind)
    kind = kind or 'info'
    local title = locale('notify_title')

    if GetResourceState('okokNotify') == 'started' then
        exports.okokNotify:Alert(title, text, 5000, kind)
    elseif GetResourceState('ps-ui') == 'started' then
        exports['ps-ui']:Notify(text, kind, 5000)
    else
        lib.notify({ title = title, description = text, type = kind, duration = 5000 })
    end
end
