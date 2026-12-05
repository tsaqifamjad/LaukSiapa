import { useRef, useState } from 'react'
import type { Bill, BillItem, ChargeMode } from '../lib/bill/types'
import { calculateItemsTotal, calculateTotals, formatCurrency } from '../lib/bill/calculations'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'

interface ReviewBillPageProps {
  bill: Bill
  onBack: () => void
  onContinue: () => void
}

interface ChargeRowProps {
  label: string
  value: number
  onChange: (value: number) => void
}

function ChargeRow({ label, value, onChange }: ChargeRowProps) {
  return (
    <label className="flex items-center justify-between gap-4 py-2">
      <span className="text-sm font-medium text-stone-600">{label}</span>
      <input
        type="number"
        step="0.01"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-28 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-right font-mono text-sm text-stone-900 outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
      />
    </label>
  )
}

interface ModeChargeRowProps {
  label: string
  value: number
  mode: ChargeMode
  computedAmount: number
  onValueChange: (value: number) => void
  onModeChange: (mode: ChargeMode) => void
}

/** Editable charge whose value is a % or a flat RM amount, with a mode toggle. */
function ModeChargeRow({
  label,
  value,
  mode,
  computedAmount,
  onValueChange,
  onModeChange,
}: ModeChargeRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <span className="block text-sm font-medium text-stone-600">{label}</span>
        <span className="block text-xs text-stone-400">
          = RM {formatCurrency(computedAmount)}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="flex overflow-hidden rounded-full ring-1 ring-stone-300">
          {(['percent', 'amount'] as ChargeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              className={`px-2.5 py-1 text-xs font-semibold transition ${
                mode === m
                  ? 'bg-lauk-600 text-white'
                  : 'bg-white text-stone-500 hover:bg-stone-50'
              }`}
            >
              {m === 'percent' ? '%' : 'RM'}
            </button>
          ))}
        </div>
        <input
          type="number"
          step="0.01"
          min={mode === 'percent' ? 0 : undefined}
          value={value}
          onChange={(e) =>
            onValueChange(mode === 'percent'
              ? Math.min(100, Math.max(0, Number(e.target.value) || 0))
              : Number(e.target.value) || 0)
          }
          className="w-24 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-right font-mono text-sm text-stone-900 outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
        />
      </div>
    </div>
  )
}

export function ReviewBillPage({ bill: initialBill, onBack, onContinue }: ReviewBillPageProps) {
  const [bill, setBill] = useState<Bill>(initialBill)
  const [newItemName, setNewItemName] = useState('')
  const [newItemPrice, setNewItemPrice] = useState('')
  const newItemInputRef = useRef<HTMLInputElement>(null)

  const totals = calculateTotals(bill)
  const grandTotal = totals.grandTotal

  function updateField<K extends keyof Bill>(field: K, value: Bill[K]) {
    setBill((prev) => ({ ...prev, [field]: value }))
  }

  function updateItem(id: string, patch: Partial<BillItem>) {
    setBill((prev) => {
      const items = prev.items.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              // Prices and quantities are never negative.
              quantity: patch.quantity !== undefined ? Math.max(1, patch.quantity) : item.quantity,
              unitPrice: patch.unitPrice !== undefined ? Math.max(0, patch.unitPrice) : item.unitPrice,
            }
          : item,
      )
      // Keep the subtotal in sync with the line items unless charges were
      // edited manually — items are the source of truth for the subtotal.
      return { ...prev, items, subtotal: calculateItemsTotal(items) }
    })
  }

  function deleteItem(id: string) {
    setBill((prev) => {
      const items = prev.items.filter((item) => item.id !== id)
      return { ...prev, items, subtotal: calculateItemsTotal(items) }
    })
  }

  function addItem() {
    const name = newItemName.trim()
    const price = Math.max(0, Number(newItemPrice))
    if (!name || Number.isNaN(price)) return
    setBill((prev) => {
      const items = [
        ...prev.items,
        { id: `item-${Date.now()}`, name, quantity: 1, unitPrice: price },
      ]
      return { ...prev, items, subtotal: calculateItemsTotal(items) }
    })
    setNewItemName('')
    setNewItemPrice('')
  }

  return (
    <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
      <PageHeader
        title="Review & edit bill"
        subtitle="Check the details before splitting"
        onBack={onBack}
      />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6 sm:px-6">
        {bill.imageUrl && (
          <details className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200/60">
            <summary className="cursor-pointer text-sm font-semibold uppercase tracking-wide text-stone-500">
              📷 Uploaded receipt (tap to view while editing)
            </summary>
            <img
              src={bill.imageUrl}
              alt="Uploaded receipt"
              className="mt-4 max-h-96 w-full rounded-xl border border-stone-200 bg-white object-contain"
            />
          </details>
        )}

        <Card title="Restaurant">
          <div className="grid gap-3">
            <TextField
              label="Restaurant name"
              value={bill.restaurantName}
              onChange={(e) => updateField('restaurantName', e.target.value)}
              placeholder="e.g. Restoran Nasi Kandar Pelita"
            />
            <TextField
              label="Date"
              type="date"
              value={bill.date}
              onChange={(e) => updateField('date', e.target.value)}
            />
          </div>
        </Card>

        <Card title="Food items">
          <ul className="divide-y divide-stone-100">
            {bill.items.map((item) => (
              <li key={item.id} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 py-3">
                <input
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  aria-label="Item name"
                  className="col-span-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-900 outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
                />
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1 text-xs text-stone-500">
                    Qty
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-14 rounded-lg border border-stone-300 bg-white px-2 py-1 text-center font-mono text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-xs text-stone-500">
                    RM
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-20 rounded-lg border border-stone-300 bg-white px-2 py-1 text-right font-mono text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
                    />
                  </label>
                  <span className="ml-auto hidden font-mono text-sm text-stone-600 sm:block">
                    = RM {formatCurrency(item.quantity * item.unitPrice)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 self-center">
                  <span className="font-mono text-sm text-stone-600 sm:hidden">
                    = RM {formatCurrency(item.quantity * item.unitPrice)}
                  </span>
                  <button
                    onClick={() => deleteItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="h-8 w-8 rounded-full bg-red-50 text-red-600 transition hover:bg-red-100 active:scale-95"
                  >
                    🗑
                  </button>
                </div>
              </li>
            ))}
            {bill.items.length === 0 && (
              <li className="py-4 text-center text-sm text-stone-400">
                No items yet — add one below.
              </li>
            )}
          </ul>

          <div className="mt-4 border-t border-stone-100 pt-4">
            <Button fullWidth variant="secondary" onClick={() => newItemInputRef.current?.focus()}>
              + Add Food Item
            </Button>
            <div className="mt-3 flex gap-2">
              <input
                ref={newItemInputRef}
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="New item name"
                className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="RM"
                className="w-20 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-right font-mono text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
              />
              <Button variant="pandan" onClick={addItem} disabled={!newItemName.trim() || !Number(newItemPrice)}>
                Add
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Charges">
          <div className="flex items-center justify-between py-2">
            <span className="text-sm font-medium text-stone-600">Items total (auto)</span>
            <span className="font-mono text-sm text-stone-500">
              RM {formatCurrency(totals.itemsTotal)}
            </span>
          </div>
          <ChargeRow
            label="Subtotal (RM)"
            value={bill.subtotal}
            onChange={(v) => updateField('subtotal', Math.max(0, v))}
          />
          <ChargeRow
            label="Discount (RM)"
            value={bill.discount}
            onChange={(v) => updateField('discount', Math.max(0, v))}
          />
          <ModeChargeRow
            label="Service charge"
            value={bill.serviceCharge}
            mode={bill.serviceChargeMode}
            computedAmount={totals.serviceChargeAmount}
            onValueChange={(v) => updateField('serviceCharge', v)}
            onModeChange={(m) => updateField('serviceChargeMode', m)}
          />
          <ModeChargeRow
            label="SST"
            value={bill.sst}
            mode={bill.sstMode}
            computedAmount={totals.sstAmount}
            onValueChange={(v) => updateField('sst', v)}
            onModeChange={(m) => updateField('sstMode', m)}
          />
          <ChargeRow
            label="Rounding (RM ±)"
            value={bill.rounding}
            onChange={(v) => updateField('rounding', v)}
          />
          <div className="mt-2 rounded-xl bg-pandan-50 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-pandan-700">Grand total</span>
              <span className="font-mono text-lg font-bold text-pandan-700">
                RM {formatCurrency(grandTotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-pandan-700/70">
              (RM {formatCurrency(bill.subtotal)} − RM {formatCurrency(bill.discount)}) + RM{' '}
              {formatCurrency(totals.serviceChargeAmount)} + RM {formatCurrency(totals.sstAmount)}{' '}
              + RM {formatCurrency(bill.rounding)}
            </p>
          </div>
          <p className="mt-2 text-xs text-stone-400">
            All amounts in Malaysian Ringgit (RM). Editing any value recalculates the
            total instantly. Items currently add up to RM{' '}
            {formatCurrency(totals.itemsTotal)}.
          </p>
        </Card>

        <Card title="Receipt summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Restaurant</dt>
              <dd className="truncate font-medium text-stone-900">
                {bill.restaurantName || '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Date</dt>
              <dd className="font-medium text-stone-900">{bill.date}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Total items</dt>
              <dd className="font-medium text-stone-900">{bill.items.length}</dd>
            </div>
            <div className="border-t border-dashed border-stone-200 pt-2" />
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Items total</dt>
              <dd className="font-mono text-stone-900">RM {formatCurrency(totals.itemsTotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Subtotal</dt>
              <dd className="font-mono text-stone-900">RM {formatCurrency(bill.subtotal)}</dd>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Discount</dt>
                <dd className="font-mono text-stone-900">
                  − RM {formatCurrency(bill.discount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">
                Service charge ({bill.serviceChargeMode === 'percent' ? `${bill.serviceCharge}%` : 'flat'})
              </dt>
              <dd className="font-mono text-stone-900">
                RM {formatCurrency(totals.serviceChargeAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">
                SST ({bill.sstMode === 'percent' ? `${bill.sst}%` : 'flat'})
              </dt>
              <dd className="font-mono text-stone-900">RM {formatCurrency(totals.sstAmount)}</dd>
            </div>
            {bill.rounding !== 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Rounding</dt>
                <dd className="font-mono text-stone-900">
                  {bill.rounding > 0 ? '+' : ''}RM {formatCurrency(bill.rounding)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 rounded-xl bg-pandan-50 px-4 py-3">
              <dt className="font-semibold text-pandan-700">Grand total</dt>
              <dd className="font-mono text-lg font-bold text-pandan-700">
                RM {formatCurrency(grandTotal)}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="pb-2">
          <Button fullWidth variant="pandan" className="py-3.5 text-base" onClick={onContinue}>
            Continue to split with friends →
          </Button>
          <p className="mt-2 text-center text-xs text-stone-400">
            Save the bill and share it with your friends.
          </p>
        </div>
      </main>
      <div className="h-4" />
    </div>
  )
}
