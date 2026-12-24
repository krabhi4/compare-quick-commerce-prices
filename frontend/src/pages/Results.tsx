import React, { useState, useMemo, useRef, useLayoutEffect } from 'react'
import type { GroupedProduct } from '../hooks/useSearch'
import { useNarrow, useViewportWidth } from '../hooks/useViewportWidth'
import { PriceItem } from '../components/PriceItem'
import { TrendPanel } from '../components/TrendPanel'
import { Dot, StoreDiscs, StoreTag } from '../components/Disc'
import { PLATFORM_ORDER } from '../utils/normalize'
import { storeName } from '../utils/stores'
import { calculateSavings, formatAmount, formatEta, formatName } from '../utils/format'
import { cheapestCaption } from '../utils/cheapest'
import { discDiameter, discUnit, layoutTiers } from '../utils/discs'

interface ResultsPageProps {
  results: GroupedProduct[]
  loading: boolean
  error?: string | null
  isCached: boolean
  lastQuery: string
  onSetAlert: (productName: string, currentPrice: number) => void
}

type SortOption = 'cheapest' | 'savings' | 'stores'

const SORTS: { id: SortOption; label: string }[] = [
  { id: 'savings', label: 'Biggest gap' },
  { id: 'cheapest', label: 'Lowest price' },
  { id: 'stores', label: 'Most stores' },
]

const isSafeUrl = (url?: string | null) => {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const spread = (p: GroupedProduct) => {
  const prices = p.platforms.map((x) => x.price).filter((price) => Number.isFinite(price))
  if (prices.length === 0) return 0
  return (
    prices.reduce((a, b) => Math.max(a, b), prices[0]) -
    prices.reduce((a, b) => Math.min(a, b), prices[0])
  )
}

const savingOf = (p: GroupedProduct) => calculateSavings(p.platforms.map((x) => x.price)).savings

const keyOf = (p: GroupedProduct) =>
  `${p.normalized_name}|${p.quantity ?? ''}|${p.cheapest_platform}|${p.cheapest_price}`

const Single: React.FC<{ product: GroupedProduct }> = ({ product }) => {
  const only = product.platforms[0]
  const price = formatAmount(only.price)
  return (
    <li data-out={!only.in_stock || undefined}>
      {only.image_url ? (
        <img src={only.image_url} alt="" width={48} height={48} loading="lazy" />
      ) : (
        <span className="no-photo" />
      )}
      <div>
        <h3>{formatName(product.normalized_name)}</h3>
        <p>
          {product.quantity}
          <StoreTag store={only.platform} />
          <span>{only.in_stock ? formatEta(only.eta) : 'Out'}</span>
        </p>
      </div>
      {isSafeUrl(only.product_url) ? (
        <a
          href={only.product_url ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          title={`Open on ${storeName(only.platform)}`}
          className="price"
        >
          {price}
        </a>
      ) : (
        <span className="price">{price}</span>
      )}
    </li>
  )
}

export const ResultsPage: React.FC<ResultsPageProps> = ({
  results,
  loading,
  error,
  isCached,
  lastQuery,
  onSetAlert,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('savings')
  const [openTrend, setOpenTrend] = useState<string | null>(null)
  const [showSingles, setShowSingles] = useState(false)
  const [sorted, setSorted] = useState(false)
  const viewport = useViewportWidth()
  const narrow = useNarrow()
  const [firstViewport] = useState(viewport)
  const board = useRef<HTMLDivElement>(null)
  const places = useRef<Map<string, DOMRect> | null>(null)
  const pressedRef = useRef(false)

  const { compared, singles } = useMemo(() => {
    const multi = results.filter((r) => r.platforms.length > 1)
    if (sortBy === 'cheapest') {
      multi.sort(
        (a, b) =>
          (Number.isFinite(a.cheapest_price) ? a.cheapest_price : 0) -
          (Number.isFinite(b.cheapest_price) ? b.cheapest_price : 0)
      )
    }
    if (sortBy === 'savings') {
      multi.sort((a, b) => spread(b) - spread(a))
    }
    if (sortBy === 'stores') {
      multi.sort((a, b) => b.platforms.length - a.platforms.length)
    }
    const one = results
      .filter((r) => r.platforms.length === 1)
      .sort(
        (a, b) =>
          (Number.isFinite(a.cheapest_price) ? a.cheapest_price : 0) -
          (Number.isFinite(b.cheapest_price) ? b.cheapest_price : 0)
      )
    return { compared: multi, singles: one }
  }, [results, sortBy])

  const items = () => board.current?.querySelectorAll<HTMLElement>('[data-item]') ?? []

  const changeSort = (next: SortOption) => {
    places.current = new Map(
      Array.from(items(), (el) => [el.dataset.item ?? '', el.getBoundingClientRect()])
    )
    setSorted(true)
    setSortBy(next)
  }

  useLayoutEffect(() => {
    const from = places.current
    places.current = null
    if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    items().forEach((el) => {
      const was = from.get(el.dataset.item ?? '')
      const now = el.getBoundingClientRect()
      if (!was || (was.x === now.x && was.y === now.y)) return
      el.animate(
        [{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: 'none' }],
        { duration: 480, easing: 'cubic-bezier(0.3, 0.8, 0.2, 1)' }
      )
    })
  }, [sortBy])

  if (loading) {
    return (
      <section aria-busy="true" className="notice notice-discs">
        <h2>Reading {PLATFORM_ORDER.length} stores…</h2>
        <StoreDiscs stores={PLATFORM_ORDER} reading />
      </section>
    )
  }

  if (error) {
    return (
      <section className="notice notice-discs">
        <div>
          <h2>Search failed</h2>
          <p role="alert" className="fault">
            {error}
          </p>
        </div>
        <StoreDiscs stores={PLATFORM_ORDER} />
      </section>
    )
  }

  if (results.length === 0) {
    if (!lastQuery) return null
    return (
      <section className="notice notice-discs">
        <div>
          <h2>No store returned anything for {lastQuery} at this pincode.</h2>
          <p>Try a shorter term, or check the pincode.</p>
        </div>
        <StoreDiscs stores={PLATFORM_ORDER} />
      </section>
    )
  }

  const item = (product: GroupedProduct, index: number, diameter: number, column?: number) => {
    const key = keyOf(product)
    return (
      <PriceItem
        key={key}
        itemKey={key}
        product={product}
        index={index}
        column={column}
        diameter={diameter}
        expanded={openTrend === key}
        onToggleHistory={() => {
          pressedRef.current = openTrend !== key
          setOpenTrend(openTrend === key ? null : key)
        }}
        onSetAlert={onSetAlert}
      />
    )
  }

  const panelFor = (group: GroupedProduct[]) => {
    const open = group.find((p) => keyOf(p) === openTrend)
    return open
      ? [
          <TrendPanel
            key={`trend-${openTrend}`}
            productName={open.normalized_name}
            pressedRef={pressedRef}
            onClose={() => setOpenTrend(null)}
          />,
        ]
      : []
  }

  const renderBands = () => {
    const unit = discUnit(compared.map(savingOf), Math.min(144, viewport * 0.36))
    return compared.flatMap((product, i) => [
      item(product, i, discDiameter(savingOf(product), unit)),
      ...panelFor([product]),
    ])
  }

  const renderTiers = () => {
    const tiers = layoutTiers(compared, viewport, {
      amountOf: savingOf,
      captionLines: (product) => cheapestCaption(product).length,
      rows: PLATFORM_ORDER.length,
    })
    let index = 0
    return tiers.flatMap((tier, t) => [
      <div key={`tier-${t}`} className="tier" data-even={tier.even || undefined} style={tier.style}>
        {PLATFORM_ORDER.map((key, i) => (
          <div
            key={key}
            aria-hidden="true"
            className="band"
            style={{ '--slot': i + 1 } as React.CSSProperties}
          >
            <Dot stores={[key]} />
            {storeName(key)}
          </div>
        ))}
        {tier.placed.map((p, i) => item(p.item, index++, p.diameter, i + 2))}
      </div>,
      ...panelFor(tier.placed.map((p) => p.item)),
    ])
  }

  return (
    <section className="results" data-lone={compared.length === 0 || undefined}>
      <div className="heading">
        <div>
          <h2 tabIndex={-1} data-results-heading>
            {compared.length > 0
              ? `${compared.length} ${compared.length === 1 ? 'item is' : 'items are'} on more than one store`
              : `${results.length} ${results.length === 1 ? 'match' : 'matches'} for ${lastQuery}`}
          </h2>
          {isCached && <p>From cache</p>}
        </div>

        {compared.length > 1 && (
          <div role="group" aria-label="Sort" className="sort">
            <span>Sort by</span>
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => changeSort(s.id)}
                aria-pressed={sortBy === s.id}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {compared.length === 0 ? (
        <>
          <p className="lone">
            Each of the {singles.length} matches is on only one store, so there is nothing to
            compare.
          </p>
          <StoreDiscs
            stores={PLATFORM_ORDER}
            answered={singles.map((p) => p.platforms[0].platform.toLowerCase())}
          />
        </>
      ) : (
        <div
          ref={board}
          className="board"
          data-fresh={(!sorted && viewport === firstViewport) || undefined}
        >
          {narrow ? renderBands() : renderTiers()}
        </div>
      )}

      {singles.length > 0 && (
        <div className="singles">
          <button
            type="button"
            onClick={() => setShowSingles((v) => !v)}
            aria-expanded={showSingles}
            className="on-wine"
          >
            <span>On one store only ({singles.length})</span>
            <span>{showSingles ? 'Hide' : 'Show'}</span>
          </button>

          {showSingles && (
            <ul>
              {singles.map((product, i) => (
                <Single key={`${keyOf(product)}-${i}`} product={product} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
