import { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Link2, Plus, Trash2, Loader2, ShoppingBag, ChevronDown, ChevronUp,
  AlertCircle, ExternalLink, ArrowRight, ArrowLeft, User, MapPin, Send,
  ImagePlus, X,
} from 'lucide-react'
import Title from '../components/Title'
import Button from '../components/Button'
import { saveOrder, loadProfile, saveProfile } from '../lib/orders'

let nextId = 1

const Home = () => {
  const navigate = useNavigate()
  const addProductRef = useRef(null)
  const urlInputRef = useRef(null)

  // Шаг: 'cart' → 'checkout'
  const [step, setStep] = useState('cart')

  // Корзина
  const [urlInput, setUrlInput] = useState('')
  const [items, setItems] = useState([])
  const [comment, setComment] = useState('')

  // Контактные данные — предзаполняем из сохранённого профиля
  const [contact, setContact] = useState({ name: '', phone: '', telegram: '', country: '', city: '', address: '', zip: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loadProfile().then(setContact)
  }, [])

  // ---- Корзина: добавить товар ----
  const addItem = useCallback(async () => {
    const url = urlInput.trim()
    if (!url) return

    const id = nextId++
    const newItem = {
      id, url, title: '', price: '', currency: '', image: null,
      size: '', color: '', itemNote: '', screenshotDataUrl: null, parseStatus: 'loading', expanded: true,
    }

    setItems((prev) => [...prev, newItem])
    setUrlInput('')

    try {
      const resp = await fetch('/api/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const data = await resp.json()
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                title: data.title || '',
                price: data.price != null ? String(data.price) : '',
                currency: data.currency || '',
                image: data.image || null,
                parseStatus: data.source === 'none' ? 'failed' : 'ok',
              }
            : item
        )
      )
    } catch {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, parseStatus: 'failed' } : item
        )
      )
    }
  }, [urlInput])

  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    )
  }

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const toggleExpand = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, expanded: !item.expanded } : item
      )
    )
  }

  const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024

  const handleScreenshotPick = (itemId, file) => {
    if (!file || !file.type.startsWith('image/')) return
    if (file.size > MAX_SCREENSHOT_BYTES) {
      window.alert('Файл слишком большой. Максимум 5 МБ.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateItem(itemId, 'screenshotDataUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const totalPrice = items.reduce((sum, item) => {
    const p = parseFloat(item.price)
    return sum + (isNaN(p) ? 0 : p)
  }, 0)

  // ---- Контакты ----
  const updateContact = (field, value) => {
    setContact((prev) => ({ ...prev, [field]: value }))
  }

  const isContactValid =
    contact.name.trim() &&
    contact.phone.trim() &&
    contact.country.trim() &&
    contact.city.trim() &&
    contact.address.trim()

  // ---- Оформление ----
  const handleSubmit = async () => {
    if (items.length === 0 || !isContactValid) return
    setIsSubmitting(true)

    const order = {
      id: Date.now(),
      comment,
      contact: { ...contact },
      items: items.map(({ url, title, price, currency, size, color, itemNote, screenshotDataUrl }) => {
        const note = (itemNote || '').trim()
        return {
          url, title,
          price: price ? parseFloat(price) : null,
          currency, size, color,
          ...(note ? { item_note: note, itemNote: note } : {}),
          ...(screenshotDataUrl ? { screenshot_data: screenshotDataUrl, screenshotDataUrl } : {}),
        }
      }),
    }

    await saveOrder(order)
    await saveProfile(contact)

    setTimeout(() => {
      setIsSubmitting(false)
      setItems([])
      setComment('')
      setStep('cart')
      navigate('/profile')
    }, 600)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addItem()
    }
  }

  const scrollToAddProduct = () => {
    addProductRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => urlInputRef.current?.focus(), 350)
  }

  const inputClass =
    'w-full px-3 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors'
  const labelClass = 'text-gray-400 text-xs mb-1 block'

  // =============================================
  // ШАГ 1: КОРЗИНА
  // =============================================
  if (step === 'cart') {
    return (
      <div className="min-h-screen bg-black px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md mx-auto"
        >
          {/* Брендинг */}
          <div className="mb-8 text-center">
            <Title className="text-3xl">Global Wardrobe</Title>
            <p className="text-gray-400 text-sm mt-1.5 tracking-wide">
              Шопинг без границ
            </p>
          </div>

          {/* Поле ввода URL */}
          <div className="mb-6" ref={addProductRef}>
            <label className="block text-gray-300 text-sm mb-2">
              {items.length === 0
                ? 'Вставьте ссылку на товар'
                : 'Добавить ещё товар'}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />
                <input
                  ref={urlInputRef}
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    items.length === 0
                      ? 'Вставьте ссылку с Zara, Farfetch...'
                      : 'Ссылка на следующий товар...'
                  }
                  className="w-full pl-10 pr-3 py-3 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors"
                />
              </div>
              <button
                onClick={addItem}
                disabled={!urlInput.trim()}
                className="flex-shrink-0 px-4 bg-luxury-gold-500 text-black rounded-lg disabled:opacity-40 transition-opacity"
              >
                <Plus size={20} />
              </button>
            </div>
            <p className="text-gray-600 text-xs mt-1.5">
              {items.length === 0
                ? 'Zara, Farfetch, Mytheresa, бутики Европы и др.'
                : 'Можно добавить несколько товаров в один заказ'}
            </p>
          </div>

          {/* Счётчик корзины */}
          {items.length > 0 && (
            <div className="flex items-center gap-2 mb-3 px-1">
              <ShoppingBag size={16} className="text-luxury-gold-400" />
              <span className="text-white text-sm font-medium">
                В корзине: {items.length}{' '}
                {items.length === 1 ? 'товар' : items.length < 5 ? 'товара' : 'товаров'}
              </span>
            </div>
          )}

          {/* Корзина */}
          <AnimatePresence>
            {items.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.25 }}
                className="mb-3"
              >
                <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
                  {/* Шапка строки */}
                  <div className="flex items-center gap-2 p-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt=""
                        className="w-12 h-12 rounded object-cover flex-shrink-0 bg-gray-800"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <ShoppingBag size={18} className="text-gray-600" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      {item.parseStatus === 'loading' ? (
                        <div className="flex items-center gap-2 text-gray-400 text-sm">
                          <Loader2 size={14} className="animate-spin" />
                          <span>Загрузка...</span>
                        </div>
                      ) : (
                        <>
                          <p className="text-white text-sm truncate">
                            {item.title || 'Без названия'}
                          </p>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-gray-500 text-xs truncate flex items-center gap-1 hover:text-gray-400"
                          >
                            <ExternalLink size={10} />
                            {(() => {
                              try { return new URL(item.url).hostname } catch { return item.url }
                            })()}
                          </a>
                        </>
                      )}
                    </div>

                    {item.price && (
                      <span className="text-luxury-gold-400 text-sm font-medium whitespace-nowrap">
                        {item.price} {item.currency || '€'}
                      </span>
                    )}

                    <button
                      onClick={() => toggleExpand(item.id)}
                      className="text-gray-500 p-1"
                    >
                      {item.expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>

                  {/* Раскрытые поля */}
                  <AnimatePresence>
                    {item.expanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-3 space-y-3 border-t border-gray-800 pt-3">
                          {item.parseStatus === 'failed' && (
                            <div className="flex items-center gap-2 text-amber-400 text-xs">
                              <AlertCircle size={14} />
                              <span>Не удалось загрузить — заполните вручную</span>
                            </div>
                          )}

                          <div>
                            <label className={labelClass}>Название товара</label>
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                              placeholder="Например: Футболка из хлопка"
                              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors"
                            />
                          </div>

                          <div className="flex gap-2">
                            <div className="flex-1">
                              <label className={labelClass}>Цена</label>
                              <input
                                type="number"
                                inputMode="decimal"
                                value={item.price}
                                onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors"
                              />
                            </div>
                            <div className="w-20">
                              <label className={labelClass}>Валюта</label>
                              <select
                                value={item.currency || 'EUR'}
                                onChange={(e) => updateItem(item.id, 'currency', e.target.value)}
                                className="w-full px-2 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-luxury-gold-500"
                              >
                                <option value="EUR">EUR</option>
                                <option value="USD">USD</option>
                                <option value="GBP">GBP</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className={labelClass}>Комментарий к этому товару (необязательно)</label>
                            <textarea
                              value={item.itemNote}
                              onChange={(e) => updateItem(item.id, 'itemNote', e.target.value)}
                              placeholder="Например: нужен именно этот принт, не другой"
                              rows={2}
                              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors resize-none"
                            />
                          </div>

                          <div>
                            <label className={labelClass}>Скриншот страницы (по желанию)</label>
                            <p className="text-gray-600 text-xs mb-2">
                              Снимок экрана с сайта помогает байеру увидеть цену и вариант товара.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="sr-only"
                                id={`screenshot-${item.id}`}
                                onChange={(e) => {
                                  const f = e.target.files?.[0]
                                  if (f) handleScreenshotPick(item.id, f)
                                  e.target.value = ''
                                }}
                              />
                              <label
                                htmlFor={`screenshot-${item.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 text-xs cursor-pointer hover:border-luxury-gold-500/50 transition-colors"
                              >
                                <ImagePlus size={14} className="text-luxury-gold-400" />
                                {item.screenshotDataUrl ? 'Заменить фото' : 'Прикрепить скриншот'}
                              </label>
                              {item.screenshotDataUrl && (
                                <button
                                  type="button"
                                  onClick={() => updateItem(item.id, 'screenshotDataUrl', null)}
                                  className="inline-flex items-center gap-1 px-2 py-2 text-gray-500 text-xs hover:text-red-400"
                                >
                                  <X size={14} />
                                  Убрать
                                </button>
                              )}
                            </div>
                            {item.screenshotDataUrl && (
                              <div className="mt-2 relative inline-block max-w-full">
                                <img
                                  src={item.screenshotDataUrl}
                                  alt="Скриншот"
                                  className="max-h-36 rounded-lg border border-gray-700 object-contain bg-black"
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <div className="flex-1">
                              <label className={labelClass}>Размер</label>
                              <input
                                type="text"
                                value={item.size}
                                onChange={(e) => updateItem(item.id, 'size', e.target.value)}
                                placeholder="M, 38, ..."
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors"
                              />
                            </div>
                            <div className="flex-1">
                              <label className={labelClass}>Цвет</label>
                              <input
                                type="text"
                                value={item.color}
                                onChange={(e) => updateItem(item.id, 'color', e.target.value)}
                                placeholder="Черный"
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm placeholder-gray-600 focus:outline-none focus:border-luxury-gold-500 transition-colors"
                              />
                            </div>
                          </div>

                          <button
                            onClick={() => removeItem(item.id)}
                            className="flex items-center gap-1.5 text-red-400 text-xs hover:text-red-300 transition-colors"
                          >
                            <Trash2 size={14} />
                            Удалить
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Итог + кнопка «Далее» */}
          {items.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 space-y-4"
            >
              {totalPrice > 0 && (
                <div className="flex justify-between items-baseline px-1">
                  <span className="text-gray-400 text-sm">
                    Ориентировочный итог ({items.length}{' '}
                    {items.length === 1 ? 'товар' : items.length < 5 ? 'товара' : 'товаров'})
                  </span>
                  <span className="text-luxury-gold-400 font-semibold text-lg">
                    ~{totalPrice.toFixed(2)} €
                  </span>
                </div>
              )}

              <Button variant="muted" onClick={scrollToAddProduct} className="w-full">
                <span className="flex items-center justify-center gap-2">
                  <Plus size={18} />
                  Добавить ещё товар
                </span>
              </Button>

              <Button
                onClick={() => setStep('checkout')}
                className="w-full"
              >
                <span className="flex items-center justify-center gap-2">
                  Далее: данные для доставки
                  <ArrowRight size={18} />
                </span>
              </Button>
            </motion.div>
          )}

          {/* Пустое состояние — подсказки */}
          {items.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-10"
            >
              <div className="text-center mb-8">
                <ShoppingBag size={44} className="mx-auto text-gray-700 mb-3" />
                <p className="text-gray-400 text-sm">
                  Скопируйте ссылку на любой товар
                </p>
                <p className="text-gray-400 text-sm">
                  и вставьте в поле выше
                </p>
              </div>
              <div className="space-y-2 text-center text-gray-600 text-xs">
                <p>Доставка от 7 дней  ·  100% аутентичность</p>
                <p>Можно собрать несколько товаров в один заказ</p>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    )
  }

  // =============================================
  // ШАГ 2: КОНТАКТНЫЕ ДАННЫЕ И АДРЕС
  // =============================================
  return (
    <div className="min-h-screen bg-black px-4 py-6">
      <motion.div
        key="checkout"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-md mx-auto"
      >
        {/* Кнопка назад */}
        <button
          onClick={() => setStep('cart')}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Назад к корзине
        </button>

        <div className="mb-6">
          <Title>Оформление заказа</Title>
        </div>

        {/* Краткая корзина */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-gray-400 text-sm">
              {items.length}{' '}
              {items.length === 1 ? 'товар' : items.length < 5 ? 'товара' : 'товаров'}
            </span>
            {totalPrice > 0 && (
              <span className="text-luxury-gold-400 font-semibold">
                ~{totalPrice.toFixed(2)} €
              </span>
            )}
          </div>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id}>
                <p className="text-gray-500 text-xs truncate">
                  {item.title || (() => { try { return new URL(item.url).hostname } catch { return item.url } })()}
                  {item.price && ` — ${item.price} ${item.currency || '€'}`}
                </p>
                {item.itemNote?.trim() && (
                  <p className="text-gray-600 text-xs mt-0.5 pl-0 italic line-clamp-2">
                    {item.itemNote.trim()}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Контактные данные */}
        <div className="space-y-5">
          <div>
            <h3 className="text-white font-semibold text-sm flex items-center gap-2 mb-3">
              <User size={16} className="text-luxury-gold-400" />
              Контактные данные
            </h3>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Имя и фамилия *</label>
                <input
                  type="text"
                  value={contact.name}
                  onChange={(e) => updateContact('name', e.target.value)}
                  placeholder="Иван Иванов"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Телефон *</label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={contact.phone}
                  onChange={(e) => updateContact('phone', e.target.value)}
                  placeholder="+7 999 123 45 67"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Telegram (необязательно)</label>
                <input
                  type="text"
                  value={contact.telegram}
                  onChange={(e) => updateContact('telegram', e.target.value)}
                  placeholder="@username"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Адрес доставки */}
          <div>
            <h3 className="text-white font-semibold text-sm flex items-center gap-2 mb-3">
              <MapPin size={16} className="text-luxury-gold-400" />
              Адрес доставки
            </h3>
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className={labelClass}>Страна *</label>
                  <input
                    type="text"
                    value={contact.country}
                    onChange={(e) => updateContact('country', e.target.value)}
                    placeholder="Россия"
                    className={inputClass}
                  />
                </div>
                <div className="flex-1">
                  <label className={labelClass}>Город *</label>
                  <input
                    type="text"
                    value={contact.city}
                    onChange={(e) => updateContact('city', e.target.value)}
                    placeholder="Москва"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Адрес (улица, дом, квартира) *</label>
                <input
                  type="text"
                  value={contact.address}
                  onChange={(e) => updateContact('address', e.target.value)}
                  placeholder="ул. Примерная, д. 1, кв. 10"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Почтовый индекс</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={contact.zip}
                  onChange={(e) => updateContact('zip', e.target.value)}
                  placeholder="123456"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Комментарий */}
          <div>
            <label className={labelClass}>Комментарий к заказу (необязательно)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Дополнительные пожелания..."
              rows={2}
              className={`${inputClass} resize-none`}
            />
          </div>

          {/* Кнопка отправки */}
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !isContactValid}
            className="w-full"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={18} className="animate-spin" />
                Оформляем...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Send size={18} />
                Отправить заказ
              </span>
            )}
          </Button>

          {!isContactValid && (
            <p className="text-gray-600 text-xs text-center">
              Заполните обязательные поля, отмеченные *
            </p>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default Home
