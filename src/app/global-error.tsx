'use client'

import { useEffect } from 'react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f6f5fb',
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
          color: '#1e1b2e',
        }}
      >
        <div style={{ maxWidth: 420, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>Application error</h1>
          <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 24px' }}>
            A critical error occurred. Please try reloading the app.
          </p>
          <button
            onClick={reset}
            style={{
              border: 0,
              borderRadius: 8,
              background: '#6d4aff',
              color: '#fff',
              padding: '10px 18px',
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
