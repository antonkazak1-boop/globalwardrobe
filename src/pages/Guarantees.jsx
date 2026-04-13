import { motion } from 'framer-motion'
import { Plane, RotateCcw, AlertTriangle } from 'lucide-react'
import Title from '../components/Title'

const Guarantees = () => {
  return (
    <div className="min-h-screen bg-black px-4 py-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto"
      >
        {/* Брендинг */}
        <div className="text-center mb-8">
          <Title className="text-3xl">The Global Wardrobe</Title>
          <p className="text-gray-400 text-sm mt-1.5 tracking-wide">
            Шопинг без границ
          </p>
        </div>

        <div className="space-y-4">

          {/* Скорость */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="bg-gray-900 rounded-xl p-5 border border-gray-800"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-luxury-gold-500/10 flex items-center justify-center flex-shrink-0">
                <Plane size={20} className="text-luxury-gold-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-semibold mb-1.5">Скорость</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Доставка в Россию занимает от 10 дней с момента поступления вашей посылки в наш логистический центр в Эстонии.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Возврат */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gray-900 rounded-xl p-5 border border-gray-800"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-luxury-gold-500/10 flex items-center justify-center flex-shrink-0">
                <RotateCcw size={20} className="text-luxury-gold-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-semibold mb-1.5">Уникальная опция возврата</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  В отличие от большинства сервисов, мы сохраняем для вас возможность возврата (14–30 дней), если вещь не подошла.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Обратите внимание */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-amber-500/5 rounded-xl p-5 border border-amber-500/20"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={20} className="text-amber-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-semibold mb-1.5">Обратите внимание</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  На данном этапе мы работаем со всеми категориями одежды и аксессуаров, кроме обуви.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Футер */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-10 text-center text-gray-600 text-xs space-y-1 pb-4"
        >
          <p>The Global Wardrobe · Эстония, Таллин</p>
          <p>Выкуп · Логистика · Таможня — всё включено</p>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default Guarantees
