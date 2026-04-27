import React from 'react'

export default function ProductCard({ image, title, description, badge, badgeColor = 'bg-primary-500' }) {
  return (
    <div className="card-product group">
      <div className="relative overflow-hidden">
        <img 
          src={image} 
          alt={title}
          className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-500"
        />
        {badge && (
          <span className={`absolute top-4 left-4 ${badgeColor} text-white text-xs font-bold px-3 py-1 rounded-full`}>
            {badge}
          </span>
        )}
      </div>
      <div className="p-6">
        <h3 className="font-heading text-xl font-bold text-accent-900 mb-2">{title}</h3>
        <p className="text-accent-700 text-sm">{description}</p>
      </div>
    </div>
  )
}