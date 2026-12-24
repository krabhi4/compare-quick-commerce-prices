import React, { useState, useEffect, useRef } from 'react'
import { formatDate, formatName } from '../utils/format'
import { PLATFORM_ORDER } from '../utils/normalize'
import { useNarrow, useViewportWidth } from '../hooks/useViewportWidth'
import { splitFill } from '../utils/stores'
import { StoreDiscs, StoreTag } from '../components/Disc'
import { TrendPanel } from '../components/TrendPanel'
import { trendControls } from '../utils/trend'

interface TrackedProduct {
  id: number
  normalized_name: string
  platform: string
  name: string
  quantity?: string | null
  brand?: string | null
  image_url?: string | null
  product_url?: string | null
  in_stock: boolean
  updated_at: string
}

const COLUMN = 236

const inShelves = <T,>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size)
  )

export const HistoryPage: React.FC = () => {
  const [products, setProducts] = useState<TrackedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const viewport = useViewportWidth()
  const narrow = useNarrow()
  const pressedRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/history/products', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load tracked items (${res.status})`)
        const data = await res.json()
        setProducts(data.products || [])
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : 'Could not load tracked items')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })
    return () => controller.abort()
  }, [])

  const term = filter.toLowerCase()
  const matched = products.filter(
    (p) =>
      p.name.toLowerCase().includes(term) ||
      p.normalized_name.toLowerCase().includes(term) ||
      p.brand?.toLowerCase().includes(term)
  )
  const unique = Array.from(new Map(matched.map((p) => [p.normalized_name, p])).values())
  const storesOf = (name: string) =>
    PLATFORM_ORDER.filter((key) =>
      products.some((p) => p.normalized_name === name && p.platform === key)
    )

  const perShelf = narrow ? 1 : Math.max(3, Math.floor(viewport / COLUMN))
  const shelfStyle = { '--per-shelf': perShelf } as React.CSSProperties

  const tile = (product: TrackedProduct) => {
    const isOpen = open === product.normalized_name
    const stores = storesOf(product.normalized_name)
    return (
      <li key={product.normalized_name}>
        <button
          type="button"
          onClick={() => {
            pressedRef.current = !isOpen
            setOpen(isOpen ? null : product.normalized_name)
          }}
          {...trendControls(isOpen)}
          className={isOpen ? 'tracked-item on-wine' : 'tracked-item'}
        >
          <span
            className="disc tracked-photo"
            style={{ '--fill': splitFill(stores) } as React.CSSProperties}
          >
            <span className="tracked-plate">
              {product.image_url && (
                <img src={product.image_url} alt="" width={96} height={96} loading="lazy" />
              )}
            </span>
          </span>
          <span className="tracked-name" title={product.normalized_name}>
            {formatName(product.normalized_name)}
          </span>
          <span className="tracked-meta">
            {product.brand && <span className="brand">{product.brand}, </span>}
            {product.quantity && `${product.quantity}, `}
            <span className="tracked-time">
              updated {product.updated_at ? formatDate(product.updated_at) : 'unknown'}
            </span>
          </span>
          <span className="tracked-stores">
            {stores.map((key) => (
              <StoreTag key={key} store={key} />
            ))}
          </span>
          <span className="link">{isOpen ? 'Close' : 'Trend'}</span>
        </button>
      </li>
    )
  }

  return (
    <section className="tracked">
      <div className="heading">
        <h2>Tracked items</h2>
        <label className="filter">
          <span>Filter</span>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="brand or item"
            className="field"
          />
        </label>
      </div>

      {loading || unique.length === 0 ? (
        <div aria-busy={loading} className="notice-discs tracked-none">
          {loading ? (
            <p>Reading snapshots…</p>
          ) : error ? (
            <p role="alert" className="fault">
              {error}
            </p>
          ) : (
            <p>
              {products.length === 0
                ? 'Nothing is tracked yet. Each search records the prices it reads.'
                : `No tracked item matches ${filter}.`}
            </p>
          )}
          <StoreDiscs stores={PLATFORM_ORDER} reading={loading} />
        </div>
      ) : (
        <div>
          {inShelves(unique, perShelf).flatMap((shelf, i) => [
            <ul
              key={`shelf-${i}`}
              className="shelf"
              data-band={i % 2 === 0 || undefined}
              style={shelfStyle}
            >
              {shelf.map(tile)}
            </ul>,
            ...(open && shelf.some((p) => p.normalized_name === open)
              ? [
                  <TrendPanel
                    key={`trend-${open}`}
                    productName={open}
                    pressedRef={pressedRef}
                    onClose={() => setOpen(null)}
                  />,
                ]
              : []),
          ])}
        </div>
      )}
    </section>
  )
}
