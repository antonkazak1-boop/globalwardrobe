import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Clock, Package, ExternalLink, User, MapPin, Pencil, Check, Phone, Send,
  RefreshCw, Truck, CheckCircle, XCircle, Loader2,
} from 'lucide-react'

const STATUS_MAP = {
  pending:     { label: 'На рассмотрении', icon: Clock,       color: 'text-yellow-400' },
  processing:  { label: 'В обработке',     icon: RefreshCw,   color: 'text-blue-400' },
  shipped:     { label: 'Отправлен',       icon: Truck,       color: 'text-purple-400' },
  delivered:   { label: 'Доставлен',       icon: CheckCircle, color: 'text-green-400' },
  cancelled:   { label: 'Отменён',         icon: XCircle,     color: 'text-red-400' },
  'На рассмотрении': { label: 'На рассмотрении', icon: Clock, color: 'text-yellow-400' },
}
import Title from '../components/Title'
import Button from '../components/Button'
import { loadOrders, loadProfile, saveProfile } from '../lib/orders'
import { getTelegramUser } from '../lib/telegram'
import { getItemScreenshotSrc } from '../lib/itemScreenshot'

const inputClass =
  'w-full px-3 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors'
const labelClass = 'text-gray-400 text-xs mb-1 block'

const EMPTY_PROFILE = { name: '', phone: '', telegram: '', country: '', city: '', address: '', zip: '' }

const Profile = () => {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  const tgUser = getTelegramUser()

  useEffect(() => {
    Promise.all([loadOrders(), loadProfile()])
      .then(([o, p]) => { setOrders(o); setProfile(p) })
      .finally(() => setLoading(false))
  }, [])

  const updateField = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    await saveProfile(profile)
    setEditing(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const hasProfileData =
    profile.name || profile.phone || profile.country || profile.city || profile.address

  return (
    <div className="min-h-screen bg-black px-4 py-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto"
      >
        <div className="mb-6">
          <Title>Профиль</Title>
        </div>

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-gray-500" />
          </div>
        )}

        {/* ================================= */}
        {/* Секция: Мои данные                */}
        {/* ================================= */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden mb-6"
        >
          {/* Шапка */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <User size={16} className="text-luxury-gold-400" />
              Мои данные
            </h2>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="text-luxury-gold-400 text-xs flex items-center gap-1 hover:text-luxury-gold-300 transition-colors"
              >
                <Pencil size={12} />
                Изменить
              </button>
            ) : (
              <button
                onClick={handleSave}
                className="text-green-400 text-xs flex items-center gap-1 hover:text-green-300 transition-colors"
              >
                <Check size={12} />
                Сохранить
              </button>
            )}
          </div>

          <div className="px-4 py-4">
            {/* Telegram ID */}
            {tgUser && (
              <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-gray-800/50 rounded-lg">
                <Send size={14} className="text-luxury-gold-400" />
                <span className="text-gray-400 text-xs">Telegram:</span>
                <span className="text-white text-xs font-medium">
                  {tgUser.first_name}
                  {tgUser.last_name ? ` ${tgUser.last_name}` : ''}
                  {tgUser.username ? ` (@${tgUser.username})` : ''}
                </span>
                <span className="text-gray-600 text-xs ml-auto">ID: {tgUser.id}</span>
              </div>
            )}

            {editing ? (
              /* Режим редактирования */
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Имя и фамилия</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="Иван Иванов"
                    className={inputClass}
                  />
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className={labelClass}>Телефон</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={profile.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="+7 999 123 45 67"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex-1">
                    <label className={labelClass}>Telegram</label>
                    <input
                      type="text"
                      value={profile.telegram}
                      onChange={(e) => updateField('telegram', e.target.value)}
                      placeholder="@username"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="border-t border-gray-800 pt-3 mt-1">
                  <h4 className="text-white text-xs font-medium flex items-center gap-1.5 mb-3">
                    <MapPin size={13} className="text-luxury-gold-400" />
                    Адрес доставки
                  </h4>
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className={labelClass}>Страна</label>
                        <input
                          type="text"
                          value={profile.country}
                          onChange={(e) => updateField('country', e.target.value)}
                          placeholder="Россия"
                          className={inputClass}
                        />
                      </div>
                      <div className="flex-1">
                        <label className={labelClass}>Город</label>
                        <input
                          type="text"
                          value={profile.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          placeholder="Москва"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Адрес (улица, дом, квартира)</label>
                      <input
                        type="text"
                        value={profile.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="ул. Примерная, д. 1, кв. 10"
                        className={inputClass}
                      />
                    </div>
                    <div className="w-32">
                      <label className={labelClass}>Индекс</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={profile.zip}
                        onChange={(e) => updateField('zip', e.target.value)}
                        placeholder="123456"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Режим просмотра */
              <div>
                {hasProfileData ? (
                  <div className="space-y-2.5">
                    {profile.name && (
                      <div className="flex items-center gap-2.5">
                        <User size={14} className="text-gray-500" />
                        <span className="text-white text-sm">{profile.name}</span>
                      </div>
                    )}
                    {profile.phone && (
                      <div className="flex items-center gap-2.5">
                        <Phone size={14} className="text-gray-500" />
                        <span className="text-gray-300 text-sm">{profile.phone}</span>
                        {profile.telegram && (
                          <span className="text-gray-500 text-xs">· {profile.telegram}</span>
                        )}
                      </div>
                    )}
                    {(profile.country || profile.city || profile.address) && (
                      <div className="flex items-start gap-2.5">
                        <MapPin size={14} className="text-gray-500 mt-0.5" />
                        <span className="text-gray-300 text-sm">
                          {[profile.address, profile.city, profile.country, profile.zip]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-gray-500 text-sm mb-2">Данные не заполнены</p>
                    <button
                      onClick={() => setEditing(true)}
                      className="text-luxury-gold-400 text-sm underline underline-offset-2 hover:text-luxury-gold-300 transition-colors"
                    >
                      Заполнить сейчас
                    </button>
                  </div>
                )}
              </div>
            )}

            {saved && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-green-400 text-xs text-center mt-3"
              >
                Данные сохранены
              </motion.p>
            )}
          </div>
        </motion.div>

        {/* ================================= */}
        {/* Секция: Заказы                    */}
        {/* ================================= */}
        <div className="mb-4">
          <h2 className="text-white font-semibold text-sm flex items-center gap-2">
            <Package size={16} className="text-luxury-gold-400" />
            Мои заказы
          </h2>
        </div>

        {orders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <Package className="mx-auto text-gray-700 mb-4" size={48} />
            <p className="text-gray-400 mb-1">У вас пока нет заказов</p>
            <p className="text-gray-600 text-sm mb-5">
              Создайте первый заказ на главной странице
            </p>
            <Button onClick={() => navigate('/home')} variant="outline">
              Перейти к заказу
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, idx) => {
              const orderTotal = order.items.reduce((s, item) => {
                const p = parseFloat(item.price)
                return s + (isNaN(p) ? 0 : p)
              }, 0)

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden"
                >
                  <div className="flex items-center justify-between p-4 border-b border-gray-800">
                    <div className="flex items-center gap-2">
                      {(() => {
                        const s = STATUS_MAP[order.status] || STATUS_MAP.pending
                        const Icon = s.icon
                        return (<>
                          <Icon className={s.color} size={18} />
                          <span className={`font-medium text-sm ${s.color}`}>{s.label}</span>
                        </>)
                      })()}
                    </div>
                    <span className="text-gray-500 text-xs">
                      {order.created_at?.slice(0, 10) || order.date || ''}
                    </span>
                  </div>

                  <div className="divide-y divide-gray-800">
                    {order.items.map((item, i) => (
                      <div key={i} className="px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-white text-sm truncate">
                              {item.title || 'Без названия'}
                            </p>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-gray-500 text-xs flex items-center gap-1 hover:text-gray-400 mt-0.5"
                            >
                              <ExternalLink size={10} />
                              {(() => {
                                try { return new URL(item.url).hostname } catch { return item.url }
                              })()}
                            </a>
                          </div>
                          {item.price != null && (
                            <span className="text-luxury-gold-400 text-sm font-medium whitespace-nowrap">
                              {item.price} {item.currency || '€'}
                            </span>
                          )}
                        </div>
                        {(item.size || item.color) && (
                          <div className="flex gap-3 mt-2 text-xs text-gray-400">
                            {item.size && <span>Размер: {item.size}</span>}
                            {item.color && <span>Цвет: {item.color}</span>}
                          </div>
                        )}
                        {(item.item_note || item.itemNote) && (
                          <p className="text-gray-500 text-xs mt-2 leading-relaxed">
                            <span className="text-gray-600">Комментарий: </span>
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
                              className="max-h-28 rounded-lg border border-gray-700 object-contain bg-black"
                            />
                            <span className="text-luxury-gold-500/80 text-xs mt-1 block">Открыть скриншот</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="px-4 py-3 border-t border-gray-800 bg-gray-900/50">
                    <div className="flex justify-between items-baseline">
                      <span className="text-gray-500 text-xs">
                        {order.items.length}{' '}
                        {order.items.length === 1
                          ? 'товар'
                          : order.items.length < 5
                            ? 'товара'
                            : 'товаров'}
                      </span>
                      {orderTotal > 0 && (
                        <span className="text-white text-sm font-medium">
                          ~{orderTotal.toFixed(2)} €
                        </span>
                      )}
                    </div>
                    {order.comment && (
                      <p className="text-gray-500 text-xs mt-2 italic">{order.comment}</p>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}

        {/* Статистика */}
        {orders.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-6 bg-gray-900 rounded-lg p-4 border border-gray-800"
          >
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Всего заказов</span>
              <span className="text-white">{orders.length}</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-500">Всего товаров</span>
              <span className="text-luxury-gold-400">
                {orders.reduce((s, o) => s + o.items.length, 0)}
              </span>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}

export default Profile
