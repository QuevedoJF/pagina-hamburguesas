import React from 'react'

export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const baseClasses = variant === 'primary' ? 'btn-primary' : 'btn-secondary'
  
  return (
    <button className={`${baseClasses} ${className}`} {...props}>
      {children}
    </button>
  )
}