lib.locale()

Config = require 'config.config'
Access = require 'shared.access'
Trackers = require 'shared.trackers'
Channels = require 'shared.channels'

function Debug(message, ...)
    if Config.Debug then
        print(('^5[hype-gps]^0 ' .. message):format(...))
    end
end
