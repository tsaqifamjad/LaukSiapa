import { useState } from 'react'
import { AppRouter, type PageName } from './pages/AppRouter'
import type { Bill } from './lib/bill/types'
import { parseBillIdFromHash } from './lib/storage/bills'
import { ShareBillPage } from './pages/ShareBillPage'
import { MemberViewPage } from './pages/MemberViewPage'

function App() {
  const [page, setPage] = useState<PageName>('landing')
  const [bill, setBill] = useState<Bill | null>(null)
  const [memberBillId, setMemberBillId] = useState<string | null>(null)

  function handleBillCreated(created: Bill) {
    setBill(created)
    setPage('review')
  }

  function handleHashChange() {
    const billId = parseBillIdFromHash()
    setMemberBillId(billId)
    if (billId) setPage('member')
  }

  // Listen for member-link navigation (e.g. pasted share link, back button).
  if (typeof window !== 'undefined') {
    window.addEventListener('hashchange', handleHashChange)
  }

  function openMemberView(billId: string) {
    window.location.hash = `#/bill/${billId}`
    handleHashChange()
  }

  let content: React.ReactNode
  if (page === 'member' && memberBillId) {
    content = <MemberViewPage billId={memberBillId} />
  } else if (page === 'share' && bill) {
    content = <ShareBillPage bill={bill} onBack={() => setPage('review')} onTestMember={openMemberView} />
  } else {
    content = (
      <AppRouter
        page={page}
        bill={bill}
        onNavigate={setPage}
        onBillCreated={handleBillCreated}
        onShare={() => setPage('share')}
      />
    )
  }

  return content
}

export default App
