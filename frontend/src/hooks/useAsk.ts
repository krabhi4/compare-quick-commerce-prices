import { useState } from 'react'

export function useAsk() {
  const [query, setQuery] = useState('')
  const [pin, setPin] = useState('')
  const [editingPin, setEditingPin] = useState(false)

  return { query, setQuery, pin, setPin, editingPin, setEditingPin }
}

export type Ask = ReturnType<typeof useAsk>
