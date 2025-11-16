import { useEffect, useState } from 'react'

export type UserProfile = {
  id: string
  createdAt: number
}

const PROFILE_KEY = 'instaPerson:profile'

const generateId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export const loadProfile = (): UserProfile => {
  if (typeof window === 'undefined') {
    return { id: 'server', createdAt: Date.now() }
  }

  const raw = localStorage.getItem(PROFILE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as UserProfile
      if (parsed?.id) {
        return parsed
      }
    } catch (err) {
      console.warn('Failed to parse stored profile', err)
    }
  }

  const profile: UserProfile = {
    id: generateId(),
    createdAt: Date.now(),
  }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  return profile
}

export const useProfile = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null)

  useEffect(() => {
    setProfile(loadProfile())
  }, [])

  return profile
}
