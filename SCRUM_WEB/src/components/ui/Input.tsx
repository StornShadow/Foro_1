import type { InputHTMLAttributes, ReactElement, ReactNode } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  trailingContent?: ReactNode
}

export const Input = ({
  id,
  label,
  error,
  trailingContent,
  className = '',
  ...inputProps
}: InputProps): ReactElement => (
  <div className="relative">
    <input
      {...inputProps}
      id={id}
      placeholder=" "
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`peer w-full rounded-xl border bg-white px-4 pb-3 pt-6 text-base text-slate-900 transition placeholder:text-transparent focus:outline-none focus:ring-4 ${
        trailingContent ? 'pr-12' : ''
      } ${
        error
          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
          : 'border-slate-300 focus:border-violet-500 focus:ring-violet-500/15'
      } ${className}`}
    />
    <label
      htmlFor={id}
      className="pointer-events-none absolute left-4 top-3 text-xs font-medium text-slate-600 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-3 peer-focus:translate-y-0 peer-focus:text-xs peer-focus:text-violet-700"
    >
      {label}
    </label>
    {trailingContent}
    {error && (
      <p id={`${id}-error`} className="mt-2 text-sm font-medium text-red-600">
        {error}
      </p>
    )}
  </div>
)
