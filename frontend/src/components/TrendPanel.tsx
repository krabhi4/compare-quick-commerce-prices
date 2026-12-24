import React, { useCallback, useEffect, useRef } from 'react'
import { TREND_PANEL_ID } from '../utils/trend'
import { PriceChart } from './PriceChart'

interface TrendPanelProps {
  productName: string
  pressedRef: React.RefObject<boolean>
  onClose: () => void
}

export const TrendPanel: React.FC<TrendPanelProps> = ({ productName, pressedRef, onClose }) => {
  const panel = useRef<HTMLElement>(null)
  const opened = useRef(false)

  const reveal = useCallback(() => {
    if (!opened.current) return
    opened.current = false
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    panel.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }, [])

  useEffect(() => {
    if (!pressedRef.current) return
    pressedRef.current = false
    opened.current = true
    panel.current?.focus({ preventScroll: true })
  }, [pressedRef])

  const closeOnEscape = (e: React.KeyboardEvent) => {
    if (e.key !== 'Escape') return
    document.querySelector<HTMLElement>(`[aria-controls="${TREND_PANEL_ID}"]`)?.focus()
    onClose()
  }

  return (
    <section
      ref={panel}
      id={TREND_PANEL_ID}
      tabIndex={-1}
      aria-label={`Trend for ${productName}`}
      onKeyDown={closeOnEscape}
      className="panel on-wine"
    >
      <h3>{productName}</h3>
      <PriceChart productName={productName} onSettled={reveal} />
    </section>
  )
}
