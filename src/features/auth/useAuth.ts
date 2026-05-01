// ─────────────────────────────────────────────────────────────────────────────
// useAuth — authentication state and actions
//
// In mock phase: uses localStorage flag "takt-auth-user".
// In production: replace mock* functions with real API calls.
// ─────────────────────────────────────────────────────────────────────────────

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface AuthUser {
  userId: string
  email:  string
  name:   string
}

interface AuthState {
  user:       AuthUser | null
  accessToken: string | null   // In-memory only (not persisted)

  // Actions
  login:  (email: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: () => boolean
}

// ── MOCK credentials (replace with real API call) ─────────────────────────────
const MOCK_USER: AuthUser = {
  userId: 'user-001',
  email:  'demo@takt.app',
  name:   'Demo User',
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user:        null,
      accessToken: null,

      login: async (email: string, _password: string) => {
        // ── Real implementation (swap in when backend is ready) ──────────────
        // const { data } = await axios.post('/api/v1/auth/login', { email, password })
        // set({ user: data.data.user, accessToken: data.data.accessToken })

        // ── Mock: accept any email/password, return the demo user ─────────────
        await new Promise(r => setTimeout(r, 400))  // simulate network
        if (!email.includes('@')) throw new Error('Invalid email')
        set({ user: MOCK_USER, accessToken: 'mock-access-token' })
      },

      logout: () => {
        // ── Real: POST /api/v1/auth/logout to clear cookie ───────────────────
        set({ user: null, accessToken: null })
      },

      isAuthenticated: () => get().user !== null,
    }),
    {
      name:    'takt-auth-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
      // accessToken is NOT persisted — it's restored via refresh on page load
    }
  )
)
