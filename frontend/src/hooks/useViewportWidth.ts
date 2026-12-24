import { useSyncExternalStore } from 'react'

const onResize = (notify: () => void) => {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}

const readWidth = () => document.documentElement.clientWidth

const narrow = window.matchMedia('(max-width: 759px)')

const onNarrow = (notify: () => void) => {
  narrow.addEventListener('change', notify)
  return () => narrow.removeEventListener('change', notify)
}

const readNarrow = () => narrow.matches

export const useViewportWidth = () => useSyncExternalStore(onResize, readWidth)

export const useNarrow = () => useSyncExternalStore(onNarrow, readNarrow)
