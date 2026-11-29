Framework = { Server = {} }

if GetResourceState('es_extended') == 'started' then
    Framework.Name = 'es_extended'
elseif GetResourceState('qbx_core') == 'started' then
    Framework.Name = 'qbx_core'
elseif GetResourceState('qb-core') == 'started' then
    Framework.Name = 'qb-core'
else
    print('^1[hype-gps] No supported framework found (es_extended, qbx_core, qb-core).^0')
end
