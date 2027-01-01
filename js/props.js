// Rekvisita till animationerna: egenritade SVG-figurer.

export const BUTTON = `<svg viewBox="0 0 100 80" aria-hidden="true">
  <rect x="8" y="44" width="84" height="30" rx="8" fill="#3a3f55" stroke="#1c1f2c" stroke-width="4"/>
  <rect x="14" y="40" width="72" height="12" rx="6" fill="#ffd23f" stroke="#1c1f2c" stroke-width="3"/>
  <g class="cap"><ellipse cx="50" cy="40" rx="30" ry="10" fill="#9b1c13"/><path d="M20 40 Q20 10 50 10 Q80 10 80 40Z" fill="#E2362B" stroke="#7d140e" stroke-width="4"/>
  <path d="M32 24 Q40 16 52 16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/></g>
</svg>`;

export const BOMB = `<svg viewBox="0 0 60 120" aria-hidden="true">
  <path d="M30 4 L46 20 L46 30 L14 30 L14 20Z" fill="#5d6680" stroke="#2a2f45" stroke-width="3"/>
  <path d="M8 4 L22 22 M52 4 L38 22" stroke="#2a2f45" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="30" cy="70" rx="22" ry="44" fill="#7f889e" stroke="#2a2f45" stroke-width="4"/>
  <rect x="9" y="56" width="42" height="9" fill="#E2362B"/>
  <path d="M20 40 Q24 30 30 30" stroke="#fff" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>
</svg>`;

export const MUSHROOM = `<svg viewBox="0 0 200 220" aria-hidden="true"><defs>
  <radialGradient id="mg" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#fff6c2"/><stop offset=".45" stop-color="#ffb347"/><stop offset="1" stop-color="#d9481f"/></radialGradient></defs>
  <path d="M84 118 Q78 170 66 214 L134 214 Q122 170 116 118Z" fill="url(#mg)"/>
  <ellipse cx="100" cy="212" rx="96" ry="12" fill="#e0662a"/>
  <g fill="url(#mg)"><circle cx="100" cy="68" r="56"/><circle cx="52" cy="90" r="40"/><circle cx="148" cy="90" r="40"/><circle cx="72" cy="46" r="36"/><circle cx="130" cy="48" r="36"/><ellipse cx="100" cy="112" rx="74" ry="20"/></g>
  <ellipse cx="100" cy="152" rx="42" ry="10" fill="none" stroke="#ffcf6b" stroke-width="7"/>
</svg>`;

export const REMOTE = `<svg viewBox="0 0 50 100" aria-hidden="true">
  <path d="M36 30 L46 2" stroke="#2a2f45" stroke-width="4" stroke-linecap="round"/><circle class="blink" cx="46" cy="3" r="5" fill="#ff3b30"/>
  <rect x="6" y="28" width="34" height="68" rx="9" fill="#2a2f45" stroke="#11131c" stroke-width="3"/>
  <circle cx="23" cy="46" r="8" fill="#E2362B"/><rect x="13" y="62" width="8" height="8" rx="2" fill="#5CC97B"/><rect x="25" y="62" width="8" height="8" rx="2" fill="#3E8EDE"/>
  <rect x="13" y="76" width="20" height="6" rx="3" fill="#9aa3b8"/>
</svg>`;

export const DOZER = `<svg viewBox="0 0 220 130" aria-hidden="true">
  <rect x="40" y="86" width="140" height="36" rx="18" fill="#2a2f45"/>
  <g fill="#5d6680"><circle cx="60" cy="104" r="12"/><circle cx="92" cy="104" r="12"/><circle cx="124" cy="104" r="12"/><circle cx="158" cy="104" r="12"/></g>
  <rect x="44" y="52" width="120" height="38" rx="6" fill="#F2B705" stroke="#8a6400" stroke-width="4"/>
  <path d="M60 52 L66 14 L120 14 L128 52Z" fill="#F2B705" stroke="#8a6400" stroke-width="4"/>
  <path d="M72 46 L76 22 L114 22 L119 46Z" fill="#9fd8ff" stroke="#8a6400" stroke-width="3"/>
  <rect x="140" y="30" width="8" height="24" fill="#2a2f45"/><circle cx="144" cy="24" r="5" fill="#5d6680"/>
  <path d="M164 64 L186 64 M164 80 L186 80" stroke="#8a6400" stroke-width="6"/>
  <path d="M186 34 Q214 70 192 124 L204 124 Q222 70 198 30Z" fill="#7f889e" stroke="#2a2f45" stroke-width="4"/>
  <path d="M60 70 L150 70" stroke="#2a2f45" stroke-width="6" stroke-dasharray="14 8"/>
</svg>`;

export const LEVER = `<svg viewBox="0 0 60 80" aria-hidden="true">
  <g class="stick"><path d="M30 60 L30 12" stroke="#7f889e" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="10" r="9" fill="#E2362B" stroke="#7d140e" stroke-width="3"/></g>
  <path d="M6 76 Q6 54 30 54 Q54 54 54 76Z" fill="#3a3f55" stroke="#1c1f2c" stroke-width="3"/>
</svg>`;

export const ANVIL = `<svg viewBox="0 0 140 90" aria-hidden="true">
  <path d="M4 10 L110 10 Q136 12 136 30 Q116 30 104 36 L96 52 L104 62 L112 86 L28 86 L36 62 L44 52 L40 36 Q18 30 4 10Z" fill="#4a5068" stroke="#1c1f2c" stroke-width="4" stroke-linejoin="round"/>
  <path d="M10 14 L104 14" stroke="#9aa3b8" stroke-width="4" opacity=".7"/>
  <text x="74" y="76" font-family="Familjen Grotesk,Arial,sans-serif" font-weight="900" font-size="18" fill="#9aa3b8" text-anchor="middle">1000 KG</text>
</svg>`;

export const UFO = `<svg viewBox="0 0 160 80" aria-hidden="true">
  <ellipse cx="80" cy="30" rx="34" ry="26" fill="#9fe7ff" stroke="#2a6f8a" stroke-width="4" opacity=".9"/>
  <ellipse cx="80" cy="48" rx="76" ry="20" fill="#9aa3b8" stroke="#3a3f55" stroke-width="4"/>
  <ellipse cx="80" cy="42" rx="56" ry="8" fill="#c9cfdc"/>
  <g class="lights"><circle cx="30" cy="52" r="5" fill="#ffd23f"/><circle cx="58" cy="58" r="5" fill="#ff5d8f"/><circle cx="102" cy="58" r="5" fill="#5CC97B"/><circle cx="130" cy="52" r="5" fill="#3E8EDE"/></g>
  <circle cx="72" cy="26" r="5" fill="#5CC97B"/><circle cx="88" cy="26" r="5" fill="#5CC97B"/><circle cx="73" cy="25" r="2" fill="#111"/><circle cx="89" cy="25" r="2" fill="#111"/>
</svg>`;

export const STORM = `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M22 50 Q4 50 6 36 Q8 22 24 24 Q28 6 48 8 Q66 8 70 24 Q90 20 94 36 Q96 50 78 50Z" fill="#3b4256" stroke="#1c1f2c" stroke-width="3"/></svg>`;
export const BOLT = `<svg viewBox="0 0 60 160" aria-hidden="true" preserveAspectRatio="none"><path d="M34 0 L10 70 L28 70 L14 160 L52 56 L32 56 L46 0Z" fill="#FFE46B" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>`;

export const HAND = `<svg viewBox="0 0 160 110" aria-hidden="true"><g fill="#fff" stroke="#2a2f45" stroke-width="5" stroke-linejoin="round">
  <rect x="0" y="34" width="44" height="46" rx="10" fill="#E2362B"/>
  <path d="M40 30 Q70 18 96 30 L102 80 Q72 96 42 84Z"/>
  <path class="curl" d="M96 44 Q122 40 120 58 Q118 70 100 66"/>
  <path class="flicked" d="M96 44 L150 40 Q158 48 150 56 L98 62"/>
  <path d="M60 30 Q66 6 80 14 L84 30"/>
  <path d="M98 66 Q118 70 114 84 Q108 92 96 84"/>
</g></svg>`;

export const CANNON = `<svg viewBox="0 0 140 100" aria-hidden="true">
  <g class="barrel"><rect x="30" y="24" width="96" height="34" rx="12" fill="#3a3f55" stroke="#11131c" stroke-width="4"/>
  <rect x="116" y="20" width="16" height="42" rx="6" fill="#2a2f45" stroke="#11131c" stroke-width="4"/>
  <path d="M30 34 Q14 30 10 16" stroke="#C98A4B" stroke-width="4" fill="none"/></g>
  <circle cx="58" cy="72" r="24" fill="#8a5a2b" stroke="#4a2f12" stroke-width="5"/><circle cx="58" cy="72" r="6" fill="#4a2f12"/>
  <path d="M58 50 L58 94 M36 72 L80 72" stroke="#4a2f12" stroke-width="4"/>
</svg>`;
export const BALL = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#2a2f45" stroke="#11131c" stroke-width="3"/><circle cx="14" cy="13" r="5" fill="#fff" opacity=".35"/></svg>`;

export const BANANA = `<svg viewBox="0 0 80 50" aria-hidden="true"><g stroke="#8a6400" stroke-width="3" stroke-linejoin="round">
  <path d="M40 30 Q20 46 4 40 Q22 34 34 22Z" fill="#FFD84A"/><path d="M40 30 Q60 46 76 40 Q58 34 46 22Z" fill="#FFD84A"/>
  <path d="M38 30 Q36 10 44 4 Q46 18 44 30Z" fill="#F2C230"/><ellipse cx="41" cy="30" rx="8" ry="5" fill="#fff6c2"/></g></svg>`;

export const PIE = `<svg viewBox="0 0 80 40" aria-hidden="true"><path d="M6 20 L74 20 L66 36 L14 36Z" fill="#c98a4b" stroke="#7a4f24" stroke-width="3"/>
  <path d="M4 20 Q10 4 24 10 Q32 0 44 8 Q56 0 64 10 Q78 6 76 20Z" fill="#fff" stroke="#d8d8e0" stroke-width="3"/><circle cx="40" cy="6" r="5" fill="#E2362B"/></svg>`;
export const SPLAT = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 Q60 24 72 12 Q74 30 92 28 Q80 44 96 56 Q78 60 84 80 Q66 70 60 92 Q50 76 38 94 Q34 72 14 82 Q22 62 4 56 Q20 46 8 30 Q28 32 28 12 Q40 26 50 8Z" fill="#fffdf6" stroke="#e8e2d0" stroke-width="3"/>
  <circle cx="36" cy="44" r="6" fill="#f2ede0"/><circle cx="62" cy="58" r="8" fill="#f2ede0"/><circle cx="56" cy="34" r="4" fill="#E2362B"/></svg>`;

export const GUITAR = `<svg viewBox="0 0 160 70" aria-hidden="true">
  <rect x="70" y="30" width="72" height="10" rx="3" fill="#7a4f24"/>
  <path d="M138 26 L158 20 L158 50 L138 44Z" fill="#2a2f45"/>
  <path d="M10 35 Q4 10 30 12 Q44 14 52 22 Q62 14 72 22 Q80 35 72 48 Q62 56 52 48 Q44 58 30 58 Q4 60 10 35Z" fill="#E2362B" stroke="#7d140e" stroke-width="4"/>
  <circle cx="44" cy="35" r="8" fill="#2a2f45"/><path d="M44 35 L142 35" stroke="#F4EEDF" stroke-width="1.5"/>
  <path d="M20 22 L30 48" stroke="#fff" stroke-width="3" opacity=".4"/>
</svg>`;
export const FLAME = `<svg viewBox="0 0 40 80" aria-hidden="true"><path d="M20 80 Q2 50 12 24 Q16 40 22 30 Q20 12 30 0 Q42 36 36 56 Q32 72 20 80Z" fill="#ff7a1a"/><path d="M20 78 Q10 56 18 40 Q22 50 26 44 Q34 60 20 78Z" fill="#ffe46b"/></svg>`;

export const BOTTLE = `<svg viewBox="0 0 40 110" aria-hidden="true">
  <path d="M14 4 L26 4 L26 30 Q36 40 36 56 L36 102 Q36 108 30 108 L10 108 Q4 108 4 102 L4 56 Q4 40 14 30Z" fill="#1f6b3a" stroke="#0e3a1e" stroke-width="3"/>
  <path d="M13 2 L27 2 L27 34 L13 34Z" fill="#E2C27A" stroke="#8a6d2c" stroke-width="2"/>
  <rect x="6" y="60" width="28" height="22" rx="3" fill="#F4EEDF"/><path d="M10 50 L10 96" stroke="#fff" stroke-width="3" opacity=".3"/>
</svg>`;
export const CORK = `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="2" width="14" height="16" rx="4" fill="#d9a066" stroke="#7a4f24" stroke-width="2"/></svg>`;

export const SHADES = `<svg viewBox="0 0 120 40" aria-hidden="true">
  <path d="M4 8 L116 8" stroke="#111" stroke-width="6"/>
  <path d="M8 8 L54 8 L50 30 Q30 38 14 30Z" fill="#111"/><path d="M66 8 L112 8 L106 30 Q90 38 70 30Z" fill="#111"/>
  <path d="M16 13 L28 13 M74 13 L86 13" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
</svg>`;

export const DISCO = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
  <radialGradient id="dg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#c9cfdc"/><stop offset="1" stop-color="#5d6680"/></radialGradient>
  <clipPath id="dc"><circle cx="50" cy="50" r="46"/></clipPath></defs>
  <circle cx="50" cy="50" r="46" fill="url(#dg)"/>
  <g clip-path="url(#dc)" stroke="#3a3f55" stroke-width="1.5" fill="none">
    <path d="M0 18 H100 M0 34 H100 M0 50 H100 M0 66 H100 M0 82 H100"/>
    <path d="M20 0 Q10 50 20 100 M36 0 Q32 50 36 100 M50 0 V100 M64 0 Q68 50 64 100 M80 0 Q90 50 80 100"/>
  </g>
  <g fill="#fff"><rect x="26" y="22" width="8" height="8" opacity=".9"/><rect x="54" y="38" width="8" height="8" opacity=".7"/><rect x="38" y="54" width="8" height="8" opacity=".5"/></g>
</svg>`;
