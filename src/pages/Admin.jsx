import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package, Clock, Truck, CheckCircle, XCircle, RefreshCw,
  MessageSquare, Send, ArrowLeft, Search, BarChart3, Users,
  ExternalLink, ChevronDown, Loader2,
} from 'lucide-react'
import Title from '../components/Title'
import { getItemScreenshotSrc } from '../lib/itemScreenshot'

const STATUS_CONFIG = {
  pending:    { label: 'На рассмотрении', icon: Clock,       color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  processing: { label: 'В обработке',     icon: RefreshCw,   color: 'text-blue-400',   bg: 'bg-blue-400/10' },
  shipped:    { label: 'Отправлен',       icon: Truck,       color: 'text-purple-400', bg: 'bg-purple-400/10' },
  delivered:  { label: 'Доставлен',       icon: CheckCircle, color: 'text-green-400',  bg: 'bg-green-400/10' },
  cancelled:  { label: 'Отменён',         icon: XCircle,     color: 'text-red-400',    bg: 'bg-red-400/10' },
}

const api = (path, opts = {}) => {
  const adminId = localStorage.getItem('gw_admin_tg_id') || ''
  return fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-admin-tg-id': adminId, ...opts.headers },
  }).then((r) => {
    if (r.status === 403) throw new Error('forbidden')
    return r.json()
  })
}

// ══════════════════════════════════
// TABS
// ══════════════════════════════════

const TABS = [
  { id: 'orders', label: 'Заказы', icon: Package },
  { id: 'chat', label: 'Чат', icon: MessageSquare },
  { id: 'stats', label: 'Статистика', icon: BarChart3 },
]

const Admin = () => {
  const [authed, setAuthed] = useState(!!localStorage.getItem('gw_admin_tg_id'))
  const [authInput, setAuthInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState('orders')

  const handleLogin = async () => {
    const id = authInput.trim()
    if (!id) return
    localStorage.setItem('gw_admin_tg_id', id)
    try {
      await api('/api/admin/stats')
      setAuthed(true)
      setAuthError('')
    } catch {
      localStorage.removeItem('gw_admin_tg_id')
      setAuthError('Доступ запрещён. Проверьте Telegram ID.')
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-sm w-full"
        >
          <div className="text-center mb-8">
            <Title>Admin Panel</Title>
            <p className="text-gray-400 text-sm mt-2">Global Wardrobe</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-xs mb-1 block">Ваш Telegram ID</label>
              <input
                type="text"
                inputMode="numeric"
                value={authInput}
                onChange={(e) => setAuthInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                placeholder="Например: 123456789"
                className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500"
              />
            </div>
            {authError && <p className="text-red-400 text-xs">{authError}</p>}
            <button
              onClick={handleLogin}
              className="w-full py-3 bg-luxury-gold-500 text-black font-semibold rounded-lg"
            >
              Войти
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black px-4 py-4 pb-20">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <Title className="text-xl">Admin</Title>
          <button
            onClick={() => { localStorage.removeItem('gw_admin_tg_id'); setAuthed(false) }}
            className="text-gray-500 text-xs hover:text-gray-300"
          >
            Выйти
          </button>
        </div>

        {/* Табы */}
        <div className="flex gap-1 mb-5 bg-gray-900 rounded-lg p-1">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-xs font-medium transition-all ${
                  active ? 'bg-luxury-gold-500 text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon size={14} />
                {t.label}
              </button>
            )
          })}
        </div>

        {tab === 'orders' && <OrdersTab />}
        {tab === 'chat' && <ChatTab />}
        {tab === 'stats' && <StatsTab />}
      </div>
    </div>
  )
}

// ══════════════════════════════════
// ORDERS TAB
// ══════════════════════════════════

function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filter !== 'all') params.set('status', filter)
      if (search) params.set('search', search)
      const data = await api(`/api/admin/orders?${params}`)
      setOrders(data)
    } catch { /* */ }
    setLoading(false)
  }, [filter, search])

  useEffect(() => { loadOrders() }, [loadOrders])

  const handleStatusChange = async (orderId, newStatus) => {
    await api(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    })
    loadOrders()
    if (selected?.id === orderId) {
      setSelected((prev) => ({ ...prev, status: newStatus }))
    }
  }

  if (selected) {
    return (
      <OrderDetail
        order={selected}
        onBack={() => { setSelected(null); loadOrders() }}
        onStatusChange={(s) => handleStatusChange(selected.id, s)}
      />
    )
  }

  return (
    <div>
      {/* Фильтры */}
      <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
        {['all', ...Object.keys(STATUS_CONFIG)].map((s) => {
          const cfg = STATUS_CONFIG[s]
          const active = filter === s
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                active
                  ? 'bg-luxury-gold-500 text-black'
                  : 'bg-gray-900 text-gray-400 hover:text-white'
              }`}
            >
              {s === 'all' ? 'Все' : cfg.label}
            </button>
          )
        })}
      </div>

      {/* Поиск */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по имени, телефону..."
          className="w-full pl-9 pr-3 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 size={24} className="animate-spin text-gray-500" />
        </div>
      ) : orders.length === 0 ? (
        <p className="text-gray-500 text-center py-12">Нет заказов</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
            const StatusIcon = cfg.icon
            return (
              <motion.button
                key={order.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setSelected(order)}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg p-4 text-left hover:border-gray-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-medium text-sm">#{order.id}</span>
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${cfg.bg} ${cfg.color}`}>
                        <StatusIcon size={12} />
                        {cfg.label}
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm truncate">
                      {order.user_name || 'Без имени'} · {order.user_phone || '—'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-gray-500 text-xs">{order.created_at?.slice(0, 10)}</p>
                    <p className="text-luxury-gold-400 text-xs mt-0.5">
                      {order.items?.length || 0} шт.
                    </p>
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Order Detail ──

function OrderDetail({ order, onBack, onStatusChange }) {
  const [statusOpen, setStatusOpen] = useState(false)
  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
      <button onClick={onBack} className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm mb-4">
        <ArrowLeft size={16} /> Назад
      </button>

      {/* Шапка */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-semibold">Заказ #{order.id}</h3>
          <span className="text-gray-500 text-xs">{order.created_at}</span>
        </div>

        {/* Статус selector */}
        <div className="relative mb-4">
          <button
            onClick={() => setStatusOpen(!statusOpen)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm w-full justify-between ${cfg.bg} border border-gray-700`}
          >
            <span className={cfg.color}>{cfg.label}</span>
            <ChevronDown size={16} className="text-gray-400" />
          </button>
          <AnimatePresence>
            {statusOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-gray-700 rounded-lg overflow-hidden z-10"
              >
                {Object.entries(STATUS_CONFIG).map(([key, c]) => {
                  const Icon = c.icon
                  return (
                    <button
                      key={key}
                      onClick={() => { onStatusChange(key); setStatusOpen(false) }}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-gray-800 transition-colors ${
                        key === order.status ? 'bg-gray-800' : ''
                      }`}
                    >
                      <Icon size={14} className={c.color} />
                      <span className={c.color}>{c.label}</span>
                    </button>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Клиент */}
        <div className="space-y-1 text-sm">
          <p className="text-gray-400">
            <span className="text-white">{order.user_name || 'Без имени'}</span>
            {order.user_phone && ` · ${order.user_phone}`}
            {order.user_tg_username && ` · @${order.user_tg_username}`}
          </p>
          {(order.address || order.city || order.country) && (
            <p className="text-gray-500 text-xs">
              {[order.address, order.city, order.country, order.zip].filter(Boolean).join(', ')}
            </p>
          )}
        </div>
      </div>

      {/* Товары */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-gray-800">
          <h4 className="text-white text-sm font-medium">Товары ({order.items?.length || 0})</h4>
        </div>
        <div className="divide-y divide-gray-800">
          {order.items?.map((item) => (
            <div key={item.id} className="px-4 py-3">
              <div className="flex justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-white text-sm truncate">{item.title || 'Без названия'}</p>
                  {item.url && (
                    <a href={item.url} target="_blank" rel="noreferrer"
                       className="text-gray-500 text-xs flex items-center gap-1 hover:text-gray-400">
                      <ExternalLink size={10} />
                      {(() => { try { return new URL(item.url).hostname } catch { return item.url } })()}
                    </a>
                  )}
                </div>
                {item.price != null && (
                  <span className="text-luxury-gold-400 text-sm whitespace-nowrap">
                    {item.price} {item.currency || 'EUR'}
                  </span>
                )}
              </div>
              {(item.size || item.color) && (
                <div className="flex gap-3 mt-1 text-xs text-gray-400">
                  {item.size && <span>Размер: {item.size}</span>}
                  {item.color && <span>Цвет: {item.color}</span>}
                </div>
              )}
              {(item.item_note || item.itemNote) && (
                <p className="text-amber-200/90 text-xs mt-2 leading-relaxed">
                  <span className="text-gray-500">Комментарий клиента: </span>
                  {item.item_note || item.itemNote}
                </p>
              )}
              {getItemScreenshotSrc(item) && (
                <a
                  href={getItemScreenshotSrc(item)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block"
                >
                  <img
                    src={getItemScreenshotSrc(item)}
                    alt="Скриншот"
                    className="max-h-32 rounded-lg border border-gray-700 object-contain bg-black"
                  />
                  <span className="text-luxury-gold-500/80 text-xs mt-1 block">Скриншот клиента</span>
                </a>
              )}
            </div>
          ))}
        </div>
      </div>

      {order.comment && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3">
          <p className="text-gray-400 text-xs mb-1">Комментарий</p>
          <p className="text-white text-sm">{order.comment}</p>
        </div>
      )}
    </motion.div>
  )
}

// ══════════════════════════════════
// CHAT TAB
// ══════════════════════════════════

function ChatTab() {
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef(null)
  const pollRef = useRef(null)

  useEffect(() => {
    api('/api/admin/users').then(setUsers).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const loadMessages = useCallback(async (userId) => {
    const msgs = await api(`/api/admin/messages/${userId}`)
    setMessages(msgs)
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }, [])

  useEffect(() => {
    if (!selectedUser) return
    loadMessages(selectedUser.id)

    pollRef.current = setInterval(() => loadMessages(selectedUser.id), 5000)
    return () => clearInterval(pollRef.current)
  }, [selectedUser, loadMessages])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || !selectedUser) return
    setInput('')
    await api('/api/admin/messages', {
      method: 'POST',
      body: JSON.stringify({ user_id: selectedUser.id, text }),
    })
    loadMessages(selectedUser.id)
  }

  if (selectedUser) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col" style={{ height: 'calc(100vh - 200px)' }}>
        <button onClick={() => { setSelectedUser(null); clearInterval(pollRef.current) }}
                className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm mb-3">
          <ArrowLeft size={16} />
          {selectedUser.name || 'Клиент'} {selectedUser.telegram_username && `(@${selectedUser.telegram_username})`}
        </button>

        {/* Сообщения */}
        <div className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1">
          {messages.length === 0 && (
            <p className="text-gray-600 text-center py-8 text-sm">Нет сообщений</p>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                msg.sender === 'admin'
                  ? 'bg-luxury-gold-500/20 text-luxury-gold-100 rounded-br-sm'
                  : 'bg-gray-800 text-gray-200 rounded-bl-sm'
              }`}>
                <p>{msg.text}</p>
                <p className={`text-xs mt-1 ${msg.sender === 'admin' ? 'text-luxury-gold-500/50' : 'text-gray-600'}`}>
                  {msg.created_at?.slice(11, 16)}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Ввод */}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Написать клиенту..."
            className="flex-1 px-3 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500"
          />
          <button onClick={handleSend} disabled={!input.trim()}
                  className="px-4 bg-luxury-gold-500 text-black rounded-lg disabled:opacity-40">
            <Send size={18} />
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <div>
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-gray-500" /></div>
      ) : users.length === 0 ? (
        <p className="text-gray-500 text-center py-12">Нет клиентов</p>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => setSelectedUser(user)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg p-3 text-left hover:border-gray-700 transition-colors flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                <Users size={18} className="text-gray-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm truncate">{user.name || 'Без имени'}</p>
                <p className="text-gray-500 text-xs truncate">
                  {user.telegram_username ? `@${user.telegram_username}` : `ID: ${user.telegram_id}`}
                  {user.order_count > 0 && ` · ${user.order_count} заказов`}
                </p>
              </div>
              {user.unread_count > 0 && (
                <span className="w-5 h-5 rounded-full bg-luxury-gold-500 text-black text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {user.unread_count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════
// STATS TAB
// ══════════════════════════════════

function StatsTab() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api('/api/admin/stats').then(setStats).catch(() => {})
  }, [])

  if (!stats) {
    return <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-gray-500" /></div>
  }

  const cards = [
    { label: 'Всего заказов',  value: stats.total,      color: 'text-white' },
    { label: 'На рассмотрении', value: stats.pending,    color: 'text-yellow-400' },
    { label: 'В обработке',     value: stats.processing, color: 'text-blue-400' },
    { label: 'Отправлено',      value: stats.shipped,    color: 'text-purple-400' },
    { label: 'Доставлено',      value: stats.delivered,  color: 'text-green-400' },
    { label: 'Отменено',        value: stats.cancelled,  color: 'text-red-400' },
    { label: 'Клиентов',        value: stats.users,      color: 'text-luxury-gold-400' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <p className="text-gray-500 text-xs mb-1">{c.label}</p>
          <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
        </div>
      ))}
    </div>
  )
}

export default Admin
