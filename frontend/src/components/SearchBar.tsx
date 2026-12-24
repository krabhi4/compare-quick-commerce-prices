import React, { useEffect, useRef } from 'react'
import type { Ask } from '../hooks/useAsk'

interface SearchBarProps {
  ask: Ask
  onSearch: (query: string, pin: string) => void
  loading: boolean
  currentPin: string
  onUpdatePin: (pin: string) => void
  onDetectLocation: () => void
  detectingLocation: boolean
  locationError?: string | null
}

export const SearchBar: React.FC<SearchBarProps> = ({
  ask,
  onSearch,
  loading,
  currentPin,
  onUpdatePin,
  onDetectLocation,
  detectingLocation,
  locationError,
}) => {
  const { query, setQuery, pin, setPin, editingPin, setEditingPin } = ask
  const pinField = useRef<HTMLInputElement>(null)
  const changePin = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editingPin)

  useEffect(() => {
    if (wasEditing.current === editingPin) return
    wasEditing.current = editingPin
    if (editingPin) pinField.current?.select()
    else changePin.current?.focus()
  }, [editingPin])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || loading) return
    onSearch(query.trim(), editingPin && pin.length === 6 ? pin : currentPin)
  }

  const savePin = () => {
    if (pin.length === 6) {
      onUpdatePin(pin)
      setEditingPin(false)
    }
  }

  return (
    <>
      <form onSubmit={submit} className="ask">
        <label htmlFor="q">Grocery item</label>
        <div className="ask-pair">
          <input
            id="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="milk, atta, eggs, amul butter"
            disabled={loading}
            autoComplete="off"
            className="field"
          />
          <button type="submit" disabled={loading} aria-busy={loading}>
            {loading ? 'Reading…' : 'Read prices'}
          </button>
        </div>
      </form>

      <div className="pin" data-editing={editingPin || undefined}>
        {editingPin ? (
          <>
            <label htmlFor="pin">Pincode</label>
            <input
              ref={pinField}
              id="pin"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                savePin()
              }}
              className="field"
            />
            <button type="button" onClick={savePin} disabled={pin.length !== 6} className="link">
              Set
            </button>
            <button type="button" onClick={() => setEditingPin(false)} className="link">
              Cancel
            </button>
            <button
              type="button"
              onClick={onDetectLocation}
              disabled={detectingLocation}
              className="link"
            >
              {detectingLocation ? 'Locating…' : 'Use my location'}
            </button>
          </>
        ) : (
          <>
            <span>Pincode</span>
            <b>{currentPin}</b>
            <button
              ref={changePin}
              type="button"
              onClick={() => {
                setPin(currentPin)
                setEditingPin(true)
              }}
              className="link"
            >
              Change
            </button>
          </>
        )}

        {locationError && (
          <p role="alert" className="fault">
            {locationError}
          </p>
        )}
      </div>
    </>
  )
}
