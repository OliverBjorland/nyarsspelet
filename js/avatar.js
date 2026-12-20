// Avatarer: spelarens selfie som huvud på en egenritad, lite fånig figur med partyhatt.
// Används både på spelledarens skärm och i mobilen.

export const PALETTE = ['#E85D75', '#4FB3BF', '#F2A541', '#7A6FF0', '#5CC97B', '#EF7D4F', '#D96BC8', '#3E8EDE', '#C9A227', '#2BB39A'];

const escAttr = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tecknat standardansikte för den som inte tar en selfie
export const DEFAULT_FACE = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="50" fill="#F2C9A0"/>
  <path d="M14 38 Q20 6 50 8 Q82 6 87 40 Q78 22 50 22 Q24 22 14 38Z" fill="#6B4226"/>
  <ellipse cx="35" cy="48" rx="6" ry="8" fill="#1d1d1d"/><ellipse cx="65" cy="48" rx="6" ry="8" fill="#1d1d1d"/>
  <circle cx="37" cy="45" r="2" fill="#fff"/><circle cx="67" cy="45" r="2" fill="#fff"/>
  <circle cx="24" cy="63" r="7" fill="#F29C9C" opacity=".6"/><circle cx="76" cy="63" r="7" fill="#F29C9C" opacity=".6"/>
  <path d="M34 66 Q50 82 66 66" stroke="#1d1d1d" stroke-width="5" fill="none" stroke-linecap="round"/>
</svg>`;

// Figuren (kropp, armar, ben). Armar och ben är egna grupper så att de kan animeras.
const figure = `<svg class="av-fig" viewBox="0 0 100 80" aria-hidden="true">
  <g class="av-leg av-leg-l"><path d="M42 52 L36 72" /><ellipse cx="33" cy="74" rx="9" ry="4.5"/></g>
  <g class="av-leg av-leg-r"><path d="M58 52 L64 72" /><ellipse cx="67" cy="74" rx="9" ry="4.5"/></g>
  <g class="av-arm av-arm-l"><path d="M32 16 Q18 26 13 40" /><circle cx="12" cy="42" r="5.5"/></g>
  <g class="av-arm av-arm-r"><path d="M68 16 Q82 26 87 40" /><circle cx="88" cy="42" r="5.5"/></g>
  <rect class="av-torso" x="28" y="4" width="44" height="54" rx="18"/>
  <path class="av-bow" d="M42 12 L50 17 L58 12 L58 22 L50 17 L42 22Z"/>
  <circle class="av-btn" cx="50" cy="32" r="2.6"/><circle class="av-btn" cx="50" cy="42" r="2.6"/>
</svg>`;

const hat = `<svg class="av-hat" viewBox="0 0 40 46" aria-hidden="true">
  <path d="M20 4 L36 42 Q20 47 4 42Z" fill="var(--c)"/>
  <path d="M12 23 L28 23 M9 32 L31 32" stroke="#fff" stroke-width="3.4" opacity=".75"/>
  <circle cx="20" cy="5" r="5" fill="#F4EEDF"/>
</svg>`;

// face: data-URL för selfien, eller null för standardansiktet
export function avatarHTML({ face, color, cls = '' }) {
  const head = face && /^data:image\/(jpeg|png|webp);base64,/.test(face)
    ? `<img src="${escAttr(face)}" alt="">`
    : DEFAULT_FACE;
  return `<div class="av ${cls}" style="--c:${escAttr(color || PALETTE[0])}">
    ${figure}<div class="av-head">${head}</div>${hat}
  </div>`;
}

// Leksaksklubba för omkörningar
export const HAMMER = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <rect x="54" y="38" width="12" height="78" rx="6" fill="#C98A4B" stroke="#7a4f24" stroke-width="3"/>
  <rect x="14" y="8" width="92" height="40" rx="18" fill="#E2362B" stroke="#7d140e" stroke-width="4"/>
  <rect x="14" y="8" width="14" height="40" rx="7" fill="#F4EEDF" stroke="#7d140e" stroke-width="4"/>
  <rect x="92" y="8" width="14" height="40" rx="7" fill="#F4EEDF" stroke="#7d140e" stroke-width="4"/>
  <path d="M34 16 Q60 10 84 16" stroke="#fff" stroke-width="4" opacity=".5" fill="none" stroke-linecap="round"/>
</svg>`;

export const CROWN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z" fill="#E2C27A" stroke="#8a6d2c" stroke-width=".8"/></svg>`;
