import { Hero } from '../components/Hero'
import { FeatureGrid } from '../components/FeatureGrid'
import { Footer } from '../components/Footer'

interface LandingPageProps {
  onStart: () => void
}

export function LandingPage({ onStart }: LandingPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-lauk-50 text-stone-800">
      <Hero onStart={onStart} />
      <FeatureGrid />
      <Footer />
    </div>
  )
}
