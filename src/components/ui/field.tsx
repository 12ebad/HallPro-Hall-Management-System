import { cn } from '@/lib/utils'

const fieldBase =
  'w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#EDE9FE] disabled:bg-slate-50'

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-slate-600">
      {children}
    </label>
  )
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props
  return <input className={cn(fieldBase, className)} {...rest} />
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, children, ...rest } = props
  return (
    <select className={cn(fieldBase, className)} {...rest}>
      {children}
    </select>
  )
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props
  return <textarea className={cn(fieldBase, 'min-h-[70px] resize-y', className)} {...rest} />
}

export function Button({
  variant = 'primary',
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const variants = {
    primary: 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-sm shadow-violet-600/25',
    secondary: 'bg-white border border-slate-200 text-slate-700 hover:bg-[#F6F7FB]',
    danger: 'bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-100',
    ghost: 'text-slate-600 hover:bg-slate-100',
  }
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className
      )}
      {...rest}
    />
  )
}
