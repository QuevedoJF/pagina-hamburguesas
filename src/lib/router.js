import { useEffect, useState } from 'react'

// Router por hash: "#/checkout", "#/pedidos", "#/admin". Otros hashes ("#menu") son anclas del inicio.
const parse = () => {
  const h = window.location.hash
  if (h.startsWith('#/')) return { path: h.slice(1).split('?')[0], anchor: null }
  return { path: '/', anchor: h ? h.slice(1) : null }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function navigate(path) {
  if (path === '/') {
    history.pushState(null, '', window.location.pathname)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    window.location.hash = path.startsWith('#') ? path : '#' + path
  }
  window.scrollTo({ top: 0 })
}
