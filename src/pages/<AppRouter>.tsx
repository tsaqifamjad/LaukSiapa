import type { Bill } from '../lib/bill/types'
import { CreateBillPage } from './CreateBillPage'
import { ReviewBillPage } from './ReviewBillPage'
import { LandingPage } from './LandingPage'

export type PageName = 'landing' | 'create' | 'review' | 'share' | 'member'

interface AppRouterProps {
  page: PageName
  bill: Bill | null
  onNavigate: (page: PageName) => void
  onBillCreated: (bill: Bill) => void
  onShare: () => void
}

export function AppRouter({ page, bill, onNavigate, onBillCreated, onShare }: AppRouterProps) {
  switch (page) {
    case 'landing':
      return <LandingPage onStart={() => onNavigate('create')} />
    case 'create':
      return (
        <CreateBillPage
          onBack={() => onNavigate('landing')}
          onProceed={(loadedBill) => onBillCreated(loadedBill)}
        />
      )
    case 'review':
      return bill ? (
        <ReviewBillPage
          bill={bill}
          onBack={() => onNavigate('create')}
          onContinue={onShare}
        />
      ) : null
  }
}
