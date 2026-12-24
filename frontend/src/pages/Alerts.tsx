import React, { useState } from 'react'
import { useAlerts, type Alert } from '../hooks/useAlerts'
import { useNarrow, useViewportWidth } from '../hooks/useViewportWidth'
import { Disc, Dot } from '../components/Disc'
import { formatDate, formatName } from '../utils/format'
import { PLATFORM_INFO, PLATFORM_ORDER } from '../utils/normalize'
import { discDiameter, discUnit, layoutTiers } from '../utils/discs'
import { splitFill } from '../utils/stores'

interface AlertsPageProps {
  currentPin: string
  initialQuery?: string
  initialPrice?: number
}

const FACTS = ['Store', 'Pincode', 'Checked']

const targetOf = (alert: Alert) => alert.target_price

export const AlertsPage: React.FC<AlertsPageProps> = ({
  currentPin,
  initialQuery = '',
  initialPrice,
}) => {
  const { alerts, loading, error, addAlert, removeAlert } = useAlerts()
  const [query, setQuery] = useState(initialQuery)
  const [targetPrice, setTargetPrice] = useState(
    initialPrice ? Math.floor(initialPrice * 0.9).toString() : ''
  )
  const [pinDraft, setPinDraft] = useState<string | null>(null)
  const pin = pinDraft ?? currentPin
  const [platform, setPlatform] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const viewport = useViewportWidth()
  const narrow = useNarrow()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const price = parseFloat(targetPrice)
    if (!query.trim() || !Number.isFinite(price) || price <= 0) return
    setSubmitting(true)
    try {
      const ok = await addAlert(
        query.trim(),
        price,
        pin.trim() || currentPin,
        platform || undefined
      )
      if (ok) {
        setQuery('')
        setTargetPrice('')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const watch = (alert: Alert, diameter: number, column?: number) => {
    const stores = alert.platform ? [alert.platform] : PLATFORM_ORDER
    const facts = [
      <>
        <Dot stores={stores} />
        {alert.platform ? (PLATFORM_INFO[alert.platform]?.name ?? alert.platform) : 'any store'}
      </>,
      alert.pin,
      alert.last_checked ? formatDate(alert.last_checked) : 'not yet checked',
    ]
    return (
      <li
        key={alert.id}
        className="item watch"
        style={{ '--column': column } as React.CSSProperties}
      >
        <div className="item-who">
          <h3 title={alert.product_query}>{formatName(alert.product_query)}</h3>
        </div>
        <div className="item-disc">
          <Disc label="Under" amount={alert.target_price} diameter={diameter} stores={stores} />
        </div>
        <div className="item-acts">
          <button
            type="button"
            disabled={submitting}
            onClick={() => removeAlert(alert.id)}
            className="link"
          >
            Stop
          </button>
        </div>
        {facts.map((fact, i) => (
          <p key={FACTS[i]} className="fact" style={{ '--slot': i + 1 } as React.CSSProperties}>
            <span className="cell-store">{FACTS[i]}</span>
            <span>{fact}</span>
          </p>
        ))}
      </li>
    )
  }

  const renderWatches = () => {
    if (narrow) {
      const unit = discUnit(alerts.map(targetOf), Math.min(144, viewport * 0.36))
      return <ul>{alerts.map((a) => watch(a, discDiameter(a.target_price, unit)))}</ul>
    }
    return layoutTiers(alerts, viewport, {
      amountOf: targetOf,
      captionLines: () => 0,
      rows: FACTS.length,
      columnMin: 188,
    }).map((tier) => (
      <ul
        key={tier.placed[0].item.id}
        className="tier"
        data-even={tier.even || undefined}
        style={tier.style}
      >
        {FACTS.map((label, i) => (
          <li
            key={label}
            aria-hidden="true"
            className="band"
            style={{ '--slot': i + 1 } as React.CSSProperties}
          >
            {label}
          </li>
        ))}
        {tier.placed.map((p, i) => watch(p.item, p.diameter, i + 2))}
      </ul>
    ))
  }

  return (
    <section className="alerts">
      <form onSubmit={submit} className="watch-form">
        <div className="heading">
          <div>
            <h2>Watch a price</h2>
            <p>The backend rechecks these on its own. It sends no notifications, so check back here.</p>
          </div>
        </div>

        <div className="watch-fields">
          <label>
            <span>Item</span>
            <input
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="amul taaza 500ml"
              className="field"
            />
          </label>

          <label>
            <span>Under (₹)</span>
            <input
              required
              type="number"
              min={1}
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="25"
              className="field"
            />
          </label>

          <label>
            <span>Pincode</span>
            <input
              required
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
              className="field"
            />
          </label>

          <label>
            <span>Store</span>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="field">
              <option value="">Any store</option>
              {PLATFORM_ORDER.map((key) => (
                <option key={key} value={key}>
                  {PLATFORM_INFO[key].name}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" disabled={submitting} aria-busy={submitting} className="btn">
            {submitting ? 'Saving…' : 'Start watching'}
          </button>
        </div>

        {error && (
          <p role="alert" className="fault">
            {error}
          </p>
        )}
      </form>

      <div className="watching">
        <h3 className="watching-title">Watching{alerts.length > 0 && ` (${alerts.length})`}</h3>
        {alerts.length === 0 ? (
          <div className="watching-none">
            <div
              className="disc"
              data-hollow={!loading || undefined}
              data-reading={loading || undefined}
              style={{ '--fill': splitFill(PLATFORM_ORDER) } as React.CSSProperties}
            >
              {loading ? <p>Reading…</p> : !error && <p>You are not watching anything yet.</p>}
            </div>
          </div>
        ) : (
          <div className="board">{renderWatches()}</div>
        )}
      </div>
    </section>
  )
}
