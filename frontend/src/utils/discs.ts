import type { CSSProperties } from 'react'

const STORE_NAMES_WIDTH = 136
const GAP = 12
const CAPTION_GAP = 7
const CAPTION_LINE = 19
const EVEN_WITHIN = 28

const LABEL_FITS = 96
const AMOUNT_FITS = 54

export const labelFits = (diameter: number) => diameter >= LABEL_FITS
export const amountFits = (diameter: number) => diameter >= AMOUNT_FITS

interface Placed<T> {
  item: T
  diameter: number
  width: number
}

export interface Tier<T> {
  placed: Placed<T>[]
  even: boolean
  style: CSSProperties
}

interface TierOptions<T> {
  amountOf: (item: T) => number
  captionLines: (item: T) => number
  rows: number
  columnMin?: number
}

export const discDiameter = (amount: number, unit: number): number =>
  unit * Math.sqrt(Math.max(0, amount))

export const discUnit = (amounts: number[], largest: number): number => {
  const top = amounts.reduce((a, b) => Math.max(a, b), 0)
  return top > 0 ? largest / Math.sqrt(top) : 0
}

export function layoutTiers<T>(
  items: T[],
  viewport: number,
  { amountOf, captionLines, rows, columnMin = 128 }: TierOptions<T>
): Tier<T>[] {
  if (items.length === 0) return []
  const room = viewport - STORE_NAMES_WIDTH - 28
  const amounts = items.map(amountOf)
  const smallest = 150

  const split = (largest: number): Placed<T>[][] => {
    const unit = discUnit(amounts, largest)
    const tiers: Placed<T>[][] = [[]]
    let used = 0
    items.forEach((item, i) => {
      const diameter = discDiameter(amounts[i], unit)
      const width = Math.max(columnMin, diameter + GAP)
      if (used + width > room && tiers[tiers.length - 1].length > 0) {
        tiers.push([])
        used = 0
      }
      tiers[tiers.length - 1].push({ item, diameter, width })
      used += width
    })
    return tiers
  }

  const fewest = split(smallest).length
  let size = Math.max(180, Math.min(300, viewport * 0.16))
  while (size > smallest && split(size).length > fewest) size -= 2
  const tiers = split(size)

  const share = (tier: Placed<T>[]) =>
    Math.max(0, (room - tier.reduce((sum, p) => sum + p.width, 0)) / tier.length)
  const cap = share(tiers[0])

  return tiers.map((tier) => {
    const spare = Math.min(share(tier), cap)
    const placed = tier.map((p) => ({ ...p, width: p.width + spare }))
    const shown = placed.filter((p) => p.diameter > 0)
    const tallest = shown.reduce((a, p) => Math.max(a, p.diameter), 0)
    const least = shown.reduce((a, p) => Math.min(a, p.diameter), tallest)
    const even = tallest - least <= EVEN_WITHIN
    const captionRoom = shown.reduce((room, p) => {
      const lines = captionLines(p.item) + (labelFits(p.diameter) ? 0 : 1)
      const hang = even ? 0 : (tallest - p.diameter) / 2
      return lines > 0 ? Math.max(room, CAPTION_GAP + lines * CAPTION_LINE - hang) : room
    }, 0)
    return {
      placed,
      even,
      style: {
        gridTemplateColumns: `${STORE_NAMES_WIDTH}px ${placed.map((p) => `${p.width.toFixed(1)}px`).join(' ')} 1fr`,
        gridTemplateRows: `${Math.max(56, tallest).toFixed(1)}px auto repeat(${rows}, 44px) auto`,
        '--tallest': `${tallest.toFixed(1)}px`,
        '--caption-room': `${captionRoom.toFixed(1)}px`,
      } as CSSProperties,
    }
  })
}
