// ─────────────────────────────────────────────────────────────────────────────
// API client — Axios instance with auth token injection + refresh-on-401 retry
// ─────────────────────────────────────────────────────────────────────────────

import axios, { AxiosInstance, AxiosError } from 'axios'

// In-memory access token (not in localStorage)
let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export const api: AxiosInstance = axios.create({
  baseURL:         '/api/v1',
  withCredentials: true,   // send cookies (refresh token)
  headers:         { 'Content-Type': 'application/json' },
})

// ── Request interceptor: inject access token ──────────────────────────────────
api.interceptors.request.use(config => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// ── Response interceptor: 401 → refresh → retry once ─────────────────────────
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      // Queue this request until refresh completes
      return new Promise((resolve, reject) => {
        refreshQueue.push((token: string) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          resolve(api(originalRequest))
        })
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { data } = await axios.post('/api/v1/auth/refresh', {}, { withCredentials: true })
      const newToken = data.data.accessToken
      setAccessToken(newToken)
      refreshQueue.forEach(cb => cb(newToken))
      refreshQueue = []
      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return api(originalRequest)
    } catch {
      setAccessToken(null)
      refreshQueue = []
      // Redirect to login
      window.location.href = '/login'
      return Promise.reject(error)
    } finally {
      isRefreshing = false
    }
  }
)
