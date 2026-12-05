import { useEffect, useRef, useState } from 'react'
import type { Bill } from '../lib/bill/types'
import { calculateTotals } from '../lib/bill/calculations'
import {
  calculateParticipantShare,
  compressImage,
  createShareLink,
  formatRinggit,
  getParticipants,
  parseBillIdFromHash,
  saveBill,
  updateBillQr,
  updateParticipant,
  type Participant,
  type StoredBill,
} from '../lib/storage/bills'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { Button } from '../components/Button'

interface ShareBillPageProps {
  bill: Bill
  onBack: () => void
  /** Open the member view in this same tab to test the friend flow. */
  onTestMember: (billId: string) => void
}

export function ShareBillPage({ bill, onBack, onTestMember }: ShareBillPageProps) {
  const [stored, setStored] = useState<StoredBill | null>(() => saveBill(bill))
  const [participants, setParticipants] = useState<Participant[]>([])
  const [copied, setCopied] = useState(false)
  const [viewingProof, setViewingProof] = useState<Participant | null>(null)
  const qrInputRef = useRef<HTMLInputElement>(null)
  // Re-read claims on navigation so the panel reflects member updates.
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!stored) return
    const existingId = parseBillIdFromHash()
    if (existingId && existingId !== stored.id) return
    setParticipants(getParticipants(stored.id))
  }, [stored, tick])

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 2000)
    return () => clearInterval(interval)
  }, [])

  if (!stored) return null

  const shareLink = createShareLink(stored.id)
  const totals = calculateTotals(stored)
  const grandTotal = totals.grandTotal
  const collected = participants
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + calculateParticipantShare(stored, p, participants).total, 0)
  const remaining = Math.max(0, grandTotal - collected)
  const unclaimedItems = stored.items.filter((item) =>
    !participants.some(
      (p) => (p.ownQty[item.id] ?? 0) > 0 || p.sharedItemIds.includes(item.id),
    ),
  )

  function handleVerify(participant: Participant) {
    // Toggle between verified and pending; "Unpaid" is set by members.
    const nextStatus = participant.status === 'paid' ? 'pending' : 'paid'
    updateParticipant(participant.id, {
      status: nextStatus,
      paidAt: nextStatus === 'paid' ? Date.now() : null,
    })
    setParticipants(getParticipants(stored!.id))
    setViewingProof((current) =>
      current && current.id === participant.id ? { ...current, status: nextStatus } : current,
    )
  }

  function participantSummary(p: Participant) {
    const share = calculateParticipantShare(stored!, p, participants)
    const claimedCount =
      Object.values(p.ownQty).filter((q) => q > 0).length +
      p.sharedItemIds.length
    return { share, claimedCount }
  }

  async function handleQrUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !stored) return
    const dataUrl = await compressImage(file)
    updateBillQr(stored.id, dataUrl)
    setStored({ ...stored, duitnowQr: dataUrl })
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareLink)
    } catch {
      // Clipboard API can be unavailable (http / permissions) — fall back.
      const input = document.createElement('input')
      input.value = shareLink
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
      <PageHeader
        title="Share the bill"
        subtitle="DuitNow QR + member link"
        onBack={onBack}
      />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6 sm:px-6">
        <Card title="Bill saved ✅">
          <p className="text-sm text-stone-600">
            <span className="font-semibold text-stone-900">{stored.restaurantName || 'Untitled bill'}</span>
            {' '}· {stored.date} · {stored.items.length} items
          </p>
          <p className="mt-1 font-mono text-xs text-stone-400">Bill ID: {stored.id}</p>
        </Card>

        <Card title="Your DuitNow QR">
          <div className="space-y-3">
            <input
              ref={qrInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrUpload}
              className="hidden"
              aria-label="Select DuitNow QR image"
            />
            {stored.duitnowQr ? (
              <div className="space-y-3">
                <img
                  src={stored.duitnowQr}
                  alt="DuitNow QR"
                  className="mx-auto max-h-72 rounded-xl border border-stone-200 bg-white object-contain p-3"
                />
                <Button fullWidth variant="secondary" onClick={() => qrInputRef.current?.click()}>
                  Replace QR image
                </Button>
              </div>
            ) : (
              <>
                <Button fullWidth onClick={() => qrInputRef.current?.click()}>
                  📱 Upload DuitNow QR image
                </Button>
                <p className="text-center text-sm text-stone-500">
                  Friends will scan this to pay you their share.
                </p>
              </>
            )}
          </div>
        </Card>

        <Card title="Invite friends">
          <div className="space-y-3">
            <div className="break-all rounded-xl border border-stone-200 bg-lauk-50/60 px-3.5 py-2.5 font-mono text-xs text-stone-700">
              {shareLink}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button fullWidth onClick={handleCopy}>
                {copied ? '✅ Link copied!' : '🔗 Copy Link'}
              </Button>
              <Button fullWidth variant="pandan" onClick={() => onTestMember(stored.id)}>
                Open Member View (Test)
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Host status panel">
          <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-pandan-50 p-3 text-center">
            <div>
              <p className="text-xs text-pandan-700/70">Total bill</p>
              <p className="font-mono text-sm font-bold text-stone-900 sm:text-lg">
                RM {formatRinggit(grandTotal)}
              </p>
            </div>
            <div className="border-x border-pandan-100">
              <p className="text-xs text-pandan-700/70">Collected</p>
              <p className="font-mono text-sm font-bold text-pandan-700 sm:text-lg">
                RM {formatRinggit(collected)}
              </p>
            </div>
            <div>
              <p className="text-xs text-pandan-700/70">Remaining</p>
              <p className="font-mono text-sm font-bold text-lauk-700 sm:text-lg">
                RM {formatRinggit(remaining)}
              </p>
            </div>
          </div>

          {unclaimedItems.length > 0 && participants.length > 0 && (
            <div className="mb-4 rounded-xl bg-lauk-50 px-4 py-3 text-sm text-lauk-700 ring-1 ring-lauk-100">
              ⚠️ {unclaimedItems.length} item{unclaimedItems.length === 1 ? '' : 's'} not yet
              claimed by anyone: {unclaimedItems.map((i) => i.name).join(', ')}
            </div>
          )}

          {participants.length === 0 ? (
            <p className="py-4 text-center text-sm text-stone-400">
              No friends have joined yet. Share the link above — their selections,
              shares and payments will appear here automatically.
            </p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {participants.map((p) => {
                const { share, claimedCount } = participantSummary(p)
                return (
                  <li key={p.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-stone-900">{p.name}</span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          p.status === 'paid'
                            ? 'bg-pandan-100 text-pandan-700'
                            : p.status === 'pending'
                              ? 'bg-lauk-100 text-lauk-700'
                              : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {p.status === 'paid'
                          ? 'Verified Paid ✅'
                          : p.status === 'pending'
                            ? 'Pending Review ⏳'
                            : 'Unpaid'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      Share: <span className="font-mono font-semibold">RM {formatRinggit(share.total)}</span>
                      {' '}· {claimedCount} item{claimedCount === 1 ? '' : 's'} selected
                      {p.sharedItemIds.length > 0 && ` (${p.sharedItemIds.length} kongsi lauk)`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {p.proofImage && (
                        <Button
                          variant="secondary"
                          className="px-3 py-1.5 text-xs"
                          onClick={() => setViewingProof(p)}
                        >
                          🧾 View proof
                        </Button>
                      )}
                      {p.status !== 'unpaid' && (
                        <Button
                          variant={p.status === 'paid' ? 'secondary' : 'pandan'}
                          className="px-3 py-1.5 text-xs"
                          onClick={() => handleVerify(p)}
                        >
                          {p.status === 'paid' ? '↩ Undo verification' : '✅ Verify Payment (Sah Bayar)'}
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="mt-2 text-xs text-stone-400">
            Reads claims from this browser's localStorage — in this demo, friends
            who open the member link in the same browser will appear here.
          </p>
        </Card>
      </main>
      <div className="h-4" />

      {viewingProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4"
          onClick={() => setViewingProof(null)}
          role="dialog"
          aria-label={`Payment proof from ${viewingProof.name}`}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-stone-900">
                Proof — {viewingProof.name}
              </p>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  viewingProof.status === 'paid'
                    ? 'bg-pandan-100 text-pandan-700'
                    : 'bg-lauk-100 text-lauk-700'
                }`}
              >
                {viewingProof.status === 'paid'
                  ? 'Verified Paid ✅'
                  : viewingProof.status === 'pending'
                    ? 'Pending Review ⏳'
                    : 'Unpaid'}
              </span>
            </div>
            <img
              src={viewingProof.proofImage ?? ''}
              alt={`Payment proof from ${viewingProof.name}`}
              className="mt-3 max-h-[60vh] w-full rounded-xl border border-stone-200 bg-white object-contain"
            />
            <div className="mt-4 flex gap-2">
              <Button fullWidth variant="secondary" onClick={() => setViewingProof(null)}>
                Close
              </Button>
              <Button
                fullWidth
                variant={viewingProof.status === 'paid' ? 'secondary' : 'pandan'}
                onClick={() => handleVerify(viewingProof)}
              >
                {viewingProof.status === 'paid' ? '↩ Undo verification' : '✅ Verify Payment'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
