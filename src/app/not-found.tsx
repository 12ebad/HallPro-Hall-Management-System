import Link from 'next/link'
import { Building2 } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center bg-[#f6f5fb] px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-lg shadow-brand-600/30">
          <Building2 size={26} />
        </div>
        <h1 className="mt-5 text-3xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
