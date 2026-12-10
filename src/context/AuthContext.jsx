import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from '../lib/backend'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // 'login' | 'register' | null
  const afterAuth = useRef(null)

  useEffect(() => {
    let alive = true
    api.getUser().then((u) => {
      if (alive) {
        setUser(u)
        setLoading(false)
      }
    })
    const off = api.onAuthChange((u) => alive && setUser(u))
    return () => {
      alive = false
      off()
    }
  }, [])

  const finish = (u) => {
    setUser(u)
    setModal(null)
    const cb = afterAuth.current
    afterAuth.current = null
    if (cb) cb(u)
  }

  const signIn = async (data) => {
    const { user: u } = await api.signIn(data)
    finish(u)
    return u
  }
  const signUp = async (data) => {
    const res = await api.signUp(data)
    if (res.user) finish(res.user)
    return res
  }
  const signOut = async () => {
    await api.signOut()
    setUser(null)
  }
  const updateProfile = async (data) => {
    const u = await api.updateProfile(user, data)
    setUser(u)
  }

  const openAuth = useCallback((mode = 'login', then = null) => {
    afterAuth.current = then
    setModal(mode)
  }, [])
  const closeAuth = () => {
    afterAuth.current = null
    setModal(null)
  }

  return (
    <AuthCtx.Provider
      value={{ user, loading, signIn, signUp, signOut, updateProfile, modal, setModal, openAuth, closeAuth }}
    >
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
