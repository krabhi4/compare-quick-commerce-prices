import React from 'react'
import { PLATFORM_INFO, PLATFORM_ORDER } from '../utils/normalize'
import { splitFill } from '../utils/stores'
import { Dot } from '../components/Disc'

interface HomePageProps {
  onQuickSearch: (query: string) => void
  children: React.ReactNode
}

const STARTERS = ['milk', 'atta', 'eggs', 'amul butter', 'curd', 'brown bread', 'onion', 'maggi']

export const HomePage: React.FC<HomePageProps> = ({ onQuickSearch, children }) => (
  <div className="start" style={{ '--fill': splitFill(PLATFORM_ORDER) } as React.CSSProperties}>
    <div className="sun">
      <div className="sun-face on-sun">
        <h2>Live grocery prices for one pincode</h2>
        {children}
      </div>
      <dl className="stores">
        <dt>Stores read</dt>
        <dd>
          {PLATFORM_ORDER.map((key) => (
            <span key={key}>
              <Dot stores={[key]} />
              {PLATFORM_INFO[key]?.name ?? key}
            </span>
          ))}
        </dd>
      </dl>
    </div>

    <dl className="starters">
      <dt>Start with</dt>
      <dd>
        {STARTERS.map((item) => (
          <button key={item} type="button" onClick={() => onQuickSearch(item)}>
            {item}
          </button>
        ))}
      </dd>
    </dl>
  </div>
)
