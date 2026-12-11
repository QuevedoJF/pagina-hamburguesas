import React from 'react'
import { Plus, Minus, ShoppingCart } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { formatMoney } from '../../lib/format'

export default function ProductCard({ product }) {
  const { add, setQty, qtyOf } = useCart()
  const { id, image, name, description, badge, badgeColor = 'bg-primary-500', price } = product
  const qty = qtyOf(id)

  return (
    <div className="card-product group flex flex-col" data-testid={`product-${id}`}>
      <div className="relative overflow-hidden">
        <img
          src={image}
          alt={name}
          loading="lazy"
          className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-500 bg-primary-100"
        />
        {badge && (
          <span className={`absolute top-4 left-4 ${badgeColor} text-white text-xs font-bold px-3 py-1 rounded-full`}>
            {badge}
          </span>
        )}
      </div>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-start gap-3 mb-2">
          <h3 className="font-heading text-xl font-bold text-accent-900">{name}</h3>
          <span className="text-primary-600 font-bold text-lg whitespace-nowrap">{formatMoney(price)}</span>
        </div>
        <p className="text-accent-700 text-sm mb-5 flex-1">{description}</p>
        {qty === 0 ? (
          <button
            onClick={() => add(id)}
            className="w-full flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-bold py-3 rounded-full transition-all"
          >
            <ShoppingCart className="w-5 h-5" /> Agregar
          </button>
        ) : (
          <div className="flex items-center justify-between bg-primary-50 rounded-full p-1">
            <button
              onClick={() => setQty(id, qty - 1)}
              className="w-11 h-11 rounded-full bg-white shadow active:scale-95 transition flex items-center justify-center text-primary-600"
              aria-label={`Quitar uno de ${name}`}
            >
              <Minus className="w-5 h-5" />
            </button>
            <span className="font-bold text-accent-900" aria-live="polite">
              {qty} en el carrito
            </span>
            <button
              onClick={() => add(id)}
              className="w-11 h-11 rounded-full bg-primary-500 shadow active:scale-95 transition flex items-center justify-center text-white"
              aria-label={`Agregar otro ${name}`}
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
