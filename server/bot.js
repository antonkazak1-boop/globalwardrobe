import TelegramBot from 'node-telegram-bot-api'
import db from './db.js'

const BOT_TOKEN = process.env.BOT_TOKEN || ''
const ADMIN_TG_ID = process.env.ADMIN_TG_ID || ''

export function initBot() {
  if (!BOT_TOKEN || BOT_TOKEN === 'placeholder_token_here') {
    console.log('[bot] BOT_TOKEN не задан — бот отключён')
    return null
  }

  const bot = new TelegramBot(BOT_TOKEN, { polling: true })
  global.__gwBot = bot

  console.log('[bot] Telegram-бот запущен')

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id
    const firstName = msg.from.first_name || ''

    const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(String(chatId))
    if (!user) {
      db.prepare('INSERT INTO users (telegram_id, name, telegram_username) VALUES (?, ?, ?)')
        .run(String(chatId), firstName, msg.from.username || '')
    }

    bot.sendMessage(chatId, [
      `👋 Привет, ${firstName}!`,
      ``,
      `Я бот *The Global Wardrobe* — сервиса доставки люксовой одежды.`,
      ``,
      `Через меня вы будете получать:`,
      `📋 Обновления статуса заказов`,
      `💬 Сообщения от менеджера`,
      ``,
      `Чтобы оформить заказ, откройте мини-приложение кнопкой внизу 👇`,
    ].join('\n'), { parse_mode: 'Markdown' })
  })

  bot.onText(/\/orders/, (msg) => {
    const chatId = msg.chat.id
    const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(String(chatId))
    if (!user) {
      return bot.sendMessage(chatId, 'У вас пока нет заказов.')
    }

    const orders = db.prepare(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 5"
    ).all(user.id)

    if (!orders.length) {
      return bot.sendMessage(chatId, 'У вас пока нет заказов. Создайте первый в мини-приложении!')
    }

    const statusLabels = {
      pending: '⏳ На рассмотрении',
      processing: '🔄 В обработке',
      shipped: '📦 Отправлен',
      delivered: '✅ Доставлен',
      cancelled: '❌ Отменён',
    }

    const lines = orders.map((o) => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id)
      const itemCount = items.length
      return `#${o.id} · ${statusLabels[o.status] || o.status} · ${itemCount} шт. · ${o.created_at}`
    })

    bot.sendMessage(chatId, `📋 *Ваши последние заказы:*\n\n${lines.join('\n')}`, {
      parse_mode: 'Markdown',
    })
  })

  // Обычные текстовые сообщения → сохраняем + пересылаем админу
  bot.on('message', (msg) => {
    if (msg.text?.startsWith('/')) return
    if (!msg.text) return

    const chatId = String(msg.chat.id)
    const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(chatId)
    if (!user) return

    db.prepare('INSERT INTO messages (user_id, sender, text) VALUES (?, ?, ?)')
      .run(user.id, 'client', msg.text)

    if (ADMIN_TG_ID && chatId !== ADMIN_TG_ID) {
      bot.sendMessage(ADMIN_TG_ID, [
        `💬 *Сообщение от клиента:*`,
        `👤 ${user.name || 'Без имени'} (@${user.telegram_username || '—'})`,
        ``,
        msg.text,
      ].join('\n'), { parse_mode: 'Markdown' }).catch(() => {})
    }
  })

  bot.on('polling_error', (err) => {
    if (err.code === 'ETELEGRAM' && err.response?.statusCode === 409) return
    console.error('[bot] Polling error:', err.message)
  })

  return bot
}
