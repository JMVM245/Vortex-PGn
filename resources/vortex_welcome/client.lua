local lastUsedAt = 0

RegisterCommand(Config.Command, function()
    local now = GetGameTimer()
    local cooldownMs = Config.CooldownSeconds * 1000

    if now - lastUsedAt < cooldownMs then
        local remaining = math.ceil((cooldownMs - (now - lastUsedAt)) / 1000)
        TriggerEvent('chat:addMessage', {
            color = { 220, 180, 100 },
            args = { Config.ServerName, ('Please wait %s seconds before using this again.'):format(remaining) }
        })
        return
    end

    lastUsedAt = now
    TriggerServerEvent('vortex_welcome:requestGreeting')
end, false)

RegisterNetEvent('vortex_welcome:showGreeting', function(serverName, message)
    TriggerEvent('chat:addMessage', {
        color = Config.ChatColor,
        multiline = true,
        args = { serverName, message }
    })
end)

