import type { ButtonHTMLAttributes, ReactElement } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

export const Button = ({
  children,
  className = '',
  ...buttonProps
}: ButtonProps): ReactElement => (
  <button
    {...buttonProps}
    className={`flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 py-3.5 font-semibold text-white shadow-lg transition hover:bg-violet-400 focus:outline-none focus:ring-4 focus:ring-violet-400/30 active:scale-[0.99] ${className}`}
  >
    {children}
  </button>
)
