import { useEffect, useSyncExternalStore } from 'react'
import { messages, type Locale } from './messages'

const KEY = 'dndha.locale'
const listeners = new Set<() => void>()

const readLocale = (): Locale => {
  try {
    return localStorage.getItem(KEY) === 'ru' ? 'ru' : 'en'
  } catch {
    return 'en'
  }
}

let locale: Locale = readLocale()

const emit = () => {
  listeners.forEach((listener) => listener())
}

export const getLocale = (): Locale => {
  return locale
}

export const setLocale = (next: Locale) => {
  locale = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* private browsing */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = next
  emit()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useI18n = () => {
  const current = useSyncExternalStore(subscribe, getLocale, () => 'en' as Locale)
  useEffect(() => {
    document.documentElement.lang = current
  }, [current])
  return { locale: current, setLocale, m: messages[current] }
}
