import React from 'react'
import { formatAmount } from '../utils/format'
import { amountFits, labelFits } from '../utils/discs'
import { splitFill, storeColour, storeName } from '../utils/stores'

export const Dot: React.FC<{ stores: readonly string[] }> = ({ stores }) => (
  <span aria-hidden="true" className="dot" style={{ background: splitFill(stores) }} />
)

export const StoreTag: React.FC<{ store: string }> = ({ store }) => (
  <span className="store-tag">
    <Dot stores={[store]} />
    {storeName(store)}
  </span>
)

interface DiscProps {
  label: string
  amount: number
  percent?: number
  diameter: number
  stores: readonly string[]
  caption?: string[]
  hollow?: boolean
}

export const Disc: React.FC<DiscProps> = ({
  label,
  amount,
  percent,
  diameter,
  stores,
  caption = [],
  hollow = false,
}) => {
  const figure = `₹${formatAmount(amount)}`
  const share = percent === undefined ? null : `${percent}%`
  const phrase = [`${label} ${figure}`, share].filter(Boolean).join(', ')
  const full = labelFits(diameter)

  return (
    <div className="disc-spot">
      <span className="sr-only">{[phrase, ...caption].join(', ')}</span>
      <div
        aria-hidden="true"
        className="disc"
        data-hollow={hollow || undefined}
        style={
          {
            '--d': `${diameter.toFixed(1)}px`,
            '--fill': splitFill(stores),
            '--glyphs': figure.length,
          } as React.CSSProperties
        }
      >
        {full && <span>{label}</span>}
        {amountFits(diameter) && <b>{figure}</b>}
        {full && share && <span>{share}</span>}
      </div>
      <div aria-hidden="true" className="disc-caption">
        {!full && <span>{phrase}</span>}
        {caption.map((line) => (
          <strong key={line}>{line}</strong>
        ))}
      </div>
    </div>
  )
}

interface StoreDiscsProps {
  stores: readonly string[]
  reading?: boolean
  answered?: readonly string[]
}

export const StoreDiscs: React.FC<StoreDiscsProps> = ({ stores, reading = false, answered = [] }) => (
  <ul className="store-discs" data-reading={reading || undefined}>
    {stores.map((key, i) => (
      <li key={key} style={{ '--i': i } as React.CSSProperties}>
        <span
          aria-hidden="true"
          className="disc"
          data-hollow={!(reading || answered.includes(key)) || undefined}
          style={{ '--fill': storeColour(key) } as React.CSSProperties}
        />
        {storeName(key)}
      </li>
    ))}
  </ul>
)
