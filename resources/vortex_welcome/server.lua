local lastRequestAt = {}
local cooldownMs = Config.CooldownSeconds * 1000

RegisterNetEvent('vortex_welcome:requestGreeting', function()
    local playerId = source
    if not playerId or playerId < 1 then return end

    local now = GetGameTimer()
    local previous = lastRequestAt[playerId] or 0
    if now - previous < cooldownMs then return end
    lastRequestAt[playerId] = now

    TriggerClientEvent('vortex_welcome:showGreeting', playerId, Config.ServerName, Config.WelcomeMessage)
end)

AddEventHandler('playerDropped', function()
    lastRequestAt[source] = nil
end)

