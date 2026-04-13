import { motion } from 'framer-motion'

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = '',
  disabled = false 
}) => {
  const baseStyles = 'px-6 py-3 rounded-lg font-medium transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed'
  
  const variants = {
    primary: 'bg-gradient-to-r from-luxury-gold-500 to-luxury-gold-600 text-black hover:from-luxury-gold-400 hover:to-luxury-gold-500',
    secondary: 'bg-white text-black hover:bg-gray-100',
    outline: 'border-2 border-luxury-gold-500 text-luxury-gold-400 hover:bg-luxury-gold-500 hover:text-black',
    muted: 'border border-gray-600 text-gray-200 bg-transparent hover:bg-gray-900/90 hover:border-gray-500',
  }

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  )
}

export default Button
