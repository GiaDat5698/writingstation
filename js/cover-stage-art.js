/* =====================================================================
   Notestory — 3D Cover Studio Stage Art (East, West, Nature & Café)
   Crisp inline vector SVG with layered gradients, rim highlights & light rays.
   Zero external image dependencies, CSP-safe, 60 FPS GPU-friendly.
   ===================================================================== */

export const STAGE_BACKDROPS = [
  { id: 'none', label: 'Trống' },
  { id: 'dragon', label: 'Rồng Phương Đông' },
  { id: 'ink_painting', label: 'Tranh thủy mặc' },
  { id: 'curtain_chandelier', label: 'Rèm & Đèn chùm' },
  { id: 'western_library', label: 'Kệ sách Phương Tây' },
  { id: 'forest', label: 'Rừng cây' },
  { id: 'nature', label: 'Tự nhiên' },
  { id: 'stream', label: 'Sông suối' },
  { id: 'ocean', label: 'Biển cả' },
  { id: 'cafe', label: 'Quán cà phê' },
];

export const STAGE_PROPS = [
  { id: 'none', label: 'Không' },
  { id: 'oriental_desk', label: 'Phương Đông' },
  { id: 'western_desk', label: 'Phương Tây' },
  { id: 'both', label: 'Đông – Tây' },
];

export const STAGE_LIGHTING = [
  { id: 'auto', label: 'Tự động' },
  { id: 'sunbeams', label: 'Tia nắng' },
  { id: 'candle', label: 'Ánh nến ấm' },
  { id: 'moonlight', label: 'Trăng bạc' },
  { id: 'studio', label: 'Đèn studio' },
  { id: 'off', label: 'Tắt' },
];

const SVG_NS = 'http://www.w3.org/2000/svg';
const OPEN_BG = `<svg xmlns="${SVG_NS}" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice" shape-rendering="geometricPrecision" class="stage-decor-svg">`;
const OPEN_PROPS = `<svg xmlns="${SVG_NS}" viewBox="0 0 360 76" preserveAspectRatio="xMidYMax meet" shape-rendering="geometricPrecision" class="stage-props-svg">`;

function parseSvgInto(container, markup) {
  if (!container) return;
  container.replaceChildren();
  if (!markup) return;
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  const node = tpl.content.firstElementChild;
  if (node) container.appendChild(node);
}

export function getStageBackdropMarkup(id) {
  if (id === 'dragon') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="dgGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff0b0" stop-opacity="0.72"/>
          <stop offset="48%" stop-color="#d8a234" stop-opacity="0.54"/>
          <stop offset="100%" stop-color="#9e6d1c" stop-opacity="0.34"/>
        </linearGradient>
        <radialGradient id="dgPearlGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff7cc" stop-opacity="0.88"/>
          <stop offset="35%" stop-color="#ffcf5c" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="#ffcf5c" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="dgHalo" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stop-color="#ffdd7a" stop-opacity="0.24"/>
          <stop offset="70%" stop-color="#c98924" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="360" height="360" fill="url(#dgHalo)"/>
      <!-- Crisp golden sunburst halo rays -->
      <g stroke="#ffe79a" stroke-opacity="0.16" stroke-width="1.2">
        <line x1="180" y1="168" x2="180" y2="12"/><line x1="180" y1="168" x2="310" y2="54"/>
        <line x1="180" y1="168" x2="348" y2="168"/><line x1="180" y1="168" x2="310" y2="282"/>
        <line x1="180" y1="168" x2="50" y2="282"/><line x1="180" y1="168" x2="12" y2="168"/>
        <line x1="180" y1="168" x2="50" y2="54"/>
      </g>
      <!-- Imperial circular engraved medallions -->
      <circle cx="180" cy="168" r="126" fill="none" stroke="#f6d573" stroke-opacity="0.34" stroke-width="2"/>
      <circle cx="180" cy="168" r="118" fill="none" stroke="#fff0b5" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="5 5"/>
      <circle cx="180" cy="168" r="105" fill="none" stroke="#f6d573" stroke-opacity="0.18" stroke-width="1"/>
      <!-- Auspicious layered clouds -->
      <path d="M18 256 Q44 236 68 252 Q88 238 112 258 Q82 272 18 264 Z" fill="#f7da84" fill-opacity="0.2" stroke="#fff2c2" stroke-opacity="0.28" stroke-width="1"/>
      <path d="M248 82 Q274 64 298 80 Q320 68 344 88 Q312 104 248 92 Z" fill="#f7da84" fill-opacity="0.2" stroke="#fff2c2" stroke-opacity="0.28" stroke-width="1"/>
      <path d="M24 114 Q42 100 62 112 Q78 102 94 118 Q68 128 24 122 Z" fill="#f7da84" fill-opacity="0.14"/>
      <!-- Sweeping Eastern Dragon crest with crisp edge highlights -->
      <path d="M56 220 C38 164, 68 96, 128 76 C182 58, 228 88, 250 64 C264 50, 286 52, 298 68 C282 78, 270 94, 266 114 C256 154, 224 162, 198 150 C164 134, 130 152, 114 188 C98 224, 122 260, 178 268 C232 276, 292 248, 312 192"
            fill="none" stroke="url(#dgGold)" stroke-width="17" stroke-linecap="round"/>
      <path d="M56 220 C38 164, 68 96, 128 76 C182 58, 228 88, 250 64 C264 50, 286 52, 298 68"
            fill="none" stroke="#fff3c4" stroke-opacity="0.62" stroke-width="2" stroke-linecap="round"/>
      <path d="M114 188 C98 224, 122 260, 178 268 C232 276, 292 248, 312 192"
            fill="none" stroke="#ffe599" stroke-opacity="0.38" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Dorsal crest spikes & whiskers -->
      <g stroke="#fff0b5" stroke-opacity="0.6" stroke-width="1.8" stroke-linecap="round">
        <path d="M74 128 L64 110"/><path d="M100 96 L94 76"/><path d="M136 72 L134 52"/>
        <path d="M174 68 L178 48"/><path d="M214 74 L224 56"/><path d="M282 52 L302 36"/>
        <path d="M292 60 L316 48"/><path d="M248 258 L260 276"/><path d="M282 236 L300 248"/>
      </g>
      <!-- Radiant Flaming Pearl of Wisdom -->
      <circle cx="304" cy="144" r="34" fill="url(#dgPearlGlow)"/>
      <circle cx="304" cy="144" r="10.5" fill="#ffd966" stroke="#fff8d6" stroke-width="1.4"/>
      <circle cx="301" cy="141" r="3.2" fill="#fffdf0" fill-opacity="0.9"/>
      <!-- Corner gold frame brackets -->
      <path d="M14 38 V14 H38 M322 14 H346 V38" fill="none" stroke="#f6d573" stroke-opacity="0.45" stroke-width="1.5"/>
    </svg>`;
  }

  if (id === 'ink_painting') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="inkSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f7f0e2" stop-opacity="0.28"/>
          <stop offset="55%" stop-color="#e3d7be" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#2c3330" stop-opacity="0.16"/>
        </linearGradient>
        <linearGradient id="inkMtn1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4e585a" stop-opacity="0.46"/>
          <stop offset="100%" stop-color="#2a3234" stop-opacity="0.12"/>
        </linearGradient>
        <linearGradient id="inkMtn2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2b3538" stop-opacity="0.62"/>
          <stop offset="100%" stop-color="#171f22" stop-opacity="0.28"/>
        </linearGradient>
        <linearGradient id="inkMtn3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#182024" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0d1316" stop-opacity="0.54"/>
        </linearGradient>
        <radialGradient id="inkSun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#e05849" stop-opacity="0.82"/>
          <stop offset="68%" stop-color="#c6392e" stop-opacity="0.62"/>
          <stop offset="100%" stop-color="#c6392e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="360" height="360" fill="url(#inkSky)"/>
      <!-- Crisp vermilion sun with delicate mist glow -->
      <circle cx="272" cy="84" r="54" fill="url(#inkSun)"/>
      <circle cx="272" cy="84" r="29" fill="#c7392e" fill-opacity="0.68"/>
      <!-- Traditional red carved chop seal -->
      <rect x="34" y="48" width="20" height="26" rx="2" fill="#b42a24" fill-opacity="0.82" stroke="#f7ebd0" stroke-opacity="0.35" stroke-width="0.9"/>
      <path d="M39 55 H49 M44 55 V68 M39 62 H49" stroke="#faf0da" stroke-opacity="0.88" stroke-width="1.3"/>
      <!-- Layered misty ink-wash peaks with crisp ridges -->
      <path d="M0 242 Q56 132 126 196 Q192 98 268 176 Q316 134 360 182 V360 H0 Z" fill="url(#inkMtn1)"/>
      <path d="M0 242 Q56 132 126 196 Q192 98 268 176 Q316 134 360 182" fill="none" stroke="#1e2729" stroke-opacity="0.3" stroke-width="1.2"/>
      <path d="M0 278 Q78 180 156 238 Q226 158 302 224 Q334 202 360 220 V360 H0 Z" fill="url(#inkMtn2)"/>
      <path d="M0 278 Q78 180 156 238 Q226 158 302 224 Q334 202 360 220" fill="none" stroke="#141c1f" stroke-opacity="0.4" stroke-width="1.3"/>
      <!-- Horizontal valley mist band -->
      <rect x="0" y="256" width="360" height="32" fill="#f3ebd8" fill-opacity="0.22"/>
      <path d="M0 306 Q102 232 190 274 Q274 216 360 268 V360 H0 Z" fill="url(#inkMtn3)"/>
      <!-- Graceful gnarled pine silhouette on left cliff -->
      <path d="M40 282 Q52 214 74 166 Q90 132 118 120" fill="none" stroke="#17201e" stroke-opacity="0.82" stroke-width="4" stroke-linecap="round"/>
      <path d="M68 174 Q48 164 34 168 M84 146 Q68 134 52 138" fill="none" stroke="#17201e" stroke-opacity="0.72" stroke-width="2" stroke-linecap="round"/>
      <g fill="#1d2d25" fill-opacity="0.72">
        <ellipse cx="92" cy="140" rx="28" ry="8.5"/><ellipse cx="120" cy="122" rx="23" ry="7"/>
        <ellipse cx="64" cy="170" rx="24" ry="7"/><ellipse cx="40" cy="166" rx="16" ry="5.5"/>
      </g>
      <!-- Sharp ink bamboo culms & pointed leaves framing right -->
      <g stroke="#1a2922" stroke-opacity="0.62" stroke-width="2.6" stroke-linecap="round">
        <path d="M326 328 Q318 220 330 96"/><path d="M344 328 Q338 232 348 132"/>
      </g>
      <g fill="#1a2922" fill-opacity="0.58">
        <path d="M324 144 Q306 138 296 146 Q312 148 324 144 Z"/>
        <path d="M326 172 Q304 166 294 176 Q310 176 326 172 Z"/>
        <path d="M342 184 Q326 176 314 186 Q328 188 342 184 Z"/>
        <path d="M344 156 Q356 144 360 132 Q348 144 344 156 Z"/>
      </g>
      <!-- Crisp soaring ink cranes -->
      <g stroke="#1a2226" stroke-opacity="0.68" stroke-width="1.6" fill="none" stroke-linecap="round">
        <path d="M206 106 Q213 96 220 106 Q227 96 234 106"/>
        <path d="M238 122 Q243 115 248 122 Q253 115 258 122"/>
        <path d="M188 128 Q192 122 196 128 Q200 122 204 128"/>
      </g>
    </svg>`;
  }

  if (id === 'curtain_chandelier') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="curtainL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#3c0812"/>
          <stop offset="32%" stop-color="#7c182a"/>
          <stop offset="68%" stop-color="#5a101d"/>
          <stop offset="100%" stop-color="#2c050c"/>
        </linearGradient>
        <linearGradient id="curtainR" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stop-color="#3c0812"/>
          <stop offset="32%" stop-color="#7c182a"/>
          <stop offset="68%" stop-color="#5a101d"/>
          <stop offset="100%" stop-color="#2c050c"/>
        </linearGradient>
        <radialGradient id="chandPool" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.65"/>
          <stop offset="45%" stop-color="#ffd25e" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#ffd25e" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="spotCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe7a3" stop-opacity="0.26"/>
          <stop offset="100%" stop-color="#ffe7a3" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- Subtle warm theater light cones descending beside book -->
      <polygon points="68,48 16,320 128,320" fill="url(#spotCone)"/>
      <polygon points="292,48 232,320 344,320" fill="url(#spotCone)"/>
      <!-- Left & right deeply pleated velvet theater curtains -->
      <path d="M0 0 H88 C74 80, 62 152, 42 204 C56 248, 62 296, 68 360 H0 Z" fill="url(#curtainL)"/>
      <path d="M360 0 H272 C286 80, 298 152, 318 204 C304 248, 298 296, 292 360 H360 Z" fill="url(#curtainR)"/>
      <!-- Crisp velvet specular highlights & dark crease shadows -->
      <g stroke="#e89fae" stroke-opacity="0.28" stroke-width="1.6" fill="none">
        <path d="M18 0 Q16 130 10 360"/><path d="M40 0 Q34 118 24 202 Q32 280 34 360"/>
        <path d="M62 0 Q54 110 38 198"/>
        <path d="M342 0 Q344 130 350 360"/><path d="M320 0 Q326 118 336 202 Q328 280 326 360"/>
        <path d="M298 0 Q306 110 322 198"/>
      </g>
      <g stroke="#240308" stroke-opacity="0.55" stroke-width="2" fill="none">
        <path d="M30 0 Q26 125 18 360"/><path d="M52 0 Q44 115 32 202 Q42 280 46 360"/>
        <path d="M330 0 Q334 125 342 360"/><path d="M308 0 Q316 115 328 202 Q318 280 314 360"/>
      </g>
      <!-- Golden braided tiebacks & tassels -->
      <path d="M0 202 Q24 216 44 204" fill="none" stroke="#f0cc6a" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M0 202 Q24 216 44 204" fill="none" stroke="#fff4c4" stroke-width="1" stroke-linecap="round"/>
      <circle cx="44" cy="212" r="4.8" fill="#e8c15e" stroke="#6b4d12" stroke-width="1"/>
      <path d="M360 202 Q336 216 316 204" fill="none" stroke="#f0cc6a" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M360 202 Q336 216 316 204" fill="none" stroke="#fff4c4" stroke-width="1" stroke-linecap="round"/>
      <circle cx="316" cy="212" r="4.8" fill="#e8c15e" stroke="#6b4d12" stroke-width="1"/>
      <!-- Scalloped top valance with gold fringe -->
      <path d="M0 0 H360 V28 Q270 58 180 28 Q90 58 0 28 Z" fill="#5e1221"/>
      <path d="M0 28 Q90 58 180 28 Q270 58 360 28" fill="none" stroke="#f4d275" stroke-width="2.4"/>
      <!-- Center ceiling medallion -->
      <g transform="translate(180, 0)">
        <line x1="0" y1="0" x2="0" y2="26" stroke="#f2cf70" stroke-width="2.4"/>
        <circle cx="0" cy="30" r="5.2" fill="#f2cf70" stroke="#7a5614" stroke-width="0.9"/>
      </g>
      <!-- Twin flanking crystal hanging chandeliers -->
      <g transform="translate(68, 22)">
        <circle cx="0" cy="38" r="34" fill="url(#chandPool)"/>
        <line x1="0" y1="0" x2="0" y2="26" stroke="#f2cf70" stroke-width="2"/>
        <circle cx="0" cy="30" r="4.4" fill="#f2cf70" stroke="#7a5614" stroke-width="0.8"/>
        <path d="M-24 44 Q-12 56 0 36 Q12 56 24 44" fill="none" stroke="#f6d87e" stroke-width="2"/>
        <g fill="#fff8d6">
          <circle cx="-24" cy="38" r="3.2"/><circle cx="0" cy="28" r="3"/><circle cx="24" cy="38" r="3.2"/>
        </g>
        <g fill="#e6f5ff" fill-opacity="0.88" stroke="#8ac5e0" stroke-width="0.4">
          <path d="M-14 52 L-11.2 60 L-14 67 L-16.8 60 Z"/>
          <path d="M0 44 L2.8 54 L0 62 L-2.8 54 Z"/>
          <path d="M14 52 L16.8 60 L14 67 L11.2 60 Z"/>
        </g>
      </g>
      <g transform="translate(292, 22)">
        <circle cx="0" cy="38" r="34" fill="url(#chandPool)"/>
        <line x1="0" y1="0" x2="0" y2="26" stroke="#f2cf70" stroke-width="2"/>
        <circle cx="0" cy="30" r="4.4" fill="#f2cf70" stroke="#7a5614" stroke-width="0.8"/>
        <path d="M-24 44 Q-12 56 0 36 Q12 56 24 44" fill="none" stroke="#f6d87e" stroke-width="2"/>
        <g fill="#fff8d6">
          <circle cx="-24" cy="38" r="3.2"/><circle cx="0" cy="28" r="3"/><circle cx="24" cy="38" r="3.2"/>
        </g>
        <g fill="#e6f5ff" fill-opacity="0.88" stroke="#8ac5e0" stroke-width="0.4">
          <path d="M-14 52 L-11.2 60 L-14 67 L-16.8 60 Z"/>
          <path d="M0 44 L2.8 54 L0 62 L-2.8 54 Z"/>
          <path d="M14 52 L16.8 60 L14 67 L11.2 60 Z"/>
        </g>
      </g>
    </svg>`;
  }

  if (id === 'western_library') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="mahog" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#22120a"/>
          <stop offset="50%" stop-color="#4a2b19"/>
          <stop offset="100%" stop-color="#26140b"/>
        </linearGradient>
        <radialGradient id="sconceGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.82"/>
          <stop offset="35%" stop-color="#f7c85c" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#f7c85c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="archMoon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff1c4" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- Symmetrical carved mahogany bookcases -->
      <rect x="6" y="28" width="80" height="302" rx="4" fill="url(#mahog)" stroke="#170c06" stroke-width="1.6"/>
      <rect x="274" y="28" width="80" height="302" rx="4" fill="url(#mahog)" stroke="#170c06" stroke-width="1.6"/>
      <g stroke="#d8ad56" stroke-opacity="0.48" stroke-width="1.4" fill="none">
        <rect x="11" y="33" width="70" height="292" rx="2"/>
        <rect x="279" y="33" width="70" height="292" rx="2"/>
        <path d="M11 94 H81 M11 150 H81 M11 206 H81 M11 262 H81"/>
        <path d="M279 94 H349 M279 150 H349 M279 206 H349 M279 262 H349"/>
      </g>
      <!-- Leather-bound books with crisp edges & gilt spine bands -->
      <g stroke="#120b07" stroke-width="0.6">
        <rect x="17" y="50" width="11" height="44" fill="#8b2834"/><rect x="29" y="56" width="10" height="38" fill="#235750"/>
        <rect x="40" y="48" width="12" height="46" fill="#233d6e"/><rect x="53" y="54" width="10" height="40" fill="#9c7224"/>
        <rect x="64" y="52" width="11" height="42" fill="#682f4e"/>
        <rect x="17" y="110" width="13" height="40" fill="#233d6e"/><rect x="31" y="106" width="10" height="44" fill="#9c7224"/>
        <rect x="42" y="112" width="12" height="38" fill="#8b2834"/><rect x="55" y="104" width="11" height="46" fill="#235750"/>
        <rect x="67" y="112" width="9" height="38" fill="#5e3a24"/>
        <rect x="17" y="164" width="10" height="42" fill="#682f4e"/><rect x="28" y="168" width="12" height="38" fill="#8b2834"/>
        <rect x="41" y="162" width="11" height="44" fill="#235750"/><rect x="53" y="170" width="13" height="36" fill="#233d6e"/>
        <rect x="67" y="166" width="9" height="40" fill="#9c7224"/>
        <rect x="17" y="222" width="12" height="40" fill="#9c7224"/><rect x="30" y="218" width="11" height="44" fill="#233d6e"/>
        <rect x="42" y="224" width="13" height="38" fill="#8b2834"/><rect x="56" y="220" width="11" height="42" fill="#235750"/>
        <rect x="68" y="226" width="8" height="36" fill="#682f4e"/>
        <!-- Right shelves -->
        <rect x="285" y="52" width="11" height="42" fill="#235750"/><rect x="297" y="48" width="12" height="46" fill="#8b2834"/>
        <rect x="310" y="56" width="10" height="38" fill="#9c7224"/><rect x="321" y="50" width="12" height="44" fill="#233d6e"/>
        <rect x="334" y="54" width="10" height="40" fill="#682f4e"/>
        <rect x="285" y="108" width="12" height="42" fill="#8b2834"/><rect x="298" y="112" width="10" height="38" fill="#233d6e"/>
        <rect x="309" y="104" width="11" height="46" fill="#235750"/><rect x="321" y="110" width="13" height="40" fill="#9c7224"/>
        <rect x="335" y="108" width="9" height="42" fill="#5e3a24"/>
        <rect x="285" y="166" width="11" height="40" fill="#9c7224"/><rect x="297" y="162" width="12" height="44" fill="#682f4e"/>
        <rect x="310" y="168" width="10" height="38" fill="#235750"/><rect x="321" y="164" width="13" height="42" fill="#8b2834"/>
        <rect x="335" y="170" width="9" height="36" fill="#233d6e"/>
        <rect x="285" y="220" width="13" height="42" fill="#233d6e"/><rect x="299" y="224" width="10" height="38" fill="#9c7224"/>
        <rect x="310" y="218" width="12" height="44" fill="#8b2834"/><rect x="323" y="222" width="12" height="40" fill="#235750"/>
        <rect x="336" y="226" width="8" height="36" fill="#682f4e"/>
      </g>
      <!-- Gold leaf spine bands -->
      <g stroke="#f0d07a" stroke-opacity="0.72" stroke-width="0.9">
        <path d="M18 60h9 M41 58h10 M65 62h9 M18 122h11 M43 122h10 M18 176h8 M42 174h9 M18 232h10 M43 234h11"/>
        <path d="M286 62h9 M298 58h10 M322 60h10 M286 118h10 M310 116h9 M286 176h9 M322 176h11 M286 232h11 M311 230h10"/>
      </g>
      <!-- Central arched window frame & soft glow -->
      <path d="M108 320 V110 A72 68 0 0 1 252 110 V320" fill="url(#archMoon)" stroke="#e6be58" stroke-opacity="0.45" stroke-width="2.2"/>
      <!-- Warm brass wall sconces with luminous pools -->
      <circle cx="95" cy="112" r="28" fill="url(#sconceGlow)"/>
      <circle cx="95" cy="112" r="4.8" fill="#fff4c4" stroke="#b38326" stroke-width="1"/>
      <circle cx="265" cy="112" r="28" fill="url(#sconceGlow)"/>
      <circle cx="265" cy="112" r="4.8" fill="#fff4c4" stroke="#b38326" stroke-width="1"/>
    </svg>`;
  }

  if (id === 'forest') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="frSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c9eccb" stop-opacity="0.42"/>
          <stop offset="48%" stop-color="#4e7d62" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#0d2118" stop-opacity="0.65"/>
        </linearGradient>
        <linearGradient id="frBeam" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#fff8d1" stop-opacity="0.34"/>
          <stop offset="60%" stop-color="#d4f2b8" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#d4f2b8" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="frTrunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#131f18"/><stop offset="65%" stop-color="#2b382a"/><stop offset="100%" stop-color="#617854"/>
        </linearGradient>
      </defs>
      <rect width="360" height="360" fill="url(#frSky)"/>
      <!-- Crisp misty forest background silhouettes -->
      <g fill="#1c3d2d" fill-opacity="0.62">
        <path d="M40 310 L56 110 L72 310 Z"/><path d="M120 310 L132 130 L144 310 Z"/>
        <path d="M222 310 L236 120 L250 310 Z"/><path d="M294 310 L312 100 L330 310 Z"/>
      </g>
      <!-- Golden sunlight god-rays slicing through canopy -->
      <polygon points="108,0 144,0 244,360 176,360" fill="url(#frBeam)"/>
      <polygon points="168,0 212,0 328,360 278,360" fill="url(#frBeam)"/>
      <polygon points="40,0 74,0 132,360 80,360" fill="url(#frBeam)"/>
      <!-- Crisp foreground trunks framing left & right -->
      <path d="M10 360 L22 0 H46 L42 360 Z" fill="url(#frTrunk)" stroke="#0e1a13" stroke-width="1"/>
      <path d="M48 152 Q72 126 98 112" fill="none" stroke="#1b2d22" stroke-width="5" stroke-linecap="round"/>
      <path d="M312 360 L318 0 H348 L354 360 Z" fill="url(#frTrunk)" stroke="#0e1a13" stroke-width="1"/>
      <path d="M316 144 Q290 120 264 106" fill="none" stroke="#1b2d22" stroke-width="5" stroke-linecap="round"/>
      <!-- Rich layered foliage canopy along top -->
      <g fill="#153224" stroke="#0c1f16" stroke-width="0.9">
        <circle cx="24" cy="24" r="44"/><circle cx="78" cy="10" r="38"/><circle cx="136" cy="-4" r="34"/>
        <circle cx="232" cy="-6" r="36"/><circle cx="290" cy="14" r="40"/><circle cx="342" cy="28" r="44"/>
      </g>
      <!-- Crisp sunlit emerald leaf highlights -->
      <g fill="#4c8c5b" fill-opacity="0.72">
        <circle cx="52" cy="36" r="22"/><circle cx="96" cy="28" r="16"/><circle cx="268" cy="32" r="18"/><circle cx="316" cy="40" r="24"/>
      </g>
      <!-- Mossy forest hills & fern fronds at bottom -->
      <path d="M0 302 Q90 278 180 296 Q270 276 360 298 V360 H0 Z" fill="#173827"/>
      <path d="M0 318 Q100 294 210 312 Q290 298 360 316 V360 H0 Z" fill="#0f261b"/>
      <g fill="#4a8a52" stroke="#1a4024" stroke-width="0.8">
        <path d="M12 316 Q26 286 58 292 Q32 302 12 316 Z"/>
        <path d="M348 318 Q332 284 298 292 Q324 302 348 318 Z"/>
      </g>
      <!-- Floating glowing pollen / fireflies -->
      <g fill="#fff8c4">
        <circle cx="88" cy="158" r="2.2"/><circle cx="72" cy="224" r="1.6" fill-opacity="0.75"/>
        <circle cx="282" cy="142" r="2.2"/><circle cx="268" cy="206" r="1.7" fill-opacity="0.8"/>
        <circle cx="304" cy="248" r="1.5" fill-opacity="0.7"/>
      </g>
    </svg>`;
  }

  if (id === 'nature') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3c82b8"/>
          <stop offset="48%" stop-color="#8bc6e0"/>
          <stop offset="100%" stop-color="#f7ebd2"/>
        </linearGradient>
        <radialGradient id="ntSun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fffef0"/>
          <stop offset="28%" stop-color="#ffe89e" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#ffe89e" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ntHill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5b9e6c"/><stop offset="100%" stop-color="#2c6344"/>
        </linearGradient>
        <linearGradient id="ntHill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3c8052"/><stop offset="100%" stop-color="#1b4229"/>
        </linearGradient>
      </defs>
      <rect width="360" height="360" fill="url(#ntSky)"/>
      <!-- Radiant morning sun -->
      <circle cx="282" cy="76" r="64" fill="url(#ntSun)"/>
      <circle cx="282" cy="76" r="20" fill="#fffce0"/>
      <!-- Crisp layered clouds -->
      <g fill="#ffffff" fill-opacity="0.84">
        <path d="M22 88 Q36 68 58 76 Q74 60 94 74 Q112 72 118 88 Z"/>
        <path d="M180 62 Q194 46 212 52 Q226 42 242 54 Q256 52 260 62 Z" fill-opacity="0.68"/>
      </g>
      <!-- Distant crisp snow-capped alpine peaks -->
      <polygon points="-10,248 64,132 138,248" fill="#5e7f94"/>
      <polygon points="64,132 42,168 62,160 76,170 86,166" fill="#f7fbff"/>
      <polygon points="184,248 268,122 356,248" fill="#4f7287"/>
      <polygon points="268,122 240,164 264,154 278,166 294,160" fill="#f7fbff"/>
      <!-- Sunlit emerald rolling meadows -->
      <path d="M0 242 Q90 198 186 232 Q278 264 360 218 V360 H0 Z" fill="url(#ntHill1)"/>
      <path d="M0 242 Q90 198 186 232 Q278 264 360 218" fill="none" stroke="#9be09e" stroke-opacity="0.58" stroke-width="1.6"/>
      <path d="M0 282 Q108 250 218 286 Q300 310 360 268 V360 H0 Z" fill="url(#ntHill2)"/>
      <path d="M0 282 Q108 250 218 286 Q300 310 360 268" fill="none" stroke="#85cf88" stroke-opacity="0.45" stroke-width="1.4"/>
      <!-- Crisp tiny wildflowers & soaring birds -->
      <g fill="#fff099">
        <circle cx="34" cy="296" r="2.2"/><circle cx="52" cy="304" r="1.8" fill="#ff9eb5"/>
        <circle cx="68" cy="294" r="2"/><circle cx="302" cy="300" r="2.2"/>
        <circle cx="322" cy="292" r="2" fill="#ffd1dc"/><circle cx="338" cy="306" r="1.8"/>
      </g>
      <g stroke="#2a465c" stroke-width="1.5" fill="none" stroke-linecap="round">
        <path d="M98 118 Q104 111 110 118 Q116 111 122 118"/>
        <path d="M126 106 Q131 100 136 106 Q141 100 146 106"/>
      </g>
    </svg>`;
  }

  if (id === 'stream') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8cd4cb"/><stop offset="50%" stop-color="#dff2ea"/><stop offset="100%" stop-color="#3e7868"/>
        </linearGradient>
        <linearGradient id="stWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a2ece8"/><stop offset="45%" stop-color="#3da6a8"/><stop offset="100%" stop-color="#145861"/>
        </linearGradient>
      </defs>
      <rect width="360" height="360" fill="url(#stSky)"/>
      <!-- Distant misty riverbanks & bamboo hills -->
      <path d="M0 192 Q86 122 178 164 Q266 112 360 170 V360 H0 Z" fill="#467a69"/>
      <path d="M0 218 Q102 162 192 204 Q282 168 360 212 V360 H0 Z" fill="#2e5e50"/>
      <!-- Winding sunlit mountain stream -->
      <path d="M156 184 Q174 218 148 248 Q116 284 74 360 H298 Q242 292 222 252 Q204 218 192 184 Z" fill="url(#stWater)"/>
      <!-- Crisp sparkling horizontal water ripples -->
      <g stroke="#e8ffff" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round">
        <path d="M164 202 H188"/><path d="M152 228 H196"/><path d="M138 258 H206"/>
        <path d="M118 286 H178"/><path d="M188 296 H244"/><path d="M104 322 H214"/>
        <path d="M222 336 H274"/>
      </g>
      <!-- Mossy riverbanks & crisp boulders -->
      <path d="M0 232 Q96 246 138 278 Q102 318 68 360 H0 Z" fill="#204a3b"/>
      <path d="M360 226 Q268 248 232 280 Q268 320 304 360 H360 Z" fill="#204a3b"/>
      <g fill="#5b6e6a" stroke="#1f2e2b" stroke-width="1.2">
        <ellipse cx="48" cy="296" rx="28" ry="13"/><ellipse cx="78" cy="306" rx="18" ry="9"/>
        <ellipse cx="314" cy="294" rx="26" ry="12"/><ellipse cx="282" cy="306" rx="16" ry="8"/>
      </g>
      <!-- Highlight moss caps on boulders -->
      <path d="M26 290 Q48 280 68 290" fill="none" stroke="#85cc89" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M294 288 Q314 278 334 288" fill="none" stroke="#85cc89" stroke-width="2.6" stroke-linecap="round"/>
      <!-- Graceful overhanging willow/bamboo framing both upper sides -->
      <g stroke="#1b4232" stroke-width="2" fill="none" stroke-linecap="round">
        <path d="M0 22 Q56 44 76 146"/><path d="M18 0 Q54 62 46 168"/>
        <path d="M360 20 Q304 46 286 148"/><path d="M340 0 Q306 60 314 166"/>
      </g>
      <g fill="#5eb37a" fill-opacity="0.82">
        <ellipse cx="52" cy="84" rx="10" ry="3.2" transform="rotate(-35 52 84)"/>
        <ellipse cx="66" cy="112" rx="10" ry="3" transform="rotate(-48 66 112)"/>
        <ellipse cx="46" cy="136" rx="9" ry="2.8" transform="rotate(-22 46 136)"/>
        <ellipse cx="308" cy="86" rx="10" ry="3.2" transform="rotate(35 308 86)"/>
        <ellipse cx="294" cy="114" rx="10" ry="3" transform="rotate(48 294 114)"/>
        <ellipse cx="316" cy="138" rx="9" ry="2.8" transform="rotate(22 316 138)"/>
      </g>
    </svg>`;
  }

  if (id === 'ocean') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="ocSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#193b6b"/>
          <stop offset="38%" stop-color="#3c6fa6"/>
          <stop offset="72%" stop-color="#e89a6e"/>
          <stop offset="100%" stop-color="#ffd599"/>
        </linearGradient>
        <linearGradient id="ocSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2e7ca8"/>
          <stop offset="48%" stop-color="#14547a"/>
          <stop offset="100%" stop-color="#092942"/>
        </linearGradient>
        <radialGradient id="ocSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff8d6"/>
          <stop offset="35%" stop-color="#ffc266" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#ff9955" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="360" height="202" fill="url(#ocSky)"/>
      <!-- Glowing sun peeking on horizon -->
      <circle cx="276" cy="168" r="68" fill="url(#ocSunGlow)"/>
      <circle cx="276" cy="168" r="24" fill="#fff5cc"/>
      <!-- Crisp layered ocean horizon -->
      <rect x="0" y="192" width="360" height="168" fill="url(#ocSea)"/>
      <line x1="0" y1="192" x2="360" y2="192" stroke="#ffe4b5" stroke-width="1.4" stroke-opacity="0.8"/>
      <!-- Shimmering sun reflection glitter path -->
      <g fill="#ffe8a8" fill-opacity="0.78">
        <rect x="242" y="198" width="68" height="2.4" rx="1"/>
        <rect x="252" y="210" width="48" height="2.2" rx="1"/>
        <rect x="234" y="224" width="84" height="2.6" rx="1"/>
        <rect x="246" y="242" width="60" height="2.4" rx="1"/>
        <rect x="228" y="262" width="96" height="2.8" rx="1"/>
        <rect x="250" y="284" width="52" height="2.2" rx="1"/>
      </g>
      <!-- Distant crisp coastal cliff & white lighthouse on left -->
      <path d="M0 192 L48 168 L74 192 Z" fill="#182f4a"/>
      <rect x="34" y="140" width="8" height="30" fill="#f5f8fc" stroke="#182f4a" stroke-width="0.8"/>
      <rect x="34" y="148" width="8" height="6" fill="#c93838"/>
      <rect x="34" y="158" width="8" height="5" fill="#c93838"/>
      <polygon points="33,140 38,132 43,140" fill="#c93838"/>
      <circle cx="38" cy="138" r="10" fill="#fff2a6" fill-opacity="0.4"/>
      <circle cx="38" cy="138" r="2.6" fill="#fff9cc"/>
      <!-- Crisp rolling foreground waves with foam crests -->
      <path d="M0 264 Q56 244 118 264 Q180 284 242 260 Q304 240 360 262 V360 H0 Z" fill="#0d4363"/>
      <path d="M0 264 Q56 244 118 264 Q180 284 242 260 Q304 240 360 262" fill="none" stroke="#c8f0ff" stroke-opacity="0.72" stroke-width="2"/>
      <path d="M0 302 Q68 282 138 302 Q216 322 286 298 Q326 284 360 296 V360 H0 Z" fill="#082a42"/>
      <path d="M0 302 Q68 282 138 302 Q216 322 286 298 Q326 284 360 296" fill="none" stroke="#e0f7ff" stroke-opacity="0.8" stroke-width="2.2"/>
      <!-- Graceful seagulls -->
      <g stroke="#fff8eb" stroke-width="1.5" fill="none" stroke-linecap="round">
        <path d="M84 96 Q90 89 96 96 Q102 89 108 96"/>
        <path d="M116 114 Q120 109 124 114 Q128 109 132 114"/>
        <path d="M238 82 Q243 76 248 82 Q253 76 258 82"/>
      </g>
    </svg>`;
  }

  if (id === 'cafe') {
    return `${OPEN_BG}
      <defs>
        <linearGradient id="cfWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3a2518"/><stop offset="68%" stop-color="#2b1b11"/><stop offset="100%" stop-color="#1a100a"/>
        </linearGradient>
        <linearGradient id="cfWin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f7be6d" stop-opacity="0.68"/>
          <stop offset="65%" stop-color="#c97b3e" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#5c3118" stop-opacity="0.6"/>
        </linearGradient>
        <radialGradient id="cfLampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff4bf" stop-opacity="0.92"/>
          <stop offset="30%" stop-color="#ffbe55" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="#ffbe55" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cfBeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd98a" stop-opacity="0.28"/><stop offset="100%" stop-color="#ffd98a" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="360" height="360" fill="url(#cfWall)"/>
      <!-- Vintage arched café windows framing left & right -->
      <path d="M16 268 V88 A34 34 0 0 1 84 88 V268 Z" fill="url(#cfWin)" stroke="#1b0e08" stroke-width="3"/>
      <path d="M50 54 V268 M16 144 H84 M16 204 H84" stroke="#2c1910" stroke-width="2.4"/>
      <path d="M276 268 V88 A34 34 0 0 1 344 88 V268 Z" fill="url(#cfWin)" stroke="#1b0e08" stroke-width="3"/>
      <path d="M310 54 V268 M276 144 H344 M276 204 H344" stroke="#2c1910" stroke-width="2.4"/>
      <!-- Warm window sheen diagonal highlights -->
      <polygon points="22,120 44,98 44,126 22,148" fill="#fff3c4" fill-opacity="0.28"/>
      <polygon points="282,120 304,98 304,126 282,148" fill="#fff3c4" fill-opacity="0.28"/>
      <!-- Warm Edison filament pendant lamps & downward light cones -->
      <polygon points="64,62 12,300 120,300" fill="url(#cfBeam)"/>
      <polygon points="296,62 240,300 348,300" fill="url(#cfBeam)"/>
      <g transform="translate(64, 0)">
        <line x1="0" y1="0" x2="0" y2="54" stroke="#180f0a" stroke-width="2"/>
        <circle cx="0" cy="64" r="30" fill="url(#cfLampGlow)"/>
        <path d="M-12 56 Q0 46 12 56 Z" fill="#2e2119" stroke="#d4a04a" stroke-width="1"/>
        <ellipse cx="0" cy="61" rx="4.6" ry="6.2" fill="#fff4bd" stroke="#f0a838" stroke-width="1"/>
      </g>
      <g transform="translate(296, 0)">
        <line x1="0" y1="0" x2="0" y2="54" stroke="#180f0a" stroke-width="2"/>
        <circle cx="0" cy="64" r="30" fill="url(#cfLampGlow)"/>
        <path d="M-12 56 Q0 46 12 56 Z" fill="#2e2119" stroke="#d4a04a" stroke-width="1"/>
        <ellipse cx="0" cy="61" rx="4.6" ry="6.2" fill="#fff4bd" stroke="#f0a838" stroke-width="1"/>
      </g>
      <!-- Wainscot wooden café dado rail -->
      <rect x="0" y="268" width="360" height="92" fill="#26170e"/>
      <line x1="0" y1="268" x2="360" y2="268" stroke="#c89a56" stroke-opacity="0.45" stroke-width="2"/>
      <!-- Hanging café potted plant silhouettes on window corners -->
      <g fill="#2e5e3d" stroke="#183320" stroke-width="0.8">
        <circle cx="24" cy="258" r="10"/><circle cx="36" cy="260" r="8"/>
        <circle cx="336" cy="258" r="10"/><circle cx="324" cy="260" r="8"/>
      </g>
      <rect x="18" y="262" width="20" height="10" rx="2" fill="#9c5a38" stroke="#4a2816" stroke-width="0.9"/>
      <rect x="322" y="262" width="20" height="10" rx="2" fill="#9c5a38" stroke="#4a2816" stroke-width="0.9"/>
    </svg>`;
  }

  return '';
}

function getOrientalPropsMarkup() {
  return `
    <!-- Carved bamboo brush holder on left -->
    <g transform="translate(26, 22)">
      <ellipse cx="22" cy="48" rx="19" ry="5" fill="rgba(0,0,0,0.42)"/>
      <line x1="15" y1="24" x2="11" y2="2" stroke="#5a3822" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="10.5" cy="1" rx="2.4" ry="4" fill="#f7f2e4"/>
      <line x1="22" y1="24" x2="23" y2="0" stroke="#7d4a28" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="23.2" cy="-1" rx="2.6" ry="4.5" fill="#1e1a18"/>
      <line x1="29" y1="24" x2="34" y2="5" stroke="#473021" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="8" y="20" width="28" height="28" rx="4" fill="#633820" stroke="#241108" stroke-width="1.4"/>
      <rect x="8" y="22" width="28" height="4" fill="#e6bf5a"/>
      <circle cx="22" cy="36" r="5" fill="none" stroke="#f0d07a" stroke-width="1.3"/>
      <line x1="11" y1="26" x2="11" y2="44" stroke="rgba(255,235,190,0.3)" stroke-width="1.2"/>
    </g>
    <!-- Green jade Bi disc pendant with crimson silk tassel on right -->
    <g transform="translate(284, 34)">
      <ellipse cx="22" cy="36" rx="20" ry="5" fill="rgba(0,0,0,0.36)"/>
      <circle cx="22" cy="24" r="12" fill="#46ad8e" stroke="#184738" stroke-width="1.4"/>
      <circle cx="22" cy="24" r="4.2" fill="#20140d" fill-opacity="0.72"/>
      <path d="M15 18 A9 9 0 0 1 25 14" fill="none" stroke="#c7ffeb" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M32 28 Q42 32 48 30" stroke="#e0313b" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="34" cy="29" r="2.5" fill="#f7d574" stroke="#855a14" stroke-width="0.6"/>
    </g>
    <!-- Warm celadon teacup beside brush holder -->
    <g transform="translate(76, 44)">
      <ellipse cx="10" cy="24" rx="12" ry="4" fill="rgba(0,0,0,0.34)"/>
      <path d="M1 12 H19 Q18 24 10 24 Q2 24 1 12 Z" fill="#88c2ae" stroke="#244a3e" stroke-width="1.2"/>
      <path d="M4 14 Q3 20 8 22" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>
      <path d="M6 8 Q5 3 7 0 M12 8 Q11 2 14 -1" stroke="rgba(255,255,255,0.65)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    </g>`;
}

function getWesternPropsMarkup() {
  return `
    <!-- Brass antique candlestick with warm flickering flame on left -->
    <g transform="translate(26, 14)">
      <ellipse cx="20" cy="56" rx="16" ry="4.5" fill="rgba(0,0,0,0.42)"/>
      <rect x="10" y="50" width="20" height="6" rx="3" fill="#d4a442" stroke="#4f350d" stroke-width="1.2"/>
      <rect x="17" y="34" width="6" height="18" fill="#ebd06e" stroke="#4f350d" stroke-width="1.1"/>
      <rect x="15" y="18" width="10" height="18" rx="2" fill="#fcf6e4" stroke="#7d6c4f" stroke-width="1"/>
      <circle cx="20" cy="11" r="14" fill="#ffdf73" fill-opacity="0.34"/>
      <path d="M20 3 Q24.5 9.5 20 16 Q15.5 9.5 20 3 Z" fill="#ffbc33"/>
      <path d="M20 7.5 Q22 11.5 20 15 Q18 11.5 20 7.5 Z" fill="#fff9db"/>
    </g>
    <!-- Antique brass hourglass beside candlestick on left -->
    <g transform="translate(64, 32)">
      <ellipse cx="11" cy="36" rx="10" ry="3.2" fill="rgba(0,0,0,0.34)"/>
      <rect x="3" y="8" width="16" height="3" rx="1.5" fill="#d4a442" stroke="#52370e" stroke-width="0.8"/>
      <rect x="3" y="33" width="16" height="3" rx="1.5" fill="#d4a442" stroke="#52370e" stroke-width="0.8"/>
      <path d="M5 11 L17 11 L11 22 L17 33 L5 33 L11 22 Z" fill="#ebf6ff" fill-opacity="0.62" stroke="#856321" stroke-width="1"/>
      <path d="M8 29 L14 29 L11 24 Z" fill="#f7cf63"/>
    </g>
    <!-- Crystal inkwell & feather quill on right -->
    <g transform="translate(284, 20)">
      <ellipse cx="24" cy="48" rx="18" ry="5" fill="rgba(0,0,0,0.38)"/>
      <path d="M26 30 Q36 12 46 2 Q38 18 32 32 Z" fill="#fcf8ef" stroke="#5e5140" stroke-width="1"/>
      <line x1="25" y1="34" x2="43" y2="5" stroke="#8a7456" stroke-width="1.4"/>
      <rect x="10" y="32" width="20" height="16" rx="4" fill="#253e63" stroke="#e3bc4b" stroke-width="1.3"/>
      <rect x="12" y="35" width="4" height="10" rx="1" fill="rgba(255,255,255,0.22)"/>
      <rect x="15" y="28" width="10" height="5" rx="1.5" fill="#e3bc4b"/>
    </g>`;
}

export function getStagePropsMarkup(id) {
  if (id === 'oriental_desk') return `${OPEN_PROPS}${getOrientalPropsMarkup()}</svg>`;
  if (id === 'western_desk') return `${OPEN_PROPS}${getWesternPropsMarkup()}</svg>`;
  if (id === 'both') {
    return `${OPEN_PROPS}
      <!-- Oriental brush holder & jade pendant on left -->
      <g transform="translate(20, 22)">
        <ellipse cx="22" cy="48" rx="19" ry="5" fill="rgba(0,0,0,0.42)"/>
        <line x1="15" y1="24" x2="11" y2="2" stroke="#5a3822" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="10.5" cy="1" rx="2.4" ry="4" fill="#f7f2e4"/>
        <line x1="22" y1="24" x2="23" y2="0" stroke="#7d4a28" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="23.2" cy="-1" rx="2.6" ry="4.5" fill="#1e1a18"/>
        <rect x="8" y="20" width="28" height="28" rx="4" fill="#633820" stroke="#241108" stroke-width="1.4"/>
        <rect x="8" y="22" width="28" height="4" fill="#e6bf5a"/>
      </g>
      <g transform="translate(64, 40)">
        <circle cx="14" cy="18" r="10" fill="#46ad8e" stroke="#184738" stroke-width="1.3"/>
        <circle cx="14" cy="18" r="3.4" fill="#20140d" fill-opacity="0.7"/>
        <path d="M22 22 Q29 25 34 24" stroke="#e0313b" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
      <!-- Western candlestick & crystal inkwell on right -->
      <g transform="translate(296, 14)">
        <ellipse cx="20" cy="56" rx="16" ry="4.5" fill="rgba(0,0,0,0.42)"/>
        <rect x="10" y="50" width="20" height="6" rx="3" fill="#d4a442" stroke="#4f350d" stroke-width="1.2"/>
        <rect x="17" y="34" width="6" height="18" fill="#ebd06e" stroke="#4f350d" stroke-width="1.1"/>
        <rect x="15" y="18" width="10" height="18" rx="2" fill="#fcf6e4" stroke="#7d6c4f" stroke-width="1"/>
        <circle cx="20" cy="11" r="14" fill="#ffdf73" fill-opacity="0.34"/>
        <path d="M20 3 Q24.5 9.5 20 16 Q15.5 9.5 20 3 Z" fill="#ffbc33"/>
      </g>
      <g transform="translate(262, 28)">
        <path d="M18 22 Q26 8 34 0 Q28 14 22 24 Z" fill="#fcf8ef" stroke="#5e5140" stroke-width="1"/>
        <rect x="6" y="24" width="16" height="14" rx="3" fill="#253e63" stroke="#e3bc4b" stroke-width="1.2"/>
      </g>
    </svg>`;
  }
  return '';
}

export function renderStageDecor(backdropEl, propsEl, backdropId, propsId) {
  parseSvgInto(backdropEl, getStageBackdropMarkup(backdropId));
  parseSvgInto(propsEl, getStagePropsMarkup(propsId));
}
