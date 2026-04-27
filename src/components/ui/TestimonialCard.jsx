import React from 'react'
import { Star } from 'lucide-react'

export default function TestimonialCard({ name, text, rating = 5 }) {
  return (
    <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow duration-300">
      <div className="flex gap-1 mb-4">
        {[...Array(rating)].map((_, i) => (
          <Star key={i} className="w-5 h-5 fill-accent-400 text-accent-400" />
        ))}
      </div>
      <p className="text-accent-800 italic mb-6 leading-relaxed">"{text}"</p>
      <p className="font-bold text-accent-900">— {name}</p>
    </div>
  )
}