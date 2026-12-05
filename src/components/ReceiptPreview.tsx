import type { Bill } from '../lib/bill/types'
import { calculateTotals, formatCurrency } from '../lib/bill/calculations'
import { Card } from './Card'

interface ReceiptPreviewProps {
  bill: Bill
  fileName?: string | null
}

export function ReceiptPreview({ bill, fileName }: ReceiptPreviewProps) {
  const totals = calculateTotals(bill)

  return (
    <Card title="Receipt preview" className="mx-auto w-full max-w-lg">
      <div className="rounded-xl border border-dashed border-stone-300 bg-lauk-50/50 p-4 font-mono text-sm text-stone-800">
        <div className="text-center">
          <p className="font-bold uppercase tracking-wide">{bill.restaurantName || 'Unknown Restaurant'}</p>
          <p className="text-xs text-stone-500">{bill.date}</p>
          <p className="text-xs text-stone-500">{bill.items.length} item{bill.items.length === 1 ? '' : 's'}</p>
          {fileName && <p className="mt-1 text-xs text-stone-400">📷 {fileName}</p>}
        </div>
        <div className="my-3 border-t border-dashed border-stone-300" />
        <ul className="space-y-1.5">
          {bill.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-2">
              <span className="truncate">
                {item.name} <span className="text-stone-500">×{item.quantity}</span>
              </span>
              <span>{formatCurrency(item.quantity * item.unitPrice)}</span>
            </li>
          ))}
        </ul>
        <div className="my-3 border-t border-dashed border-stone-300" />
        <div className="space-y-1">
          <div className="flex justify-between text-stone-600">
            <span>Subtotal</span>
            <span>{formatCurrency(bill.subtotal)}</span>
          </div>
          {bill.discount !== 0 && (
            <div className="flex justify-between text-stone-600">
              <span>Discount</span>
              <span>−{formatCurrency(bill.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-stone-600">
            <span>SST{bill.sstMode === 'percent' ? ` (${bill.sst}%)` : ''}</span>
            <span>{formatCurrency(totals.sstAmount)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>Service charge</span>
            <span>{formatCurrency(totals.serviceChargeAmount)}</span>
          </div>
          {bill.rounding !== 0 && (
            <div className="flex justify-between text-stone-600">
              <span>Rounding</span>
              <span>{formatCurrency(bill.rounding)}</span>
            </div>
          )}
        </div>
        <div className="mt-3 flex justify-between border-t border-stone-300 pt-2 text-base font-bold">
          <span>TOTAL</span>
          <span>RM {formatCurrency(totals.grandTotal)}</span>
        </div>
        <p className="mt-3 text-center text-xs text-stone-400">Terima kasih! 🙏</p>
      </div>
    </Card>
  )
}
