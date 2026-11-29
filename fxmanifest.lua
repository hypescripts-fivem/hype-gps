fx_version 'cerulean'
game 'gta5'
lua54 'yes'
use_experimental_fxv2_oal 'yes'

author 'vezironi'
description 'Handheld GPS device: radio-style channels with member blips, panic button, and persistent vehicle/person trackers.'
version '1.0.0'

dependencies {
    'ox_lib',
    'oxmysql',
}

shared_scripts {
    '@ox_lib/init.lua',
    'shared/main.lua',
    'frameworks/main.lua',
    'modules/main.lua',
}

client_scripts {
    'modules/notify/cl-main.lua',
    'client/cl-blips.lua',
    'client/cl-nui.lua',
    'client/cl-channel.lua',
    'client/cl-trackers.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'frameworks/**/sv-main.lua',
    'modules/**/sv-main.lua',
    'server/sv-sql.lua',
    'server/sv-main.lua',
    'server/sv-access.lua',
    'server/sv-channels.lua',
    'server/sv-trackers.lua',
}

files {
    'config/config.lua',
    'shared/*.lua',
    'locales/*.json',
    'web/build/index.html',
    'web/build/**/*',
}

ui_page 'web/build/index.html'

escrow_ignore {
    'config/*.lua',
    'frameworks/**/*.lua',
    'modules/**/*.lua',
    'locales/*.json',
    'INSTALL/*',
}
