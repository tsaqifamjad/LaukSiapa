import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
}

export function Card({ title, children, className = '' }: CardProps) {
  return (
    <section
      className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200/60 ${className}`}
    >
      {title && (
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-stone-500">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}
