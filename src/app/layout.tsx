import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'HallPro — Hall Management System',
  description: 'Manage your hall bookings and events',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
