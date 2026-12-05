import type { Bill, BillItem, BillTotals } from './types'

export function calculateItemsTotal(items: BillItem[]): number {
  return round2(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0))
}

/**
 * Grand Total = (Subtotal - Discount) + Service Charge + SST + Rounding.
 * Service charge and SST can be a % of the discounted subtotal or a flat RM
 * amount. The grand total never goes negative.
 */
export function calculateTotals(bill: Bill): BillTotals {
  const itemsTotal = calculateItemsTotal(bill.items)
  const chargeableAmount = Math.max(0, round2(bill.subtotal - bill.discount))
  const serviceChargeAmount = round2(
    bill.serviceChargeMode === 'percent'
      ? (chargeableAmount * clampPercent(bill.serviceCharge)) / 100
      : bill.serviceCharge,
  )
  const sstAmount = round2(
    bill.sstMode === 'percent'
      ? (chargeableAmount * clampPercent(bill.sst)) / 100
      : bill.sst,
  )
  const grandTotal = Math.max(
    0,
    round2(chargeableAmount + serviceChargeAmount + sstAmount + bill.rounding),
  )
  return { itemsTotal, chargeableAmount, serviceChargeAmount, sstAmount, grandTotal }
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function formatCurrency(value: number): string {
  return value.toFixed(2)
}
