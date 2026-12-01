export function formatCurrency(amount: number, currency = 'PKR') {
  try {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency} ${amount}`
  }
}

export function formatDate(d: string | Date | null | undefined) {
  if (!d) return '-'
  const date = typeof d === 'string' ? new Date(d) : d
  if (isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateLong(d: string | Date | null | undefined) {
  if (!d) return '-'
  const date = typeof d === 'string' ? new Date(d + 'T00:00:00') : d
  if (isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

export function todayISO() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

export function statusColor(status: string) {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-100 text-emerald-700'
    case 'Pending':
      return 'bg-amber-100 text-amber-700'
    case 'Cancelled':
      return 'bg-rose-100 text-rose-700'
    case 'Booked':
      return 'bg-indigo-100 text-indigo-700'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export function eventColor(event: string) {
  switch (event) {
    case 'Wedding':
      return 'bg-violet-100 text-violet-700'
    case 'Birthday':
      return 'bg-pink-100 text-pink-700'
    case 'Meeting':
      return 'bg-amber-100 text-amber-700'
    case 'Engagement':
      return 'bg-rose-100 text-rose-700'
    case 'Conference':
      return 'bg-emerald-100 text-emerald-700'
    case 'Mehndi':
      return 'bg-orange-100 text-orange-700'
    case 'Reception':
      return 'bg-sky-100 text-sky-700'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? '')
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
