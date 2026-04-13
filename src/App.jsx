import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/Layout'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Guarantees from './pages/Guarantees'
import Profile from './pages/Profile'
import Admin from './pages/Admin'

function AppRoutes() {
  const location = useLocation()
  const forceOnboarding =
    new URLSearchParams(location.search).get('onboarding') === '1'
  const hasCompletedOnboarding =
    !forceOnboarding && localStorage.getItem('onboarding_completed') === 'true'

  if (location.pathname === '/admin') {
    return <Admin />
  }

  return (
    <Layout>
      <Routes>
        <Route
          path="/"
          element={
            hasCompletedOnboarding ? (
              <Navigate to="/home" replace />
            ) : (
              <Onboarding />
            )
          }
        />
        <Route path="/home" element={<Home />} />
        <Route path="/guarantees" element={<Guarantees />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </Layout>
  )
}

function App() {
  useEffect(() => {
    // Инициализация Telegram Web App
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      tg.ready()
      tg.expand()

      // Настройка цветовой схемы
      tg.setHeaderColor('#000000')
      tg.setBackgroundColor('#000000')
    }
  }, [])

  return (
    <Router>
      <AppRoutes />
    </Router>
  )
}

export default App
