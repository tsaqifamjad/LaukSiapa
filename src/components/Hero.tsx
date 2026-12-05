interface HeroProps {
  onStart: () => void
}

export function Hero({ onStart }: HeroProps) {
  return (
    <header className="px-6 pt-16 pb-12 text-center sm:px-10">
      <span className="inline-block rounded-full bg-pandan-100 px-4 py-1 text-sm font-medium text-pandan-700">
        Selamat datang! 🇲🇾
      </span>
      <h1 className="mt-6 text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
        Lauk<span className="text-lauk-600">Siapa</span>
      </h1>
      <p className="mx-auto mt-4 max-w-md text-lg text-stone-600">
        Split your mamak & restaurant bills fairly, with no more
        &ldquo;eis keh ping&rdquo; math headaches.
      </p>
      <button
        onClick={onStart}
        className="mt-8 w-full max-w-xs rounded-full bg-lauk-600 px-8 py-3.5 font-semibold text-white shadow-lg shadow-lauk-600/25 transition hover:bg-lauk-700 active:scale-95 sm:w-auto"
      >
        Start splitting a bill
      </button>
    </header>
  )
}
