/**
 * Возвращает объект Telegram-юзера, если запущен внутри TMA.
 * При локальной разработке — null.
 */
export function getTelegramUser() {
  try {
    const user = window.Telegram?.WebApp?.initDataUnsafe?.user
    if (user && user.id) return user
  } catch { /* not inside TMA */ }
  return null
}

/**
 * Telegram ID как строка; если не в TMA — 'local'.
 */
export function getTelegramId() {
  const user = getTelegramUser()
  return user ? String(user.id) : 'local'
}
