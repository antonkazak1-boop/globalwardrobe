import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Globe, ShieldCheck, Package, Sparkles } from 'lucide-react'
import Button from '../components/Button'
import Title from '../components/Title'

const slides = [
  {
    id: 1,
    icon: Globe,
    title: 'Мировой люкс у вас дома',
    description: 'Доставка от 7 дней с Farfetch, Mytheresa и бутиков Европы',
  },
  {
    id: 2,
    icon: ShieldCheck,
    title: '100% Аутентичность',
    description: 'Только оригиналы с полной проверкой перед отправкой',
  },
  {
    id: 3,
    icon: Package,
    title: 'Сервис под ключ',
    description: 'Выкуп, логистика и таможня — мы берем всё на себя',
  },
]

const Onboarding = () => {
  const [currentSlide, setCurrentSlide] = useState(0)
  const navigate = useNavigate()

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1)
    } else {
      // Сохраняем, что пользователь прошел онбординг
      localStorage.setItem('onboarding_completed', 'true')
      navigate('/home')
    }
  }

  const slideVariants = {
    enter: (direction) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
    },
    exit: (direction) => ({
      zIndex: 0,
      x: direction < 0 ? 300 : -300,
      opacity: 0,
    }),
  }

  return (
    <div className="min-h-screen bg-black flex flex-col items-center px-6 py-8 overflow-y-auto pb-28">
      <div className="w-full max-w-md flex flex-col flex-1">
        {/* Логотип/Название */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <Title>The Global Wardrobe</Title>
          <p className="text-gray-400 text-sm mt-2">Весь мир в вашем шкафу без границ</p>
        </motion.div>

        {/* Текст о распаковке — сразу под брендом, всегда на виду */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-6"
        >
          <div className="bg-gradient-to-br from-gray-900/90 to-gray-900/50 rounded-xl px-4 py-3.5 border border-luxury-gold-500/20 shadow-[0_0_24px_-8px_rgba(245,158,11,0.25)]">
            <div className="flex gap-3 items-start">
              <Sparkles
                size={20}
                className="text-luxury-gold-400 flex-shrink-0 mt-0.5"
                strokeWidth={2}
              />
              <p className="text-gray-200 text-sm leading-relaxed text-left">
                Ваша единственная задача — выбрать желаемую вещь. Все сложности с выкупом и доставкой мы берём на себя. Вам остаётся только самое приятное —
                <span className="text-luxury-gold-400 font-semibold"> распаковка</span>.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Слайдер */}
        <div className="relative h-72 sm:h-80 mb-6 overflow-hidden shrink-0">
          <AnimatePresence mode="wait" custom={1}>
            <motion.div
              key={currentSlide}
              custom={1}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: 'spring', stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
              }}
              className="absolute inset-0 flex flex-col items-center justify-center text-center"
            >
              {(() => {
                const Icon = slides[currentSlide].icon
                return (
                  <>
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring' }}
                      className="mb-8"
                    >
                      <Icon size={80} className="text-luxury-gold-500" />
                    </motion.div>
                    <h2 className="text-2xl font-bold mb-4 text-white">
                      {slides[currentSlide].title}
                    </h2>
                    <p className="text-gray-400 text-lg leading-relaxed">
                      {slides[currentSlide].description}
                    </p>
                  </>
                )
              })()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Индикаторы */}
        <div className="flex justify-center gap-2 mb-5">
          {slides.map((_, index) => (
            <motion.div
              key={index}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide
                  ? 'w-8 bg-luxury-gold-500'
                  : 'w-2 bg-gray-700'
              }`}
              initial={false}
              animate={{
                width: index === currentSlide ? 32 : 8,
              }}
            />
          ))}
        </div>

        {/* Кнопка */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-auto"
        >
          <Button
            onClick={nextSlide}
            className="w-full flex items-center justify-center gap-2"
          >
            {currentSlide < slides.length - 1 ? (
              <>
                Далее
                <ArrowRight size={20} />
              </>
            ) : (
              'Начать шопинг'
            )}
          </Button>
        </motion.div>
      </div>
    </div>
  )
}

export default Onboarding
