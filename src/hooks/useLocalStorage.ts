import { useEffect, useState } from 'react'

/**
 * useState that survives a reload. Reads once on mount, writes on every change.
 * Storage can throw (Safari private mode, quota), so both sides are guarded.
 */
export function useLocalStorage<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) return initial
      const parsed = JSON.parse(raw) as T
      // merge so settings added in a later version get their defaults
      if (initial && typeof initial === 'object' && !Array.isArray(initial)) return { ...initial, ...parsed }
      return parsed
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // not fatal, we just lose persistence
    }
  }, [key, value])

  return [value, setValue]
}
