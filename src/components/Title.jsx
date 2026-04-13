import { motion } from 'framer-motion'

const Title = ({ children, className = '' }) => {
  return (
    <motion.h1
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`text-2xl md:text-3xl font-bold bg-gradient-to-r from-luxury-gold-400 via-luxury-gold-500 to-luxury-gold-600 bg-clip-text text-transparent ${className}`}
    >
      {children}
    </motion.h1>
  )
}

export default Title
