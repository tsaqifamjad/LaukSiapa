export interface BillItem {
  id: string
  name: string
  quantity: number
  unitPrice: number
}

export type ChargeMode = 'percent' | 'amount'

export interface Bill {
  restaurantName: string
  date: string
  items: BillItem[]
  /** Item sum when the bill loads; the host may override it manually. */
  subtotal: number
  /** RM discount (e.g. DISC RM 3.25, promo), subtracted from subtotal. */
  discount: number
  serviceCharge: number
  sst: number
  /** Which base the serviceCharge / sst numbers refer to. */
  serviceChargeMode: ChargeMode
  sstMode: ChargeMode
  /** RM adjustment, may be positive, negative or 0 (sen rounding). */
  rounding: number
  /** Object URL of an uploaded receipt photo, for reference while editing. */
  imageUrl?: string | null
}

export interface BillTotals {
  itemsTotal: number
  chargeableAmount: number
  serviceChargeAmount: number
  sstAmount: number
  grandTotal: number
}

export function createEmptyBill(): Bill {
  return {
    restaurantName: '',
    date: new Date().toISOString().slice(0, 10),
    items: [],
    subtotal: 0,
    discount: 0,
    serviceCharge: 0,
    sst: 0,
    serviceChargeMode: 'percent',
    sstMode: 'percent',
    rounding: 0,
  }
}
