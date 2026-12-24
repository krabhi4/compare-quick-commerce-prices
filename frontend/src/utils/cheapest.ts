import type { GroupedProduct } from '../hooks/useSearch'
import { storeName } from './stores'

export const cheapestStores = (product: GroupedProduct) => {
  const tied = product.platforms.filter((p) => p.price === product.cheapest_price)
  const available = tied.filter((p) => p.in_stock)
  const stores = (available.length > 0 ? available : tied).map((p) => p.platform.toLowerCase())
  return { stores, soldOut: available.length === 0 }
}

export const cheapestCaption = (product: GroupedProduct): string[] => {
  const { stores, soldOut } = cheapestStores(product)
  const names = stores.length > 2 ? [`${stores.length} stores`] : stores.map(storeName)
  return soldOut ? [...names.slice(0, -1), `${names[names.length - 1]}, out`] : names
}
