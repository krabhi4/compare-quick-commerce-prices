import React from 'react'
import type { GroupedProduct, PlatformProduct } from '../hooks/useSearch'
import { cheapestCaption, cheapestStores } from '../utils/cheapest'
import { PLATFORM_INFO, PLATFORM_ORDER } from '../utils/normalize'
import { formatAmount, formatEta, formatName, calculateSavings } from '../utils/format'
import { storeColour, storeName } from '../utils/stores'
import { Disc } from './Disc'
import { trendControls } from '../utils/trend'

interface PriceItemProps {
  product: GroupedProduct
  itemKey: string
  index: number
  column?: number
  diameter: number
  expanded: boolean
  onToggleHistory: () => void
  onSetAlert: (productName: string, currentPrice: number) => void
}

function Cell({
  platform,
  slot,
  entry,
  cheapest,
}: {
  platform: string
  slot: number
  entry: PlatformProduct | undefined
  cheapest: boolean
}) {
  const style = { '--slot': slot, '--store': storeColour(platform) } as React.CSSProperties

  if (!entry) {
    return (
      <div className="cell" data-missing title="does not deliver here" style={style}>
        <span className="cell-store">{storeName(platform)}</span>
        <span className="sr-only">Not listed</span>
      </div>
    )
  }

  const body = (
    <>
      <span className="cell-store">{storeName(platform)}</span>
      <span className="price">{formatAmount(entry.price)}</span>
      <span className="eta">{entry.in_stock ? formatEta(entry.eta) : 'Out'}</span>
    </>
  )

  const shell = {
    className: 'cell',
    style,
    'data-low': cheapest || undefined,
    'data-out': !entry.in_stock || undefined,
  }

  const isSafeUrl = entry.product_url && /^https?:\/\//i.test(entry.product_url)

  if (!isSafeUrl) {
    return <div {...shell}>{body}</div>
  }

  return (
    <a
      {...shell}
      href={entry.product_url!}
      target="_blank"
      rel="noopener noreferrer"
      title={`Open on ${PLATFORM_INFO[platform]?.name ?? platform}`}
    >
      {body}
    </a>
  )
}

export const PriceItem: React.FC<PriceItemProps> = ({
  product,
  itemKey,
  index,
  column,
  diameter,
  expanded,
  onToggleHistory,
  onSetAlert,
}) => {
  const byPlatform = new Map(product.platforms.map((p) => [p.platform.toLowerCase(), p]))
  const { savings, savingsPercent } = calculateSavings(product.platforms.map((p) => p.price))
  const image = product.platforms.find((p) => p.image_url)?.image_url
  const { stores, soldOut } = cheapestStores(product)

  return (
    <article
      className={expanded ? 'item on-wine' : 'item'}
      data-item={itemKey}
      style={{ '--n': index, '--column': column } as React.CSSProperties}
    >
      <div className="item-who">
        {image ? (
          <img
            src={image}
            alt=""
            width={88}
            height={88}
            loading={index < 8 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : undefined}
          />
        ) : (
          <span className="no-photo" />
        )}
        <h3 title={product.normalized_name}>{formatName(product.normalized_name)}</h3>
        <p>
          {product.brand && <span className="brand">{product.brand}</span>}
          {product.brand && product.quantity && ', '}
          {product.quantity}
        </p>
      </div>

      <div className="item-disc">
        {savings > 0 ? (
          <Disc
            label="Save"
            amount={savings}
            percent={savingsPercent}
            diameter={diameter}
            stores={stores}
            hollow={soldOut}
            caption={cheapestCaption(product)}
          />
        ) : (
          <p className="same">Same</p>
        )}
      </div>

      <div className="item-acts">
        <button type="button" onClick={onToggleHistory} {...trendControls(expanded)} className="link">
          {expanded ? 'Hide trend' : 'Trend'}
        </button>
        <button
          type="button"
          onClick={() => onSetAlert(product.normalized_name, product.cheapest_price)}
          className="link"
        >
          Alert
        </button>
      </div>

      {PLATFORM_ORDER.map((key, i) => (
        <Cell
          key={key}
          platform={key}
          slot={i + 1}
          entry={byPlatform.get(key)}
          cheapest={savings > 0 && stores.includes(key)}
        />
      ))}
    </article>
  )
}
