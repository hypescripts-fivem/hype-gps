function Modules.Server.Notify.Send(src, text, kind)
    TriggerClientEvent('hype-gps:client:notify', src, { type = kind or 'info', text = text })
end
