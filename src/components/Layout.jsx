import { useLocation, useNavigate } from 'react-router-dom'
import { Home, Shield, User } from 'lucide-react'
import { motion } from 'framer-motion'

const Layout = ({ children }) => {
  const location = useLocation()
  const navigate = useNavigate()
  
  const isOnboarding = location.pathname === '/'

  const navItems = [
    { path: '/home', icon: Home, label: 'Главная' },
    { path: '/guarantees', icon: Shield, label: 'Гарантии' },
    { path: '/profile', icon: User, label: 'Профиль' },
  ]

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <main className="flex-1 pb-20">
        {children}
      </main>
      
      {!isOnboarding && (
        <motion.nav
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-black border-t border-gray-800 z-50"
        >
          <div className="flex justify-around items-center h-16">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center justify-center gap-1 px-4 py-2 transition-colors ${
                    isActive ? 'text-luxury-gold-400' : 'text-gray-500'
                  }`}
                >
                  <Icon size={22} />
                  <span className="text-xs">{item.label}</span>
                </button>
              )
            })}
          </div>
        </motion.nav>
      )}
    </div>
  )
}

export default Layout
