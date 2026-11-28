import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    // reload user from token (also used to update balance after bets)
    async function refreshUser() {
        if (!localStorage.getItem('token')) {
            setUser(null)
            setLoading(false)
            return
        }
        try {
            const data = await api('/auth/me')
            setUser(data.user)
        } catch {
            localStorage.removeItem('token')
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        refreshUser()
    }, [])

    function login(token, user) {
        localStorage.setItem('token', token)
        setUser(user)
    }

    function logout() {
        localStorage.removeItem('token')
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}