import { useRef, useState } from 'react'
import type { Bill } from '../lib/bill/types'
import { createEmptyBill } from '../lib/bill/types'
import { createDemoMamakBill } from '../lib/bill/demoData'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { ReceiptPreview } from '../components/ReceiptPreview'

interface CreateBillPageProps {
  onBack: () => void
  onProceed: (bill: Bill, sourceName: string | null) => void
}

export function CreateBillPage({ onBack, onProceed }: CreateBillPageProps) {
  const [fileName, setFileName] = useState<string | null>(null)
  const [previewBill, setPreviewBill] = useState<Bill | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    // A custom upload starts clean — no sample data. The image is kept as a
    // reference so the host can transcribe items from it on the review page.
    setFileName(file.name)
    setPreviewBill({ ...createEmptyBill(), imageUrl: URL.createObjectURL(file) })
  }

  function handleDemo() {
    setFileName(null)
    setPreviewBill(createDemoMamakBill())
  }

  function handleProceed() {
    if (!previewBill) return
    onProceed(previewBill, fileName)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
      <PageHeader
        title="Create a bill"
        subtitle="Upload a receipt or try the demo"
        onBack={onBack}
      />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6 sm:px-6">
        <Card>
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Select receipt image"
            />
            <Button fullWidth onClick={() => fileInputRef.current?.click()}>
              📷 Upload receipt image
            </Button>
            <p className="text-center text-sm text-stone-500">
              Choose a photo of your receipt from this device.
            </p>
            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-stone-200" />
              <span className="text-xs uppercase tracking-wide text-stone-400">or</span>
              <div className="h-px flex-1 bg-stone-200" />
            </div>
            <Button fullWidth variant="pandan" onClick={handleDemo}>
              ✨ Cuba Resit Contoh
            </Button>
            <p className="text-center text-sm text-stone-500">
              Load a sample mamak bill to see how LaukSiapa works.
            </p>
          </div>
        </Card>

        {previewBill && (
          <>
            <div className="flex items-center gap-3 rounded-2xl bg-pandan-50 px-4 py-3 ring-1 ring-pandan-100">
              <span className="text-xl">✅</span>
              <p className="text-sm font-medium text-pandan-700">
                {fileName
                  ? `Receipt loaded: ${fileName} — fill in the details on the next page.`
                  : 'Contoh resit mamak dimuatkan! Check the details, then edit anything on the next page.'}
              </p>
            </div>

            {previewBill.imageUrl ? (
              <Card title="Your receipt">
                <img
                  src={previewBill.imageUrl}
                  alt={`Uploaded receipt: ${fileName ?? 'photo'}`}
                  className="max-h-96 w-full rounded-xl border border-stone-200 bg-white object-contain"
                />
              </Card>
            ) : (
              <ReceiptPreview bill={previewBill} />
            )}

            <Button fullWidth variant="primary" className="py-3.5 text-base" onClick={handleProceed}>
              Review & edit bill →
            </Button>
          </>
        )}
      </main>
      <div className="h-4" />
    </div>
  )
}
