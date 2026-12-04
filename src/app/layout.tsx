import type { Metadata } from 'next'
import './globals.css'
import { LanguageProvider } from '@/lib/i18n'

export const metadata: Metadata = {
  title: 'HallPro — Hall Management System',
  description: 'Manage your hall bookings and events',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var p=JSON.parse(localStorage.getItem('hallpro_preferences_v1')||'{}');if(p&&p.darkMode){document.documentElement.classList.add('dark')}}catch(e){}})();",
          }}
        />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}
