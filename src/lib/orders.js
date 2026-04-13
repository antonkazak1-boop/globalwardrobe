import { getTelegramId } from './telegram'

// ── Orders (API) ──

export async function loadOrders() {
  const tgId = getTelegramId()
  if (tgId === 'local') return loadOrdersLocal()

  try {
    const res = await fetch(`/api/orders?telegramId=${tgId}`)
    if (!res.ok) throw new Error()
    return await res.json()
  } catch {
    return loadOrdersLocal()
  }
}

export async function saveOrder(order) {
  const tgId = getTelegramId()

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegram_id: tgId,
        items: order.items,
        comment: order.comment || '',
        contact: order.contact || null,
      }),
    })
    if (!res.ok) throw new Error()
    return await res.json()
  } catch {
    saveOrderLocal(order)
    return order
  }
}

// ── Profile (API) ──

export async function loadProfile() {
  const tgId = getTelegramId()
  if (tgId === 'local') return loadProfileLocal()

  try {
    const res = await fetch(`/api/users/${tgId}`)
    if (!res.ok) throw new Error()
    const user = await res.json()
    if (!user) return loadProfileLocal()
    return {
      name: user.name || '',
      phone: user.phone || '',
      telegram: user.telegram_username || '',
      country: user.country || '',
      city: user.city || '',
      address: user.address || '',
      zip: user.zip || '',
    }
  } catch {
    return loadProfileLocal()
  }
}

export async function saveProfile(profile) {
  const tgId = getTelegramId()

  saveProfileLocal(profile)

  try {
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegram_id: tgId,
        name: profile.name,
        phone: profile.phone,
        telegram_username: profile.telegram,
        country: profile.country,
        city: profile.city,
        address: profile.address,
        zip: profile.zip,
      }),
    })
  } catch { /* fallback already saved to localStorage */ }
}

// ── localStorage fallbacks ──

const ORDERS_KEY = 'gw_orders'
const PROFILE_KEY = 'gw_profile'

function loadOrdersLocal() {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]') } catch { return [] }
}

function saveOrderLocal(order) {
  const orders = loadOrdersLocal()
  orders.unshift(order)
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
}

const EMPTY_PROFILE = { name: '', phone: '', telegram: '', country: '', city: '', address: '', zip: '' }

function loadProfileLocal() {
  try {
    return { ...EMPTY_PROFILE, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') }
  } catch {
    return { ...EMPTY_PROFILE }
  }
}

function saveProfileLocal(profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}
