import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { randomBytes } from 'crypto'
import db from './db.js'
import { parseProductPage } from './parser.js'
import { initBot } from './bot.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = join(__dirname, 'uploads')
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true })

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024

function saveScreenshotFromDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null
  const semi = dataUrl.indexOf(';base64,')
  if (semi === -1) return null
  const header = dataUrl.slice(5, semi)
  const b64 = dataUrl.slice(semi + 8)
  const extMap = { 'jpeg': 'jpg', 'jpg': 'jpg', 'png': 'png', 'webp': 'webp', 'gif': 'gif' }
  const subtype = header.replace(/^image\//i, '').toLowerCase().split('+')[0]
  const ext = extMap[subtype] || 'jpg'
  let buf
  try {
    buf = Buffer.from(b64, 'base64')
  } catch {
    return null
  }
  if (buf.length === 0 || buf.length > MAX_SCREENSHOT_BYTES) return null
  const name = `${randomBytes(16).toString('hex')}.${ext}`
  writeFileSync(join(UPLOAD_DIR, name), buf)
  return `/uploads/${name}`
}

const app = express()
const PORT = process.env.PORT || 3001
const ADMIN_TG_ID = process.env.ADMIN_TG_ID || ''

app.use(cors())
app.use(express.json({ limit: '8mb' }))
app.use('/uploads', express.static(UPLOAD_DIR))

// ── Middleware: проверка админа ──

function requireAdmin(req, res, next) {
  const tgId = req.headers['x-admin-tg-id']
  if (!tgId || tgId !== ADMIN_TG_ID) {
    return res.status(403).json({ error: 'Доступ запрещён' })
  }
  next()
}

// ── Helpers ──

function getOrCreateUser(telegramId) {
  let user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId)
  if (!user) {
    const info = db.prepare('INSERT INTO users (telegram_id) VALUES (?)').run(telegramId)
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid)
  }
  return user
}

// ══════════════════════════════════
// PUBLIC API — для TMA
// ══════════════════════════════════

// ── Preview (существующий) ──

app.post('/api/preview', async (req, res) => {
  const { url } = req.body
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL обязателен' })
  }
  try { new URL(url) } catch { return res.status(400).json({ error: 'Некорректный URL' }) }

  try {
    const result = await parseProductPage(url)
    res.json(result)
  } catch (err) {
    console.error(`[preview] ${url} — ${err.message}`)
    res.json({ title: null, price: null, currency: null, image: null, source: 'none' })
  }
})

// ── Профиль ──

app.get('/api/users/:telegramId', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(req.params.telegramId)
  if (!user) return res.json(null)
  res.json(user)
})

app.post('/api/users', (req, res) => {
  const { telegram_id, name, phone, telegram_username, country, city, address, zip } = req.body
  if (!telegram_id) return res.status(400).json({ error: 'telegram_id обязателен' })

  const user = getOrCreateUser(telegram_id)

  db.prepare(`
    UPDATE users SET
      name = ?, phone = ?, telegram_username = ?,
      country = ?, city = ?, address = ?, zip = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name ?? user.name, phone ?? user.phone, telegram_username ?? user.telegram_username,
    country ?? user.country, city ?? user.city, address ?? user.address, zip ?? user.zip,
    user.id
  )

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)
  res.json(updated)
})

// ── Заказы (клиент) ──

app.post('/api/orders', (req, res) => {
  const { telegram_id, items, comment, contact } = req.body
  if (!telegram_id || !items?.length) {
    return res.status(400).json({ error: 'telegram_id и items обязательны' })
  }

  const user = getOrCreateUser(telegram_id)

  if (contact) {
    db.prepare(`
      UPDATE users SET
        name = ?, phone = ?, telegram_username = ?,
        country = ?, city = ?, address = ?, zip = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      contact.name || user.name, contact.phone || user.phone,
      contact.telegram || user.telegram_username,
      contact.country || user.country, contact.city || user.city,
      contact.address || user.address, contact.zip || user.zip,
      user.id
    )
  }

  const insertOrder = db.prepare('INSERT INTO orders (user_id, comment) VALUES (?, ?)')
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, url, title, price, currency, size, color, screenshot_path, item_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  )

  const createOrder = db.transaction(() => {
    const orderInfo = insertOrder.run(user.id, comment || '')
    const orderId = orderInfo.lastInsertRowid
    for (const item of items) {
      const rawShot = item.screenshot_data || item.screenshotDataUrl
      const screenshotPath = rawShot ? saveScreenshotFromDataUrl(rawShot) : null
      const note = (item.item_note || item.itemNote || '').trim()
      insertItem.run(
        orderId, item.url || '', item.title || '',
        item.price != null ? parseFloat(item.price) : null,
        item.currency || 'EUR', item.size || '', item.color || '',
        screenshotPath, note || ''
      )
    }
    return orderId
  })

  const orderId = createOrder()
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)
  const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId)
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)

  // Уведомление админу через бота
  try {
    const bot = global.__gwBot
    if (bot && ADMIN_TG_ID) {
      const itemLines = orderItems.map(
        (it, i) => `  ${i + 1}. ${it.title || it.url} — ${it.price ?? '?'} ${it.currency}${
          it.screenshot_path ? ' 📷' : ''
        }${it.item_note ? `\n     💬 ${it.item_note}` : ''}`
      ).join('\n')

      bot.sendMessage(ADMIN_TG_ID, [
        `🛍 *Новый заказ #${orderId}*`,
        `👤 ${updatedUser.name || 'Без имени'} (${updatedUser.phone || '—'})`,
        `📦 Товары:\n${itemLines}`,
        comment ? `💬 ${comment}` : '',
      ].filter(Boolean).join('\n'), { parse_mode: 'Markdown' }).catch(() => {})
    }
  } catch { /* бот не инициализирован */ }

  res.json({ ...order, items: orderItems })
})

app.get('/api/orders', (req, res) => {
  const { telegramId } = req.query
  if (!telegramId) return res.status(400).json({ error: 'telegramId обязателен' })

  const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId)
  if (!user) return res.json([])

  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(user.id)
  for (const order of orders) {
    order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id)
  }

  res.json(orders)
})

// ══════════════════════════════════
// ADMIN API
// ══════════════════════════════════

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const { status, search } = req.query
  let query = `
    SELECT o.*, u.name as user_name, u.phone as user_phone,
           u.telegram_id as user_tg_id, u.telegram_username as user_tg_username,
           u.country, u.city, u.address, u.zip
    FROM orders o
    JOIN users u ON o.user_id = u.id
  `
  const conditions = []
  const params = []

  if (status && status !== 'all') {
    conditions.push('o.status = ?')
    params.push(status)
  }
  if (search) {
    conditions.push('(u.name LIKE ? OR u.phone LIKE ? OR u.telegram_username LIKE ?)')
    const s = `%${search}%`
    params.push(s, s, s)
  }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ')
  query += ' ORDER BY o.created_at DESC'

  const orders = db.prepare(query).all(...params)
  for (const order of orders) {
    order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id)
  }
  res.json(orders)
})

app.get('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const order = db.prepare(`
    SELECT o.*, u.name as user_name, u.phone as user_phone,
           u.telegram_id as user_tg_id, u.telegram_username as user_tg_username,
           u.country, u.city, u.address, u.zip
    FROM orders o
    JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
  `).get(req.params.id)

  if (!order) return res.status(404).json({ error: 'Заказ не найден' })

  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id)
  res.json(order)
})

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const { status } = req.body
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Невалидный статус' })
  }

  const order = db.prepare(`
    SELECT o.*, u.telegram_id as user_tg_id, u.name as user_name
    FROM orders o JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
  `).get(req.params.id)

  if (!order) return res.status(404).json({ error: 'Заказ не найден' })

  const oldStatus = order.status

  db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .run(status, req.params.id)

  // Уведомление клиенту через бота
  const statusLabels = {
    pending: 'На рассмотрении',
    processing: 'В обработке',
    shipped: 'Отправлен',
    delivered: 'Доставлен',
    cancelled: 'Отменён',
  }

  try {
    const bot = global.__gwBot
    if (bot && order.user_tg_id) {
      bot.sendMessage(order.user_tg_id, [
        `📋 *Обновление заказа #${order.id}*`,
        ``,
        `Статус: ${statusLabels[oldStatus] || oldStatus} → *${statusLabels[status] || status}*`,
        ``,
        status === 'shipped' ? '📦 Ваш заказ в пути!' : '',
        status === 'delivered' ? '🎉 Приятных покупок!' : '',
      ].filter(Boolean).join('\n'), { parse_mode: 'Markdown' }).catch(() => {})
    }
  } catch { /* */ }

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id)
  res.json(updated)
})

// ── Сообщения (админ) ──

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT u.*,
      (SELECT COUNT(*) FROM orders WHERE user_id = u.id) as order_count,
      (SELECT COUNT(*) FROM messages WHERE user_id = u.id AND sender = 'client' AND id > COALESCE(
        (SELECT MAX(id) FROM messages WHERE user_id = u.id AND sender = 'admin'), 0
      )) as unread_count
    FROM users u
    ORDER BY u.updated_at DESC
  `).all()
  res.json(users)
})

app.get('/api/admin/messages/:userId', requireAdmin, (req, res) => {
  const messages = db.prepare(
    'SELECT * FROM messages WHERE user_id = ? ORDER BY created_at ASC'
  ).all(req.params.userId)
  res.json(messages)
})

app.post('/api/admin/messages', requireAdmin, (req, res) => {
  const { user_id, text, order_id } = req.body
  if (!user_id || !text) return res.status(400).json({ error: 'user_id и text обязательны' })

  db.prepare(
    'INSERT INTO messages (user_id, order_id, sender, text) VALUES (?, ?, ?, ?)'
  ).run(user_id, order_id || null, 'admin', text)

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(user_id)

  // Отправка через бота
  try {
    const bot = global.__gwBot
    if (bot && user?.telegram_id) {
      bot.sendMessage(user.telegram_id,
        `💬 *Сообщение от Global Wardrobe:*\n\n${text}`,
        { parse_mode: 'Markdown' }
      ).catch(() => {})
    }
  } catch { /* */ }

  res.json({ ok: true })
})

// ── Статистика (админ) ──

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const stats = {
    total: db.prepare('SELECT COUNT(*) as c FROM orders').get().c,
    pending: db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'pending'").get().c,
    processing: db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'processing'").get().c,
    shipped: db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'shipped'").get().c,
    delivered: db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'delivered'").get().c,
    cancelled: db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'cancelled'").get().c,
    users: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
  }
  res.json(stats)
})

// ── Запуск ──

app.listen(PORT, () => {
  console.log(`[server] API running on http://localhost:${PORT}`)
  initBot()
})
