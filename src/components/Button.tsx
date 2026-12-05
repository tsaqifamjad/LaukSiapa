import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'pandan' | 'danger'

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-lauk-600 text-white shadow-lg shadow-lauk-600/25 hover:bg-lauk-700',
  secondary:
    'bg-white text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50',
  pandan:
    'bg-pandan-600 text-white shadow-lg shadow-pandan-600/25 hover:bg-pandan-700',
  danger: 'bg-red-50 text-red-600 hover:bg-red-100',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      className={`rounded-full px-5 py-2.5 font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    />
  )
}
