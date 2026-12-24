import React, { useEffect } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  type TooltipContentProps,
} from 'recharts'
import { useHistory, type PriceHistoryItem } from '../hooks/useHistory'
import { formatPrice, formatAmount, formatDate } from '../utils/format'
import { PLATFORM_INFO, PLATFORM_ORDER } from '../utils/normalize'
import { splitStops, storeColour } from '../utils/stores'
import { Dot } from './Disc'

const DASHES = ['0', '9 5', '3 4', '14 4 3 4', '6 3']

const dashOf = (platform: string) => DASHES[PLATFORM_ORDER.indexOf(platform)] ?? '0'

const TICK = { fontSize: 14, fill: 'var(--color-ink-2)', fontFamily: 'var(--font-body)' }

type Row = { at: number; time: string } & Record<string, number | string>

const tiedAt = (row: Row, platform: string): string[] =>
  PLATFORM_ORDER.filter((key) => Number.isFinite(row[key]) && row[key] === row[platform])

const tieId = (stores: readonly string[]) => `tie-${stores.join('-')}`

interface PointProps {
  cx?: number
  cy?: number
  payload?: Row
  platform: string
  grow?: number
  priced?: boolean
}

const Point: React.FC<PointProps> = ({ cx, cy, payload, platform, grow = 0, priced = false }) => {
  if (cx === undefined || cy === undefined || !payload || !Number.isFinite(payload[platform])) {
    return null
  }
  const tied = tiedAt(payload, platform)
  const radius = (tied.length > 1 ? 7 : 5.5) + grow
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={tied.length > 1 ? `url(#${tieId(tied)})` : storeColour(platform)}
        stroke="var(--color-wine)"
        strokeWidth={2}
      />
      {priced && (
        <text x={cx + radius + 8} y={cy + 6} className="point-price">
          {formatAmount(Number(payload[platform]))}
        </text>
      )}
    </g>
  )
}

const Readout = ({ active, payload }: TooltipContentProps) => {
  const row = payload?.[0]?.payload as Row | undefined
  return (
    <div role="status" aria-live="assertive">
      {active && row && (
        <div className="readout">
          <p>{row.time}</p>
          <ul>
            {PLATFORM_ORDER.filter((key) => Number.isFinite(row[key])).map((key) => (
              <li key={key}>
                <Dot stores={[key]} />
                <b>{formatPrice(Number(row[key]))}</b>
                {PLATFORM_INFO[key]?.name ?? key}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

interface PriceChartProps {
  productName: string
  onSettled: () => void
}

export const PriceChart: React.FC<PriceChartProps> = ({ productName, onSettled }) => {
  const { history, loading, error } = useHistory(productName)

  useEffect(() => {
    if (!loading) onSettled()
  }, [loading, onSettled])

  if (loading) {
    return <p className="note">Reading snapshots…</p>
  }

  if (error) {
    return (
      <p role="alert" className="fault">
        {error}
      </p>
    )
  }

  const safeHistory = Array.isArray(history) ? history : []
  if (safeHistory.length === 0) {
    return <p className="note">This item has no snapshots yet.</p>
  }

  const rows: Record<string, Row> = {}
  safeHistory.forEach((item: PriceHistoryItem) => {
    const time = formatDate(item.scraped_at)
    rows[time] ??= { at: new Date(item.scraped_at).getTime(), time }
    rows[time][item.platform] = item.price
  })
  const data = Object.values(rows).reverse()

  const seen = PLATFORM_ORDER.filter((p) => safeHistory.some((h) => h.platform === p))
  const prices = safeHistory.map((h) => h.price).filter((p) => Number.isFinite(p))

  const ties = new Map(
    data
      .flatMap((row) => seen.filter((p) => Number.isFinite(row[p])).map((p) => tiedAt(row, p)))
      .filter((stores) => stores.length > 1)
      .map((stores) => [tieId(stores), stores])
  )

  const once = data.length === 1
  const floor = Math.floor(Math.min(...prices)) - 1
  const ceiling = Math.ceil(Math.max(...prices)) + 1
  const onceTicks =
    ceiling - floor <= 6
      ? Array.from({ length: ceiling - floor + 1 }, (_, i) => floor + i)
      : Array.from(new Set(prices)).sort((a, b) => a - b)

  const stats: [string, number][] = [
    ['Low', prices.reduce((a, c) => Math.min(a, c), prices[0] ?? 0)],
    ['Mean', prices.length > 0 ? Math.round(prices.reduce((a, c) => a + c, 0) / prices.length) : 0],
    ['High', prices.reduce((a, c) => Math.max(a, c), prices[0] ?? 0)],
  ]

  return (
    <div className="chart">
      <div className="chart-stats">
        <dl>
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{formatAmount(value)}</dd>
            </div>
          ))}
        </dl>
        <p>
          {history.length} {history.length === 1 ? 'snapshot' : 'snapshots'}
        </p>
      </div>

      <div className="chart-plot" data-once={once || undefined}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 24, left: 0, bottom: 0 }}>
            <defs>
              {Array.from(ties, ([id, stores]) => (
                <linearGradient key={id} id={id}>
                  {splitStops(stores).map(([colour, offset], i) => (
                    <stop key={i} offset={`${offset}%`} stopColor={colour} />
                  ))}
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke="var(--color-wine-2)" vertical={false} />
            <XAxis
              dataKey="at"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              ticks={data.map((row) => row.at)}
              tickFormatter={(at: number) => formatDate(new Date(at).toISOString())}
              interval="preserveStartEnd"
              minTickGap={28}
              tick={TICK}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              padding={{ left: 28, right: 28 }}
            />
            <YAxis
              width={52}
              tick={TICK}
              tickFormatter={(v) => `${v}`}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              domain={once ? [floor, ceiling] : ['auto', 'auto']}
              ticks={once ? onceTicks : undefined}
            />
            <Tooltip
              content={Readout}
              cursor={{ stroke: 'var(--color-ink-2)', strokeWidth: 1 }}
              isAnimationActive={false}
            />
            {seen.map((platform) => (
              <Line
                key={platform}
                type="linear"
                dataKey={platform}
                name={PLATFORM_INFO[platform]?.name ?? platform}
                stroke={storeColour(platform)}
                strokeWidth={2.5}
                strokeDasharray={dashOf(platform)}
                dot={({ key, ...point }) => <Point key={key} {...point} platform={platform} grow={once ? 4 : 0} priced={once} />}
                activeDot={({ key, ...point }) => <Point key={key} {...point} platform={platform} grow={once ? 4 : 3} priced={once} />}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <ul aria-label="Stores in this chart" className="chart-key">
        {seen.map((platform) => (
          <li key={platform}>
            <svg aria-hidden="true" width="56" height="14" viewBox="0 0 56 14">
              <line
                x1="0"
                x2="56"
                y1="7"
                y2="7"
                stroke={storeColour(platform)}
                strokeWidth={2.5}
                strokeDasharray={dashOf(platform)}
              />
              <circle cx="28" cy="7" r="5.5" fill={storeColour(platform)} />
            </svg>
            {PLATFORM_INFO[platform]?.name ?? platform}
          </li>
        ))}
      </ul>
    </div>
  )
}
