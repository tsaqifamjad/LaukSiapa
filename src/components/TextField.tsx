import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export function TextField({ label, className = '', ...inputProps }: TextFieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-600">{label}</span>
      <input
        {...inputProps}
        className={`w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-stone-900 outline-none transition focus:border-lauk-500 focus:ring-2 focus:ring-lauk-500/25 ${className}`}
      />
    </label>
  )
}
