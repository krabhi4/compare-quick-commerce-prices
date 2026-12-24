import React, { useState, useEffect, useRef } from 'react'
import { useSearch } from './hooks/useSearch'
import { useLocation } from './hooks/useLocation'
import { useAsk } from './hooks/useAsk'
import { SearchBar } from './components/SearchBar'
import { ResultsPage } from './pages/Results'
import { AlertsPage } from './pages/Alerts'
import { HistoryPage } from './pages/History'
import { HomePage } from './pages/Home'

type ActiveTab = 'board' | 'trends' | 'alerts'

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'board', label: 'Board' },
  { id: 'trends', label: 'Trends' },
  { id: 'alerts', label: 'Alerts' },
]

type Mode = 'system' | 'light' | 'dark'

const readMode = (): Mode => {
  try {
    const saved = localStorage.getItem('mode')
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('board')
  const [mode, setMode] = useState<Mode>(readMode)
  const [alertPreset, setAlertPreset] = useState<{ query: string; price: number } | null>(null)

  const ask = useAsk()
  const { results, loading, error, isCached, lastQuery, executeSearch } = useSearch()
  const {
    location,
    detecting: detectingLocation,
    error: locationError,
    updateLocation,
    detectLocation,
  } = useLocation()

  useEffect(() => {
    const base = 'QuickCompare'
    const query = lastQuery?.trim()
    const pin = location?.pin?.trim()
    if (activeTab === 'trends') document.title = `Trends · ${base}`
    else if (activeTab === 'alerts') document.title = `Alerts · ${base}`
    else if (loading && query) document.title = `Reading ${query}... · ${base}`
    else if (query && pin) document.title = `${query} · ${pin} · ${base}`
    else if (query) document.title = `${query} · ${base}`
    else document.title = base
  }, [activeTab, loading, lastQuery, location?.pin])

  useEffect(() => {
    const root = document.documentElement
    if (mode === 'system') delete root.dataset.mode
    else root.dataset.mode = mode
    try {
      if (mode === 'system') localStorage.removeItem('mode')
      else localStorage.setItem('mode', mode)
    } catch {
      return
    }
  }, [mode])

  const showBoard = results.length > 0 || loading || Boolean(lastQuery) || Boolean(error)
  const leftHome = useRef(false)

  useEffect(() => {
    if (loading || !leftHome.current) return
    leftHome.current = false
    if (document.activeElement && document.activeElement !== document.body) return
    const next = results.length > 0 ? '[data-results-heading]' : '#q'
    document.querySelector<HTMLElement>(next)?.focus({ preventScroll: true })
  }, [loading, results])

  const goTo = (tab: ActiveTab) => {
    if (tab !== 'board') ask.setEditingPin(false)
    setActiveTab(tab)
  }

  const handleSearch = (query: string, pin: string) => {
    if (!showBoard) leftHome.current = true
    setActiveTab('board')
    executeSearch(query, pin, [], location.lat, location.lon)
  }

  const openAlert = (productName: string, currentPrice: number) => {
    setAlertPreset({ query: productName, price: currentPrice })
    goTo('alerts')
  }

  const searchBar = (
    <SearchBar
      ask={ask}
      onSearch={handleSearch}
      loading={loading}
      currentPin={location.pin}
      onUpdatePin={(pin) => updateLocation(pin)}
      onDetectLocation={detectLocation}
      detectingLocation={detectingLocation}
      locationError={locationError}
    />
  )

  const quickSearch = (query: string) => {
    ask.setQuery(query)
    handleSearch(query, location.pin)
  }

  const announcement = loading
    ? `Reading ${lastQuery}`
    : results.length > 0
      ? `${results.length} ${results.length === 1 ? 'match' : 'matches'} for ${lastQuery}`
      : ''

  return (
    <div className="shell">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <header className="strip on-wine">
        <button type="button" onClick={() => goTo('board')} className="wordmark">
          QuickCompare
        </button>

        <nav aria-label="Screens" className="tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => goTo(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === 'board' && showBoard && searchBar}

        <label className="theme">
          <span>Theme</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </header>

      <main>
        {activeTab === 'board' &&
          (showBoard ? (
            <ResultsPage
              results={results}
              loading={loading}
              error={error}
              isCached={isCached}
              lastQuery={lastQuery}
              onSetAlert={openAlert}
            />
          ) : (
            <HomePage onQuickSearch={quickSearch}>{searchBar}</HomePage>
          ))}

        {activeTab === 'trends' && <HistoryPage />}

        {activeTab === 'alerts' && (
          <AlertsPage
            currentPin={location.pin}
            initialQuery={alertPreset?.query}
            initialPrice={alertPreset?.price}
          />
        )}
      </main>
    </div>
  )
}

export default App
