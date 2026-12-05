interface PageHeaderProps {
  title: string
  subtitle?: string
  onBack: () => void
}

export function PageHeader({ title, subtitle, onBack }: PageHeaderProps) {
  return (
    <header className="bg-white shadow-sm ring-1 ring-stone-200/60">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-4 sm:px-6">
        <button
          onClick={onBack}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lauk-50 text-xl text-lauk-700 transition hover:bg-lauk-100 active:scale-95"
        >
          ←
        </button>
        <div>
          <h1 className="text-lg font-bold text-stone-900">{title}</h1>
          {subtitle && <p className="text-sm text-stone-500">{subtitle}</p>}
        </div>
      </div>
    </header>
  )
}
