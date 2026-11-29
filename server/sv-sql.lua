local SQL_FILE = 'INSTALL/insert-me.sql'

local function splitStatements(content)
    local statements = {}

    for chunk in (content .. ';'):gmatch('([^;]*);') do
        local lines = {}

        for line in chunk:gmatch('[^\r\n]+') do
            line = line:match('^%s*(.-)%s*$')

            if line ~= '' and not line:match('^%-%-') and not line:match('^#') then
                lines[#lines + 1] = line
            end
        end

        if #lines > 0 then
            statements[#statements + 1] = table.concat(lines, ' ')
        end
    end

    return statements
end

function InitSQL()
    if not Config.AutoRunSQL then return end

    local content = LoadResourceFile(GetCurrentResourceName(), SQL_FILE)
    local statements = content and splitStatements(content) or {}
    if #statements == 0 then return end

    local ok, result = pcall(MySQL.transaction.await, statements)

    if not ok or result == false then
        print(("^1[hype-gps] Couldn't run %s automatically (%s). Run it by hand, or set AutoRunSQL = false if it is already installed.^0")
            :format(SQL_FILE, ok and 'transaction rolled back' or tostring(result)))
        return
    end

    Debug('ran %d statement(s) from %s', #statements, SQL_FILE)
end
