'use client'

import { useId } from 'react'

const GOLD = '#C9A227'
const LEAF = 'M0 0 Q-2.1 -3.4 0 -7.2 Q2.1 -3.4 0 0 Z'

function LaurelBranch({ stroke, fill }: { stroke: string; fill: string }) {
  return (
    <g>
      <path
        d="M27 61 Q12 54 10 41 Q9.5 29 22 20"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <g fill={fill}>
        <path d={LEAF} transform="translate(21.5 57.8) rotate(-75) scale(0.95)" />
        <path d={LEAF} transform="translate(14.9 52) rotate(-10) scale(0.9)" />
        <path d={LEAF} transform="translate(11.4 46.4) rotate(-48) scale(0.9)" />
        <path d={LEAF} transform="translate(10.6 35.5) rotate(43) scale(0.85)" />
        <path d={LEAF} transform="translate(12.2 30.8) rotate(2) scale(0.9)" />
        <path d={LEAF} transform="translate(15.6 25.8) rotate(68) scale(0.85)" />
        <path d={LEAF} transform="translate(21.3 20.3) rotate(51) scale(0.95)" />
      </g>
    </g>
  )
}

export default function BrandLogo() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const strokeId = `galaxyGoldStroke-${uid}`
  const fillId = `galaxyGoldFill-${uid}`
  const lightId = `galaxyLightFill-${uid}`
  const ruleLId = `galaxyRuleL-${uid}`
  const ruleRId = `galaxyRuleR-${uid}`
  const STROKE = `url(#${strokeId})`
  const FILL = `url(#${fillId})`
  const LIGHT = `url(#${lightId})`

  return (
    <div
      className="flex w-[160px] max-w-full select-none flex-col items-center"
      role="img"
      aria-label="Galaxy Wedding Halls"
    >
      {/* Grand banquet-palace crest — pure inline SVG */}
      <svg
        viewBox="0 0 160 66"
        className="block h-auto w-full"
        style={{ filter: 'drop-shadow(0 0 3px rgba(236, 208, 124, 0.24))' }}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={strokeId} x1="0" y1="0" x2="0" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#F7E7B0" />
            <stop offset="0.45" stopColor="#DDB548" />
            <stop offset="1" stopColor={GOLD} />
          </linearGradient>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F5E2A4" />
            <stop offset="0.5" stopColor="#DDB548" />
            <stop offset="1" stopColor={GOLD} />
          </linearGradient>
          <linearGradient id={lightId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF5D4" />
            <stop offset="1" stopColor="#E6C35C" />
          </linearGradient>
        </defs>

        {/* Star finial with sparkles */}
        <path
          d="M80 0.3 C80.7 2.6 82.1 4.1 84.4 4.8 C82.1 5.5 80.7 7 80 9.3 C79.3 7 77.9 5.5 75.6 4.8 C77.9 4.1 79.3 2.6 80 0.3 Z"
          fill={LIGHT}
        />
        <circle cx="70.5" cy="4.8" r="0.8" fill={LIGHT} opacity="0.85" />
        <circle cx="89.5" cy="4.8" r="0.8" fill={LIGHT} opacity="0.85" />

        {/* Ribbed central dome */}
        <path
          d="M54 21 C57.5 14.5 68 12.2 80 10.2 C92 12.2 102.5 14.5 106 21 Z"
          stroke={STROKE}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M80 10.2 Q73 14 69.5 21 M80 10.2 Q87 14 90.5 21"
          stroke={STROKE}
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Side pavilion towers with mini domes and finials */}
        <path
          d="M31 21 Q31 15.5 37 11.5 Q43 15.5 43 21 Z"
          stroke={STROKE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M37 11.5 V8.6" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="37" cy="7.8" r="0.9" fill={LIGHT} />
        <path
          d="M117 21 Q117 15.5 123 11.5 Q129 15.5 129 21 Z"
          stroke={STROKE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M123 11.5 V8.6" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="123" cy="7.8" r="0.9" fill={LIGHT} />

        {/* Main cornice */}
        <path d="M24 21 H136" stroke={STROKE} strokeWidth="2.6" strokeLinecap="round" />

        {/* Tower shafts, arched niches and bases */}
        <path
          d="M32.5 21 V61 M41.5 21 V61 M118.5 21 V61 M127.5 21 V61"
          stroke={STROKE}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M34.2 46 V37.5 Q34.2 34.5 37 33.2 Q39.8 34.5 39.8 37.5 V46 Z"
          stroke={STROKE}
          strokeWidth="1.3"
          strokeLinejoin="round"
          opacity="0.9"
        />
        <path
          d="M120.2 46 V37.5 Q120.2 34.5 123 33.2 Q125.8 34.5 125.8 37.5 V46 Z"
          stroke={STROKE}
          strokeWidth="1.3"
          strokeLinejoin="round"
          opacity="0.9"
        />
        <path
          d="M29 61 H45 M115 61 H131"
          stroke={STROKE}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Arched side windows with mullions */}
        <path
          d="M47 57 V44 Q47 39.2 52 35.6 Q57 39.2 57 44 V57 Z"
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M52 38.5 V57 M47 46.5 H57"
          stroke={STROKE}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path d="M46 57 H58" stroke={STROKE} strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M103 57 V44 Q103 39.2 108 35.6 Q113 39.2 113 44 V57 Z"
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M108 38.5 V57 M103 46.5 H113"
          stroke={STROKE}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path d="M102 57 H114" stroke={STROKE} strokeWidth="2.2" strokeLinecap="round" />

        {/* Grand mehrab entrance with inner arch */}
        <path
          d="M62 61 V45 Q62 36.5 80 29.5 Q98 36.5 98 45 V61 Z"
          stroke={STROKE}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M65.8 61 V46 Q65.8 39.8 80 34.5 Q94.2 39.8 94.2 46 V61"
          stroke={STROKE}
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Two-tier chandelier inside the entrance */}
        <path d="M80 34.8 V41" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
        <path
          d="M73 45.5 Q76.5 47.5 80 41.5 Q83.5 47.5 87 45.5"
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M80 41.5 V48" stroke={STROKE} strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="73" cy="45.5" r="1.25" fill={LIGHT} />
        <circle cx="87" cy="45.5" r="1.25" fill={LIGHT} />
        <path d="M80 47.8 L81.8 50.3 L80 52.8 L78.2 50.3 Z" fill={LIGHT} />
        <circle cx="76.4" cy="47.9" r="0.85" fill={LIGHT} opacity="0.9" />
        <circle cx="83.6" cy="47.9" r="0.85" fill={LIGHT} opacity="0.9" />

        {/* Double doors */}
        <path d="M80 55 V61" stroke={STROKE} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="77.6" cy="58.5" r="0.7" fill={LIGHT} />
        <circle cx="82.4" cy="58.5" r="0.7" fill={LIGHT} />

        {/* Entrance threshold and lower step */}
        <path d="M58 61 H102" stroke={STROKE} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M63 64.3 H97" stroke={STROKE} strokeWidth="1.8" strokeLinecap="round" />

        {/* Laurel branches */}
        <LaurelBranch stroke={STROKE} fill={FILL} />
        <g transform="translate(160 0) scale(-1 1)">
          <LaurelBranch stroke={STROKE} fill={FILL} />
        </g>
      </svg>

      {/* Wordmark — single line, never wraps */}
      <div
        className="mt-0.5 whitespace-nowrap text-[28px] leading-none"
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontWeight: 600,
          letterSpacing: '0.012em',
          backgroundImage: 'linear-gradient(180deg, #F7E7B0 0%, #DDB548 45%, #C9A227 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          color: 'transparent',
        }}
      >
        Galaxy
      </div>
      <div className="mt-1 whitespace-nowrap pl-[0.22em] text-[10.5px] font-semibold leading-none tracking-[0.22em] text-white">
        WEDDING HALLS
      </div>

      {/* Closing rule with center diamond */}
      <svg width="160" height="6" viewBox="0 0 160 6" className="mt-0.5 block h-1.5 w-full" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={ruleLId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C9A227" stopOpacity="0" />
            <stop offset="1" stopColor="#E6C35C" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={ruleRId} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#C9A227" stopOpacity="0" />
            <stop offset="1" stopColor="#E6C35C" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path d="M4 3 H66" stroke={`url(#${ruleLId})`} strokeWidth="1" strokeLinecap="round" />
        <circle cx="71" cy="3" r="0.8" fill="#DDB548" opacity="0.85" />
        <path d="M80 0.7 L83 3 L80 5.3 L77 3 Z" fill="#F5E2A4" />
        <circle cx="89" cy="3" r="0.8" fill="#DDB548" opacity="0.85" />
        <path d="M94 3 H156" stroke={`url(#${ruleRId})`} strokeWidth="1" strokeLinecap="round" />
      </svg>
    </div>
  )
}
