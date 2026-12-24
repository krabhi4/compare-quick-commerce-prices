import { PLATFORM_INFO } from './normalize'

export const storeColour = (key: string): string =>
  PLATFORM_INFO[key] ? `var(--color-${key})` : 'var(--color-quiet)'

export const storeName = (key: string): string => PLATFORM_INFO[key]?.short ?? key

export const splitStops = (stores: readonly string[]): [string, number][] => {
  const step = 100 / stores.length
  return stores.flatMap((s, i): [string, number][] => [
    [storeColour(s), i * step],
    [storeColour(s), (i + 1) * step],
  ])
}

export const splitFill = (stores: readonly string[]): string => {
  if (stores.length === 0) return 'var(--color-quiet)'
  if (stores.length === 1) return storeColour(stores[0])
  const stops = splitStops(stores).map(([colour, offset]) => `${colour} ${offset}%`)
  return `linear-gradient(90deg, ${stops.join(', ')})`
}
