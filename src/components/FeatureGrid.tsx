const features = [
  {
    emoji: '🧾',
    title: 'Snap the receipt',
    description: 'Upload or snap a photo of the bill and let LaukSiapa read the items.',
  },
  {
    emoji: '👥',
    title: 'Tag your friends',
    description: 'Assign each roti canai and teh tarik to the right person.',
  },
  {
    emoji: '⚖️',
    title: 'Split fairly',
    description: 'Shared dishes, SST and service charge — divided the fair Malaysian way.',
  },
  {
    emoji: '📲',
    title: 'Settle up',
    description: 'Send DuitNow-friendly payment links so everyone pays their share.',
  },
]

export function FeatureGrid() {
  return (
    <section className="mx-auto w-full max-w-lg grid gap-4 px-6 pb-16 sm:grid-cols-2 sm:max-w-3xl">
      {features.map((f) => (
        <div
          key={f.title}
          className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200/60"
        >
          <div className="text-2xl">{f.emoji}</div>
          <h2 className="mt-2 font-semibold text-stone-900">{f.title}</h2>
          <p className="mt-1 text-sm text-stone-600">{f.description}</p>
        </div>
      ))}
    </section>
  )
}
