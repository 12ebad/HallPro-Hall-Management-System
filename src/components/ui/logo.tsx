'use client'

import { useId } from 'react'

export default function Logo({
  size = 40,
  className = '',
}: {
  size?: number
  className?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const bgId = `hp-logo-bg-${uid}`
  const goldId = `hp-logo-gold-${uid}`
  const bodyId = `hp-logo-body-${uid}`
  const glowId = `hp-logo-glow-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="0.55" stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#172554" />
        </linearGradient>
        <linearGradient id={goldId} x1="6" y1="5" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF8D6" />
          <stop offset="0.5" stopColor="#FDE68A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={bodyId} x1="24" y1="18" x2="24" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFDF2" />
          <stop offset="1" stopColor="#FDE9B0" />
        </linearGradient>
        <radialGradient id={glowId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(13 9) rotate(48) scale(38)">
          <stop stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="1" y="1" width="46" height="46" rx="13" fill={`url(#${bgId})`} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <circle cx="14" cy="11" r="17" fill={`url(#${glowId})`} />
      <circle cx="24" cy="23" r="17" fill="#FDE68A" fillOpacity="0.1" />

      {/* Hall facade */}
      <rect x="9" y="17.5" width="30" height="19" rx="1.5" fill={`url(#${bodyId})`} />
      <rect x="9" y="17.5" width="30" height="2" fill="#FFFDF2" fillOpacity="0.8" />

      {/* Pillars */}
      <g fill={`url(#${goldId})`}>
        <rect x="10.4" y="21" width="2.5" height="15.5" rx="0.6" />
        <rect x="35.1" y="21" width="2.5" height="15.5" rx="0.6" />
        <rect x="17.5" y="21" width="2.3" height="15.5" rx="0.6" />
        <rect x="28.2" y="21" width="2.3" height="15.5" rx="0.6" />
      </g>

      {/* Pillar capitals and bases */}
      <g fill="#FDE68A">
        <rect x="9.7" y="20.4" width="3.9" height="1.2" rx="0.5" />
        <rect x="34.4" y="20.4" width="3.9" height="1.2" rx="0.5" />
        <rect x="16.9" y="20.4" width="3.5" height="1.2" rx="0.5" />
        <rect x="27.6" y="20.4" width="3.5" height="1.2" rx="0.5" />
        <rect x="9.7" y="36.1" width="3.9" height="1.2" rx="0.5" />
        <rect x="34.4" y="36.1" width="3.9" height="1.2" rx="0.5" />
        <rect x="16.9" y="36.1" width="3.5" height="1.2" rx="0.5" />
        <rect x="27.6" y="36.1" width="3.5" height="1.2" rx="0.5" />
      </g>

      {/* Arched side windows */}
      <path d="M13.3 30.5v-4.3a1.9 1.9 0 0 1 3.8 0v4.3z" fill="#1E3A8A" stroke="#F59E0B" strokeWidth="0.8" />
      <path d="M30.9 30.5v-4.3a1.9 1.9 0 0 1 3.8 0v4.3z" fill="#1E3A8A" stroke="#F59E0B" strokeWidth="0.8" />
      <path d="M13.8 30v-3.6a1.4 1.4 0 0 1 2.8 0V30z" fill="#60A5FA" fillOpacity="0.55" />
      <path d="M31.4 30v-3.6a1.4 1.4 0 0 1 2.8 0V30z" fill="#60A5FA" fillOpacity="0.55" />

      {/* Grand arched entrance */}
      <path d="M19.7 36V25.8a4.3 4.3 0 0 1 8.6 0V36z" fill="#172554" stroke={`url(#${goldId})`} strokeWidth="1.3" />
      <path d="M20.8 35.3v-9.4a3.2 3.2 0 0 1 6.4 0v9.4z" fill="#1E40AF" />
      <path d="M24 23.4v12.2" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" />
      <circle cx="22.2" cy="30.2" r="0.7" fill="#FFF4C2" />
      <circle cx="25.8" cy="30.2" r="0.7" fill="#FFF4C2" />

      {/* Marquee canopy */}
      <path d="M24 5.8C15.5 5.8 8.7 10.6 4.5 17.2h39C39.3 10.6 32.5 5.8 24 5.8z" fill={`url(#${goldId})`} />
      <path d="M24 5.8C20 7.4 15.5 10.8 12.5 17.2h5.2C19.5 12 21.5 8.3 24 5.8zM24 5.8c4 1.6 8.5 5 11.5 11.4h-5.2C30.5 12 28.5 8.3 24 5.8z" fill="#FFFDF0" fillOpacity="0.35" />
      <path d="M24 5.8v11.4M17.7 17.2C19.3 12 21.2 8.5 24 5.8M30.3 17.2C28.7 12 26.8 8.5 24 5.8" stroke="#B45309" strokeOpacity="0.28" strokeWidth="0.8" />

      {/* Canopy finial */}
      <path d="M24 5.6V3.8" stroke="#FFF4C2" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="24" cy="3.5" r="1.3" fill="#FFF4C2" />

      {/* Scalloped valance */}
      <path d="M4.5 17.2q3.25 4 6.5 0t6.5 0t6.5 0t6.5 0t6.5 0t6.5 0" fill="#FDE68A" stroke="#F59E0B" strokeWidth="0.7" />
      <path d="M4.5 17.2h39V19H4.5z" fill="#FFF4C2" />
      <g fill="#FFFBEA">
        <circle cx="11" cy="19.6" r="0.85" />
        <circle cx="17.5" cy="19.6" r="0.85" />
        <circle cx="24" cy="19.6" r="0.85" />
        <circle cx="30.5" cy="19.6" r="0.85" />
        <circle cx="37" cy="19.6" r="0.85" />
      </g>

      {/* Steps */}
      <rect x="7.2" y="36.4" width="33.6" height="2.2" rx="0.7" fill="#FFF4C2" />
      <rect x="5.2" y="38.6" width="37.6" height="2.6" rx="0.9" fill={`url(#${goldId})`} />

      {/* Sparkles */}
      <path d="M38.5 7l0.6 1.7 1.7 0.6-1.7 0.6-0.6 1.7-0.6-1.7-1.7-0.6 1.7-0.6z" fill="#FFF4C2" />
      <path d="M9 6.5l0.45 1.25 1.25 0.45-1.25 0.45L9 9.9l-0.45-1.25L7.3 8.2l1.25-0.45z" fill="#FDE68A" fillOpacity="0.85" />
    </svg>
  )
}
