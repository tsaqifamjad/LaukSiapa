import type { Bill, BillItem } from '../bill/types'
import { calculateTotals, round2 } from '../bill/calculations'

const BILLS_KEY = 'lauksiapa.bills'
const PARTICIPANTS_KEY = 'lauksiapa.participants'

export interface StoredBill extends Bill {
  id: string
  /** Random host-only token; later used to authorise host actions. */
  hostToken: string
  createdAt: number
  /** Compressed data URL of the host's DuitNow QR image (or null). */
  duitnowQr: string | null
}

/** Member-side status: unpaid → pending (proof submitted) → paid (host verified). */
export type PaymentStatus = 'unpaid' | 'pending' | 'paid'

/**
 * A participant's selections on a bill.
 * - ownQty[itemId]: quantity the participant claims as their own portion.
 * - sharedItemIds: "Kongsi Lauk" dishes whose cost is split equally among
 *   all participants who marked the same dish shared.
 */
export interface Participant {
  id: string
  billId: string
  name: string
  ownQty: Record<string, number>
  sharedItemIds: string[]
  /** Compressed data URL of the payment proof image (or null). */
  proofImage: string | null
  status: PaymentStatus
  paidAt: number | null
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export function createShareLink(billId: string): string {
  return `${window.location.origin}${window.location.pathname}#/bill/${billId}`
}

export function parseBillIdFromHash(): string | null {
  const match = window.location.hash.match(/^#\/bill\/([A-Za-z0-9]+)$/)
  return match ? match[1] : null
}

export function saveBill(bill: Bill, duitnowQr: string | null = null): StoredBill {
  const stored: StoredBill = {
    ...bill,
    id: generateId(),
    hostToken: generateId(),
    createdAt: Date.now(),
    duitnowQr,
  }
  const bills = readJson<StoredBill[]>(BILLS_KEY, [])
  bills.push(stored)
  writeJson(BILLS_KEY, bills)
  return stored
}

export function getBill(billId: string): StoredBill | null {
  return readJson<StoredBill[]>(BILLS_KEY, []).find((b) => b.id === billId) ?? null
}

export function updateBillQr(billId: string, duitnowQr: string | null) {
  const bills = readJson<StoredBill[]>(BILLS_KEY, [])
  const updated = bills.map((b) => (b.id === billId ? { ...b, duitnowQr } : b))
  writeJson(BILLS_KEY, updated)
}

export function getParticipants(billId: string): Participant[] {
  return readJson<Participant[]>(PARTICIPANTS_KEY, []).filter((p) => p.billId === billId)
}

export function upsertParticipant(participant: Participant) {
  const all = readJson<Participant[]>(PARTICIPANTS_KEY, [])
  const index = all.findIndex((p) => p.id === participant.id)
  if (index >= 0) {
    all[index] = participant
  } else {
    all.push(participant)
  }
  writeJson(PARTICIPANTS_KEY, all)
}

export function updateParticipant(participantId: string, patch: Partial<Participant>) {
  const all = readJson<Participant[]>(PARTICIPANTS_KEY, [])
  writeJson(
    PARTICIPANTS_KEY,
    all.map((p) => (p.id === participantId ? { ...p, ...patch } : p)),
  )
}

export function itemCost(item: BillItem, qty: number): number {
  return round2(item.unitPrice * qty)
}

export interface ParticipantShare {
  foodOwn: number
  foodShared: number
  discountShare: number
  serviceChargeShare: number
  sstShare: number
  roundingShare: number
  total: number
}

/**
 * Fair-share calculation for one participant.
 *
 * Own items: unitPrice × claimed qty.
 * Shared dishes ("Kongsi Lauk"): the dish cost is divided equally among all
 * participants who marked that same dish as shared (e.g. 3 people × RM 6 dish
 * = RM 2 each), regardless of their own quantities.
 *
 * Receipt-level adjustments (discount, service charge, SST, rounding) are
 * split proportionally to each participant's food subtotal relative to the
 * combined food subtotal of all participants on the bill.
 */
export function calculateParticipantShare(
  stored: StoredBill,
  participant: Participant,
  allParticipants: Participant[],
): ParticipantShare {
  const totals = calculateTotals(stored)

  // Total claimed quantities per item across everyone (own + shared joiners).
  const sharedJoinersByItem = new Map<string, number>()
  for (const p of allParticipants) {
    if (p.sharedItemIds.includes('')) continue
    for (const itemId of p.sharedItemIds) {
      sharedJoinersByItem.set(itemId, (sharedJoinersByItem.get(itemId) ?? 0) + 1)
    }
  }

  let foodOwn = 0
  let foodShared = 0
  for (const item of stored.items) {
    const ownQty = participant.ownQty[item.id] ?? 0
    if (ownQty > 0) foodOwn += item.unitPrice * ownQty

    if (participant.sharedItemIds.includes(item.id)) {
      // Only participants with no own quantity of the same item may share it,
      // otherwise their own qty already covers their portion.
      const joiners = Math.max(1, sharedJoinersByItem.get(item.id) ?? 1)
      foodShared += item.unitPrice * item.quantity / joiners
    }
  }
  foodOwn = round2(foodOwn)
  foodShared = round2(foodShared)
  const foodSubtotal = round2(foodOwn + foodShared)

  // Proportional split of receipt-level adjustments.
  const everyoneFood = allParticipants.reduce((sum, p) => {
    let s = 0
    for (const item of stored.items) {
      s += item.unitPrice * (p.ownQty[item.id] ?? 0)
      if (p.sharedItemIds.includes(item.id)) {
        const joiners = Math.max(1, sharedJoinersByItem.get(item.id) ?? 1)
        s += (item.unitPrice * item.quantity) / joiners
      }
    }
    return sum + s
  }, 0)

  const ratio = everyoneFood > 0 ? foodSubtotal / everyoneFood : 0
  const discountShare = round2(-stored.discount * ratio)
  const serviceChargeShare = round2(totals.serviceChargeAmount * ratio)
  const sstShare = round2(totals.sstAmount * ratio)
  const roundingShare = round2(stored.rounding * ratio)

  const total = round2(
    Math.max(0, foodSubtotal + discountShare + serviceChargeShare + sstShare + roundingShare),
  )

  return {
    foodOwn,
    foodShared,
    discountShare,
    serviceChargeShare,
    sstShare,
    roundingShare,
    total,
  }
}

export function formatRinggit(value: number): string {
  return value.toFixed(2)
}

/**
 * Downscale an image file to a JPEG data URL (max 720px) so receipt photos
 * and payment proofs fit comfortably in localStorage.
 */
export function compressImage(file: File, maxSize = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not load image'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}
