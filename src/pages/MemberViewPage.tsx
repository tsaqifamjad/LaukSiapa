import { useEffect, useRef, useState } from 'react'
import type { BillItem } from '../lib/bill/types'
import {
  compressImage,
  formatRinggit,
  generateId,
  getBill,
  getParticipants,
  calculateParticipantShare,
  upsertParticipant,
  updateParticipant,
  type Participant,
  type ParticipantShare,
  type StoredBill,
} from '../lib/storage/bills'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { Button } from '../components/Button'

interface MemberViewPageProps {
  billId: string
}

/** sessionStorage keeps the chosen participant per tab so two tabs = two friends. */
const MEMBER_KEY = (billId: string) => `lauksiapa.member.${billId}`

export function MemberViewPage({ billId }: MemberViewPageProps) {
  const stored: StoredBill | null = getBill(billId)
  const [participants, setParticipants] = useState<Participant[]>(() =>
    getParticipants(billId),
  )
  const [nameInput, setNameInput] = useState('')
  const [me, setMe] = useState<Participant | null>(() => {
    try {
      const savedId = sessionStorage.getItem(MEMBER_KEY(billId))
      if (!savedId) return null
      return getParticipants(billId).find((p) => p.id === savedId) ?? null
    } catch {
      return null
    }
  })
  const [proofFile, setProofFile] = useState<File | null>(null)
  const proofInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Refresh participants so claims made in other tabs appear here too.
    const interval = setInterval(() => setParticipants(getParticipants(billId)), 2000)
    return () => clearInterval(interval)
  }, [billId])

  if (!stored) {
    return (
      <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
        <PageHeader title="Bill not found" onBack={() => (window.location.hash = '')} />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
          <Card>
            <p className="text-center text-sm text-stone-600">
              This bill link doesn't exist in this browser's localStorage. Bills are
              saved locally in this demo, so the host must create the bill in this
              same browser.
            </p>
          </Card>
        </main>
      </div>
    )
  }

  function persist(participant: Participant) {
    upsertParticipant(participant)
    setMe(participant)
    try {
      sessionStorage.setItem(MEMBER_KEY(billId), participant.id)
    } catch {
      // sessionStorage unavailable — member switching still works in-tab.
    }
  }

  function handleJoin() {
    const memberName = nameInput.trim()
    if (!memberName) return
    persist({
      id: generateId(),
      billId,
      name: memberName,
      ownQty: {},
      sharedItemIds: [],
      proofImage: null,
      status: 'unpaid',
      paidAt: null,
    })
  }

  function switchTo(participant: Participant) {
    setProofFile(null)
    persist(participant)
  }

  function setOwnQty(item: BillItem, qty: number) {
    if (!me || me.status !== 'unpaid') return
    const ownQty = { ...me.ownQty }
    if (qty > 0) {
      ownQty[item.id] = qty
    } else {
      delete ownQty[item.id]
    }
    // Own quantity and Kongsi Lauk are mutually exclusive per item.
    const sharedItemIds = qty > 0
      ? me.sharedItemIds.filter((id) => id !== item.id)
      : me.sharedItemIds
    persist({ ...me, ownQty, sharedItemIds })
  }

  function toggleShared(item: BillItem) {
    if (!me || me.status !== 'unpaid') return
    const isShared = me.sharedItemIds.includes(item.id)
    const ownQty = { ...me.ownQty }
    if (!isShared) delete ownQty[item.id]
    persist({
      ...me,
      ownQty,
      sharedItemIds: isShared
        ? me.sharedItemIds.filter((id) => id !== item.id)
        : [...me.sharedItemIds, item.id],
    })
  }

  function shareBadge(item: BillItem) {
    const sharers = participants.filter((p) => p.sharedItemIds.includes(item.id))
    if (sharers.length === 0) return null
    const each = formatRinggit((item.unitPrice * item.quantity) / sharers.length)
    return { sharers, each }
  }

  async function handleSubmitPayment() {
    if (!me || !proofFile) return
    const proof = await compressImage(proofFile)
    updateParticipant(me.id, { status: 'pending', paidAt: Date.now(), proofImage: proof })
    setMe({ ...me, status: 'pending', paidAt: Date.now(), proofImage: proof })
    setParticipants(getParticipants(billId))
  }

  const share: ParticipantShare | null = me
    ? calculateParticipantShare(stored, me, participants)
    : null

  return (
    <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
      <PageHeader
        title="Member view"
        subtitle={stored.restaurantName || 'Untitled bill'}
        onBack={() => (window.location.hash = '')}
      />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6 sm:px-6">
        {/* Entry / switch participant — shown also after joining for quick testing */}
        <Card title={me ? 'You are viewing as' : 'Join this bill'}>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {participants.map((p) => (
                <button
                  key={p.id}
                  onClick={() => switchTo(p)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    p.id === me?.id
                      ? 'bg-pandan-600 text-white'
                      : 'bg-white text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {p.name}
                  {p.status !== 'unpaid' && ' ✅'}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Add another name (e.g. Aiman)"
                className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25"
              />
              <Button variant="pandan" onClick={handleJoin} disabled={!nameInput.trim()}>
                Join
              </Button>
            </div>
            {me && (
              <p className="text-xs text-stone-400">
                Tap a name to switch participants — handy for testing multiple
                friends, even across browser tabs.
              </p>
            )}
          </div>
        </Card>

        {/* Read-only receipt */}
        <Card title={`Receipt (read-only) — ${stored.date}`}>
          <ul className="divide-y divide-stone-100">
            {stored.items.map((item) => {
              const badge = shareBadge(item)
              return (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900">
                      {item.name} <span className="text-stone-500">×{item.quantity}</span>
                    </p>
                    {badge && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-lauk-100 px-2 py-0.5 text-xs font-semibold text-lauk-700">
                          🍛 Kongsi Lauk · RM {badge.each}/person
                        </span>
                        {badge.sharers.map((s) => (
                          <span
                            key={s.id}
                            className={`rounded-full px-2 py-0.5 text-xs ${
                              s.id === me?.id
                                ? 'bg-pandan-100 font-semibold text-pandan-700'
                                : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-sm text-stone-600">
                    RM {formatRinggit(item.quantity * item.unitPrice)}
                  </span>                </li>
              )
            })}
          </ul>
        </Card>

        {me && (
          <>
            {/* Selection: own quantity or Kongsi Lauk */}
            <Card title="1. What did you eat?">
              <ul className="space-y-3">
                {stored.items.map((item) => {
                  const isMine = (me.ownQty[item.id] ?? 0) > 0
                  const isShared = me.sharedItemIds.includes(item.id)
                  return (
                    <li
                      key={item.id}
                      className={`rounded-xl border px-3.5 py-3 transition ${
                        isMine || isShared
                          ? isShared
                            ? 'border-lauk-500 bg-lauk-50'
                            : 'border-pandan-500 bg-pandan-50'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-medium text-stone-900">
                          {item.name}
                          <span className="ml-1 text-xs text-stone-500">RM {formatRinggit(item.unitPrice)}/unit</span>
                        </span>
                        <label className="flex shrink-0 items-center gap-1.5 text-xs text-stone-500">
                          Qty
                          <input
                            type="number"
                            min="0"
                            max={item.quantity}
                            value={me.ownQty[item.id] ?? 0}
                            onChange={(e) =>
                              setOwnQty(item, Math.min(item.quantity, Math.max(0, Number(e.target.value) || 0)))
                            }
                            disabled={me.status !== 'unpaid'}
                            className="w-14 rounded-lg border border-stone-300 bg-white px-2 py-1 text-center font-mono text-sm outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25 disabled:opacity-50"
                          />
                        </label>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleShared(item)}
                          disabled={me.status !== 'unpaid'}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            isShared
                              ? 'bg-lauk-600 text-white'
                              : 'bg-white text-lauk-700 ring-1 ring-lauk-300 hover:bg-lauk-50'
                          }`}
                        >
                          🍛 {isShared ? 'Sharing this dish' : 'Kongsi Lauk (share dish)'}
                        </button>
                        <span className="font-mono text-xs text-stone-500">
                          {isMine && `You: RM ${formatRinggit(item.unitPrice * me.ownQty[item.id])}`}
                          {isMine && isShared && ' · '}
                          {isShared && `Shared ÷${shareBadge(item)?.sharers.length ?? 1}`}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-3 text-xs text-stone-400">
                Enter a quantity for items that are yours alone, or tap
                "Kongsi Lauk" to split a dish equally with everyone who shares it.
              </p>
            </Card>

            {/* Transparent breakdown */}
            {share && (
              <Card title="2. Your bill breakdown">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Your own items</dt>
                    <dd className="font-mono text-stone-900">RM {formatRinggit(share.foodOwn)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Shared lauk portion</dt>
                    <dd className="font-mono text-stone-900">RM {formatRinggit(share.foodShared)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-dashed border-stone-200 pt-2">
                    <dt className="font-medium text-stone-700">Food & shared lauk subtotal</dt>
                    <dd className="font-mono font-semibold text-stone-900">
                      RM {formatRinggit(share.foodOwn + share.foodShared)}
                    </dd>
                  </div>
                  {stored.discount > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-stone-500">Discount (your share)</dt>
                      <dd className="font-mono text-stone-900">RM {formatRinggit(share.discountShare)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Service charge (your share)</dt>
                    <dd className="font-mono text-stone-900">RM {formatRinggit(share.serviceChargeShare)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">SST (your share)</dt>
                    <dd className="font-mono text-stone-900">RM {formatRinggit(share.sstShare)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Rounding (your share)</dt>
                    <dd className="font-mono text-stone-900">RM {formatRinggit(share.roundingShare)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl bg-pandan-50 px-4 py-3">
                    <dt className="font-semibold text-pandan-700">Total to pay</dt>
                    <dd className="font-mono text-2xl font-bold text-pandan-700">
                      RM {formatRinggit(share.total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-stone-400">
                  Charges and discounts are split proportionally to everyone's food
                  subtotal.
                </p>
              </Card>
            )}

            {/* DuitNow QR + payment */}
            <Card title="3. Pay the host">
              {stored.duitnowQr ? (
                <img
                  src={stored.duitnowQr}
                  alt="Host DuitNow QR"
                  className="mx-auto max-h-72 rounded-xl border border-stone-200 bg-white object-contain p-3"
                />
              ) : (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-8 text-center">
                  <p className="text-3xl">📱</p>
                  <p className="mt-2 text-sm text-stone-500">
                    Host hasn't uploaded a DuitNow QR yet — pay by your usual
                    method, then submit proof below.
                  </p>
                </div>
              )}

              {me.status !== 'unpaid' ? (
                <div className="mt-4 space-y-3">
                  <div
                    className={`rounded-xl px-4 py-3 text-center text-sm font-semibold ${
                      me.status === 'paid'
                        ? 'bg-pandan-100 text-pandan-700'
                        : 'bg-lauk-100 text-lauk-700'
                    }`}
                  >
                    {me.status === 'paid'
                      ? '✅ Payment verified by host — you are all set!'
                      : '⏳ Payment submitted — pending host verification'}
                  </div>
                  {me.proofImage && (
                    <img
                      src={me.proofImage}
                      alt="Your payment proof"
                      className="mx-auto max-h-56 rounded-xl border border-stone-200 bg-white object-contain"
                    />
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                    aria-label="Select payment proof image"
                  />
                  <Button
                    fullWidth
                    variant="secondary"
                    onClick={() => proofInputRef.current?.click()}
                  >
                    🧾 {proofFile ? `Proof selected: ${proofFile.name}` : 'Attach payment proof (screenshot)'}
                  </Button>
                  <Button fullWidth variant="pandan" disabled={!proofFile} onClick={handleSubmitPayment}>
                    Submit Payment
                  </Button>
                </div>
              )}
            </Card>
          </>
        )}
      </main>
      <div className="h-4" />
    </div>
  )
}
