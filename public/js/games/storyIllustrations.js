/**
 * Bespoke Cute Storybook SVG Illustrations for all 24 English Story Theater stories.
 * Renders crisp, colorful, kid-friendly vector scenes with zero external image dependencies!
 */

function svgWrap(bgTop, bgBot, innerSvg, title = "") {
  return `
    <svg class="est-illus-svg" viewBox="0 0 360 150" role="img" aria-label="${title.replace(/"/g, "&quot;")}">
      <defs>
        <linearGradient id="sky-${bgTop.slice(1)}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bgTop}" />
          <stop offset="100%" stop-color="${bgBot}" />
        </linearGradient>
      </defs>
      <rect width="360" height="150" rx="18" fill="url(#sky-${bgTop.slice(1)})" />
      ${innerSvg}
    </svg>
  `;
}

const sun = (cx = 305, cy = 32, r = 18) =>
  `<g class="est-svg-float">
    <circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="#fde047" opacity="0.35" />
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#facc15" />
    <circle cx="${cx - 5}" cy="${cy - 2}" r="2" fill="#92400e" />
    <circle cx="${cx + 5}" cy="${cy - 2}" r="2" fill="#92400e" />
    <path d="M${cx - 4} ${cy + 4} Q${cx} ${cy + 8} ${cx + 4} ${cy + 4}" stroke="#92400e" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>`;

const cloud = (cx, cy, s = 1) =>
  `<g transform="translate(${cx},${cy}) scale(${s})" opacity="0.92">
    <circle cx="0" cy="6" r="12" fill="#ffffff" />
    <circle cx="14" cy="2" r="15" fill="#ffffff" />
    <circle cx="30" cy="6" r="12" fill="#ffffff" />
    <rect x="0" y="6" width="30" height="12" rx="6" fill="#ffffff" />
  </g>`;

const grass = (y = 112, c1 = "#86efac", c2 = "#4ade80") =>
  `<path d="M0 ${y} Q90 ${y - 12} 180 ${y} T360 ${y} L360 150 L0 150 Z" fill="${c1}" />
   <path d="M0 ${y + 14} Q120 ${y + 4} 240 ${y + 14} T360 ${y + 10} L360 150 L0 150 Z" fill="${c2}" />`;

const STORY_SCENES = {
  "Mimi the Hungry Cat": () =>
    svgWrap("#fef3c7", "#fde68a", `
      <rect x="0" y="108" width="360" height="42" fill="#fca5a5" opacity="0.35"/>
      ${sun(54, 34, 16)}
      <!-- White Cat Mimi -->
      <g transform="translate(110, 42)">
        <polygon points="18,18 28,2 38,20" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <polygon points="56,20 66,2 76,18" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <polygon points="22,16 28,7 34,17" fill="#fbcfe8"/>
        <polygon points="60,17 66,7 72,16" fill="#fbcfe8"/>
        <ellipse cx="47" cy="64" rx="28" ry="24" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="47" cy="34" r="24" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="38" cy="31" r="3.2" fill="#1e293b"/>
        <circle cx="56" cy="31" r="3.2" fill="#1e293b"/>
        <polygon points="44,37 50,37 47,41" fill="#f472b6"/>
        <path d="M41 43 Q47 48 53 43" stroke="#475569" stroke-width="2" fill="none" stroke-linecap="round"/>
        <line x1="16" y1="34" x2="28" y2="36" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="16" y1="41" x2="28" y2="40" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="66" y1="36" x2="78" y2="34" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="66" y1="40" x2="78" y2="41" stroke="#94a3b8" stroke-width="1.5"/>
      </g>
      <!-- Bowl & Fish -->
      <g transform="translate(215, 88)" class="est-svg-bob">
        <ellipse cx="32" cy="14" rx="22" ry="9" fill="#38bdf8"/>
        <polygon points="50,14 64,6 64,22" fill="#0284c7"/>
        <circle cx="24" cy="12" r="2" fill="#ffffff"/>
        <path d="M4 22 L60 22 L52 44 L12 44 Z" fill="#f97316" stroke="#c2410c" stroke-width="2"/>
      </g>
    `, "Mimi the Hungry Cat"),

  "Ben's Red Apple": () =>
    svgWrap("#e0f2fe", "#bae6fd", `
      ${cloud(30, 18, 0.9)}
      ${sun(310, 30, 15)}
      ${grass(105)}
      <!-- Picnic blanket -->
      <rect x="85" y="102" width="190" height="36" rx="10" fill="#fef08a" stroke="#f59e0b" stroke-width="2"/>
      <!-- Whole Red Apple -->
      <g transform="translate(115, 42)" class="est-svg-bob">
        <path d="M32 14 Q36 2 44 6" stroke="#78350f" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="44" cy="12" rx="10" ry="5" transform="rotate(-25 44 12)" fill="#22c55e"/>
        <path d="M32 18 C12 12, 4 36, 14 54 C20 64, 28 64, 32 60 C36 64, 44 64, 50 54 C60 36, 52 12, 32 18 Z" fill="#ef4444"/>
        <ellipse cx="22" cy="30" rx="4" ry="8" transform="rotate(-20 22 30)" fill="#fca5a5" opacity="0.65"/>
        <circle cx="25" cy="38" r="2.3" fill="#450a0a"/>
        <circle cx="39" cy="38" r="2.3" fill="#450a0a"/>
        <path d="M28 45 Q32 49 36 45" stroke="#450a0a" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
      <!-- Half Apple -->
      <g transform="translate(205, 58)">
        <path d="M24 8 C6 8, 4 46, 24 46 Z" fill="#ef4444"/>
        <path d="M24 12 C12 12, 10 42, 24 42 Z" fill="#fef9c3"/>
        <circle cx="20" cy="27" r="1.8" fill="#78350f"/>
      </g>
      <text x="176" y="42" font-size="18">✨💧</text>
    `, "Ben's Red Apple"),

  "Sunny Day at School": () =>
    svgWrap("#bae6fd", "#e0f2fe", `
      ${sun(62, 34, 18)}
      ${cloud(240, 20, 1)}
      ${grass(114)}
      <!-- School Building -->
      <g transform="translate(115, 38)">
        <rect x="20" y="34" width="110" height="58" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        <polygon points="10,36 75,8 140,36" fill="#ef4444" stroke="#b91c1c" stroke-width="2.5"/>
        <circle cx="75" cy="24" r="9" fill="#ffffff" stroke="#b91c1c" stroke-width="2"/>
        <line x1="75" y1="24" x2="75" y2="18" stroke="#1e293b" stroke-width="2"/>
        <line x1="75" y1="24" x2="80" y2="24" stroke="#1e293b" stroke-width="2"/>
        <rect x="34" y="48" width="20" height="18" rx="3" fill="#7dd3fc" stroke="#0284c7" stroke-width="2"/>
        <rect x="96" y="48" width="20" height="18" rx="3" fill="#7dd3fc" stroke="#0284c7" stroke-width="2"/>
        <rect x="64" y="54" width="22" height="38" rx="4" fill="#b45309"/>
      </g>
      <text x="58" y="122" font-size="28">🎒</text>
      <text x="275" y="122" font-size="28">🚌</text>
    `, "Sunny Day at School"),

  "Bobo the Happy Puppy": () =>
    svgWrap("#dcfce7", "#bbf7d0", `
      ${sun(305, 30, 16)}
      ${cloud(45, 22, 0.9)}
      ${grass(108, "#4ade80", "#22c55e")}
      <!-- Happy Puppy -->
      <g transform="translate(115, 42)" class="est-svg-bob">
        <ellipse cx="52" cy="58" rx="28" ry="20" fill="#d97706"/>
        <ellipse cx="26" cy="40" rx="10" ry="18" transform="rotate(20 26 40)" fill="#92400e"/>
        <ellipse cx="78" cy="40" rx="10" ry="18" transform="rotate(-20 78 40)" fill="#92400e"/>
        <circle cx="52" cy="34" r="24" fill="#f59e0b"/>
        <ellipse cx="52" cy="41" rx="12" ry="9" fill="#fef3c7"/>
        <circle cx="42" cy="29" r="3.2" fill="#1e293b"/>
        <circle cx="62" cy="29" r="3.2" fill="#1e293b"/>
        <ellipse cx="52" cy="38" rx="4.5" ry="3" fill="#1e293b"/>
        <path d="M47 44 Q52 49 57 44" stroke="#78350f" stroke-width="2" fill="none"/>
      </g>
      <!-- Red Ball & Bone -->
      <circle cx="248" cy="110" r="16" fill="#ef4444" stroke="#b91c1c" stroke-width="2"/>
      <path d="M235 102 Q248 112 261 102" stroke="#ffffff" stroke-width="2.5" fill="none"/>
      <text x="64" y="122" font-size="24">🦴</text>
    `, "Bobo the Happy Puppy"),

  "Five Little Ducks": () =>
    svgWrap("#e0f2fe", "#7dd3fc", `
      ${sun(54, 30, 16)}
      ${cloud(220, 18, 0.9)}
      <path d="M0 95 Q90 88 180 95 T360 95 L360 150 L0 150 Z" fill="#38bdf8"/>
      <path d="M0 112 Q90 105 180 112 T360 112 L360 150 L0 150 Z" fill="#0284c7" opacity="0.45"/>
      <g class="est-svg-bob">
        <text x="48" y="106" font-size="38">🦆</text>
        <text x="115" y="112" font-size="24">🐥</text>
        <text x="155" y="115" font-size="24">🐥</text>
        <text x="195" y="111" font-size="24">🐥</text>
        <text x="235" y="116" font-size="24">🐥</text>
        <text x="275" y="112" font-size="24">🐥</text>
      </g>
    `, "Five Little Ducks"),

  "Mia Paints a Rainbow": () =>
    svgWrap("#eff6ff", "#dbeafe", `
      <!-- 7-color Rainbow -->
      <path d="M60 120 A120 96 0 0 1 300 120" fill="none" stroke="#ef4444" stroke-width="9" stroke-linecap="round"/>
      <path d="M69 120 A111 87 0 0 1 291 120" fill="none" stroke="#f97316" stroke-width="9" stroke-linecap="round"/>
      <path d="M78 120 A102 78 0 0 1 282 120" fill="none" stroke="#facc15" stroke-width="9" stroke-linecap="round"/>
      <path d="M87 120 A93 69 0 0 1 273 120" fill="none" stroke="#22c55e" stroke-width="9" stroke-linecap="round"/>
      <path d="M96 120 A84 60 0 0 1 264 120" fill="none" stroke="#3b82f6" stroke-width="9" stroke-linecap="round"/>
      <path d="M105 120 A75 51 0 0 1 255 120" fill="none" stroke="#a855f7" stroke-width="9" stroke-linecap="round"/>
      ${cloud(38, 98, 1.1)}
      ${cloud(264, 98, 1.1)}
      <text x="158" y="132" font-size="34">🎨</text>
    `, "Mia Paints a Rainbow"),

  "Yummy Breakfast Time": () =>
    svgWrap("#fff7ed", "#ffedd5", `
      <rect x="0" y="102" width="360" height="48" fill="#fdba74" opacity="0.55"/>
      <!-- Plate & Pancakes -->
      <ellipse cx="180" cy="112" rx="74" ry="20" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <g class="est-svg-bob">
        <ellipse cx="180" cy="102" rx="44" ry="12" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>
        <ellipse cx="180" cy="90" rx="42" ry="11" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>
        <ellipse cx="180" cy="78" rx="40" ry="10" fill="#fcd34d" stroke="#b45309" stroke-width="2"/>
        <rect x="170" y="69" width="20" height="8" rx="3" fill="#fef08a" stroke="#eab308" stroke-width="1.5"/>
      </g>
      <text x="64" y="114" font-size="34">🥛</text>
      <text x="268" y="114" font-size="34">🍳</text>
      <text x="165" y="42" font-size="22">🥞✨</text>
    `, "Yummy Breakfast Time"),

  "The Little Seed": () =>
    svgWrap("#e0f2fe", "#fef9c3", `
      ${sun(296, 32, 18)}
      ${cloud(42, 20, 0.9)}
      <!-- Rich soil -->
      <path d="M0 105 Q180 95 360 105 L360 150 L0 150 Z" fill="#92400e"/>
      <!-- Cute Sprout -->
      <g class="est-svg-bob">
        <path d="M180 112 Q180 70 180 54" stroke="#16a34a" stroke-width="7" stroke-linecap="round" fill="none"/>
        <ellipse cx="158" cy="64" rx="22" ry="11" transform="rotate(-25 158 64)" fill="#4ade80" stroke="#15803d" stroke-width="2"/>
        <ellipse cx="202" cy="58" rx="22" ry="11" transform="rotate(25 202 58)" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
      </g>
      <text x="115" y="54" font-size="22">💧</text>
      <text x="235" y="68" font-size="22">💧</text>
    `, "The Little Seed"),

  "Rainy Day Umbrella": () =>
    svgWrap("#cbd5e1", "#93c5fd", `
      ${cloud(56, 16, 1.1)}
      ${cloud(210, 14, 1.1)}
      <path d="M75 56 L68 74 M120 58 L113 76 M240 55 L233 73 M286 58 L279 76" stroke="#eff6ff" stroke-width="3" stroke-linecap="round"/>
      ${grass(114, "#60a5fa", "#3b82f6")}
      <!-- Umbrella -->
      <g transform="translate(132, 34)" class="est-svg-bob">
        <path d="M48 40 L48 84 Q48 94 38 94 Q32 94 32 88" stroke="#78350f" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path d="M4 46 A44 38 0 0 1 92 46 Z" fill="#f43f5e" stroke="#be123c" stroke-width="2.5"/>
        <path d="M26 46 A22 38 0 0 1 70 46 Z" fill="#facc15"/>
      </g>
      <text x="64" y="132" font-size="24">💦</text>
      <text x="260" y="132" font-size="24">🐸</text>
    `, "Rainy Day Umbrella"),

  "Grandma's Birthday Cake": () =>
    svgWrap("#fdf2f8", "#fbcfe8", `
      <!-- Party Bunting -->
      <path d="M0 14 Q90 32 180 14 T360 14" stroke="#ec4899" stroke-width="2.5" fill="none"/>
      <polygon points="40,20 56,22 48,36" fill="#facc15"/>
      <polygon points="105,22 121,21 113,36" fill="#38bdf8"/>
      <polygon points="240,22 256,20 248,36" fill="#4ade80"/>
      <polygon points="300,20 316,18 308,34" fill="#a855f7"/>
      <!-- Cake -->
      <g transform="translate(126, 48)" class="est-svg-bob">
        <rect x="20" y="54" width="68" height="32" rx="8" fill="#f472b6" stroke="#db2777" stroke-width="2"/>
        <rect x="30" y="28" width="48" height="28" rx="7" fill="#fbcfe8" stroke="#db2777" stroke-width="2"/>
        <rect x="44" y="12" width="5" height="16" fill="#38bdf8"/>
        <rect x="59" y="12" width="5" height="16" fill="#4ade80"/>
        <circle cx="46.5" cy="9" r="4" fill="#facc15"/>
        <circle cx="61.5" cy="9" r="4" fill="#facc15"/>
      </g>
      <text x="58" y="126" font-size="30">🎁</text>
      <text x="266" y="126" font-size="30">🎈</text>
    `, "Grandma's Birthday Cake"),

  "Fun at the Playground": () =>
    svgWrap("#bae6fd", "#e0f2fe", `
      ${sun(54, 30, 16)}
      ${cloud(230, 18, 1)}
      ${grass(112, "#86efac", "#4ade80")}
      <!-- Slide -->
      <line x1="88" y1="54" x2="88" y2="118" stroke="#0284c7" stroke-width="6" stroke-linecap="round"/>
      <path d="M88 54 Q115 54 135 90 Q148 112 168 116" stroke="#f59e0b" stroke-width="10" fill="none" stroke-linecap="round"/>
      <!-- Swing -->
      <line x1="210" y1="44" x2="295" y2="44" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
      <line x1="215" y1="44" x2="205" y2="118" stroke="#ef4444" stroke-width="5"/>
      <line x1="290" y1="44" x2="300" y2="118" stroke="#ef4444" stroke-width="5"/>
      <line x1="238" y1="44" x2="238" y2="96" stroke="#475569" stroke-width="2.5"/>
      <line x1="266" y1="44" x2="266" y2="96" stroke="#475569" stroke-width="2.5"/>
      <rect x="230" y="96" width="44" height="7" rx="3" fill="#3b82f6"/>
    `, "Fun at the Playground"),

  "Shopping at the Supermarket": () =>
    svgWrap("#ecfdf5", "#d1fae5", `
      <rect x="0" y="108" width="360" height="42" fill="#a7f3d0"/>
      <!-- Shelf -->
      <rect x="44" y="24" width="110" height="84" rx="8" fill="#ffffff" stroke="#10b981" stroke-width="2.5"/>
      <line x1="44" y1="54" x2="154" y2="54" stroke="#10b981" stroke-width="2.5"/>
      <line x1="44" y1="82" x2="154" y2="82" stroke="#10b981" stroke-width="2.5"/>
      <text x="54" y="48" font-size="20">🍎🍌🍊</text>
      <text x="54" y="76" font-size="20">🥛🍞🧀</text>
      <!-- Shopping Trolley -->
      <g transform="translate(200, 48)" class="est-svg-bob">
        <path d="M0 6 L16 6 L28 48 L88 48 L98 16 L20 16" fill="#fef3c7" stroke="#ef4444" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="36" cy="60" r="8" fill="#334155"/>
        <circle cx="80" cy="60" r="8" fill="#334155"/>
        <text x="34" y="38" font-size="22">🥦🍓</text>
      </g>
    `, "Shopping at the Supermarket"),

  "Mid-Autumn Lantern Night": () =>
    svgWrap("#1e1b4b", "#312e81", `
      <circle cx="60" cy="24" r="2" fill="#fef08a"/><circle cx="120" cy="40" r="2" fill="#fef08a"/>
      <circle cx="290" cy="26" r="2.5" fill="#fef08a"/><circle cx="325" cy="54" r="2" fill="#fef08a"/>
      <!-- Full Moon -->
      <circle cx="180" cy="54" r="32" fill="#fef08a"/>
      <circle cx="180" cy="54" r="40" fill="#fde047" opacity="0.22"/>
      <!-- Lanterns -->
      <g class="est-svg-bob">
        <line x1="88" y1="0" x2="88" y2="48" stroke="#fbbf24" stroke-width="2"/>
        <ellipse cx="88" cy="68" rx="22" ry="20" fill="#ef4444" stroke="#fbbf24" stroke-width="2.5"/>
        <line x1="88" y1="88" x2="88" y2="106" stroke="#fbbf24" stroke-width="3"/>
        <line x1="272" y1="0" x2="272" y2="54" stroke="#fbbf24" stroke-width="2"/>
        <ellipse cx="272" cy="74" rx="20" ry="18" fill="#f97316" stroke="#fef08a" stroke-width="2.5"/>
      </g>
      <text x="164" y="132" font-size="28">🥮🐇</text>
    `, "Mid-Autumn Lantern Night"),

  "The Library Adventure": () =>
    svgWrap("#fef3c7", "#fde68a", `
      <rect x="34" y="20" width="90" height="110" rx="8" fill="#92400e"/>
      <rect x="44" y="30" width="14" height="32" rx="2" fill="#ef4444"/>
      <rect x="62" y="30" width="14" height="32" rx="2" fill="#3b82f6"/>
      <rect x="80" y="30" width="14" height="32" rx="2" fill="#10b981"/>
      <rect x="98" y="30" width="14" height="32" rx="2" fill="#f59e0b"/>
      <rect x="44" y="76" width="18" height="36" rx="2" fill="#a855f7"/>
      <rect x="66" y="76" width="18" height="36" rx="2" fill="#ec4899"/>
      <rect x="88" y="76" width="18" height="36" rx="2" fill="#14b8a6"/>
      <!-- Open Magic Book -->
      <g transform="translate(175, 58)" class="est-svg-bob">
        <path d="M10 18 Q40 4 70 18 L70 68 Q40 54 10 68 Z" fill="#ffffff" stroke="#d97706" stroke-width="2.5"/>
        <path d="M130 18 Q100 4 70 18 L70 68 Q100 54 130 68 Z" fill="#ffffff" stroke="#d97706" stroke-width="2.5"/>
        <text x="50" y="0" font-size="24">✨📖✨</text>
      </g>
    `, "The Library Adventure"),

  "A Trip to the Zoo": () =>
    svgWrap("#fef9c3", "#dcfce7", `
      ${sun(305, 30, 16)}
      ${grass(108)}
      <line x1="30" y1="114" x2="330" y2="114" stroke="#b45309" stroke-width="5"/>
      <line x1="70" y1="96" x2="70" y2="132" stroke="#b45309" stroke-width="6"/>
      <line x1="150" y1="96" x2="150" y2="132" stroke="#b45309" stroke-width="6"/>
      <line x1="230" y1="96" x2="230" y2="132" stroke="#b45309" stroke-width="6"/>
      <line x1="300" y1="96" x2="300" y2="132" stroke="#b45309" stroke-width="6"/>
      <g class="est-svg-bob">
        <text x="64" y="100" font-size="52">🦒</text>
        <text x="166" y="102" font-size="48">🐘</text>
        <text x="255" y="104" font-size="42">🦓</text>
      </g>
    `, "A Trip to the Zoo"),

  "Kite Flying on the Hill": () =>
    svgWrap("#bae6fd", "#e0f2fe", `
      ${cloud(45, 22, 1)}
      ${cloud(245, 32, 0.9)}
      ${grass(100, "#4ade80", "#16a34a")}
      <!-- Flying Kite -->
      <g transform="translate(155, 18)" class="est-svg-float">
        <polygon points="34,0 64,28 34,64 4,28" fill="#f43f5e" stroke="#ffffff" stroke-width="2.5"/>
        <polygon points="34,0 64,28 34,28" fill="#facc15"/>
        <polygon points="34,28 4,28 34,64" fill="#38bdf8"/>
        <path d="M34 64 Q44 82 26 98 Q18 108 32 118" stroke="#64748b" stroke-width="2" fill="none" stroke-dasharray="4 3"/>
      </g>
      <text x="86" y="128" font-size="28">🧒</text>
    `, "Kite Flying on the Hill"),

  "A Ride on the Star Ferry": () =>
    svgWrap("#bae6fd", "#7dd3fc", `
      ${sun(54, 28, 15)}
      <!-- HK Skyline Silhouette -->
      <rect x="30" y="54" width="22" height="48" fill="#94a3b8" opacity="0.55"/>
      <rect x="58" y="38" width="26" height="64" fill="#64748b" opacity="0.55"/>
      <polygon points="94,102 106,32 118,102" fill="#475569" opacity="0.55"/>
      <rect x="260" y="46" width="24" height="56" fill="#64748b" opacity="0.55"/>
      <!-- Victoria Harbour Waves -->
      <path d="M0 100 Q45 92 90 100 T180 100 T270 100 T360 100 L360 150 L0 150 Z" fill="#0284c7"/>
      <!-- Green & White Star Ferry -->
      <g transform="translate(122, 66)" class="est-svg-bob">
        <path d="M6 28 L110 28 L100 44 L16 44 Z" fill="#15803d"/>
        <rect x="20" y="12" width="76" height="16" rx="4" fill="#ffffff" stroke="#15803d" stroke-width="2"/>
        <rect x="46" y="2" width="24" height="10" rx="2" fill="#16a34a"/>
        <circle cx="34" cy="20" r="3" fill="#38bdf8"/><circle cx="50" cy="20" r="3" fill="#38bdf8"/>
        <circle cx="66" cy="20" r="3" fill="#38bdf8"/><circle cx="82" cy="20" r="3" fill="#38bdf8"/>
      </g>
    `, "A Ride on the Star Ferry"),

  "The Three Recycling Heroes": () =>
    svgWrap("#ecfdf5", "#d1fae5", `
      ${sun(305, 28, 15)}
      ${grass(114, "#86efac", "#4ade80")}
      <!-- 3 HK Recycling Bins -->
      <g transform="translate(68, 48)">
        <rect x="0" y="12" width="56" height="66" rx="8" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2.5"/>
        <rect x="-4" y="4" width="64" height="12" rx="4" fill="#2563eb"/>
        <text x="28" y="44" text-anchor="middle" font-size="18" fill="#ffffff" font-weight="900">♻️</text>
        <text x="28" y="64" text-anchor="middle" font-size="11" fill="#ffffff" font-weight="900">藍廢紙</text>
      </g>
      <g transform="translate(152, 48)" class="est-svg-bob">
        <rect x="0" y="12" width="56" height="66" rx="8" fill="#eab308" stroke="#a16207" stroke-width="2.5"/>
        <rect x="-4" y="4" width="64" height="12" rx="4" fill="#ca8a04"/>
        <text x="28" y="44" text-anchor="middle" font-size="18" fill="#ffffff" font-weight="900">♻️</text>
        <text x="28" y="64" text-anchor="middle" font-size="11" fill="#ffffff" font-weight="900">黃鋁罐</text>
      </g>
      <g transform="translate(236, 48)">
        <rect x="0" y="12" width="56" height="66" rx="8" fill="#d97706" stroke="#92400e" stroke-width="2.5"/>
        <rect x="-4" y="4" width="64" height="12" rx="4" fill="#b45309"/>
        <text x="28" y="44" text-anchor="middle" font-size="18" fill="#ffffff" font-weight="900">♻️</text>
        <text x="28" y="64" text-anchor="middle" font-size="11" fill="#ffffff" font-weight="900">啡膠樽</text>
      </g>
    `, "The Three Recycling Heroes"),

  "The Lost Pencil Case": () =>
    svgWrap("#eef2ff", "#e0e7ff", `
      <rect x="0" y="106" width="360" height="44" fill="#fde68a"/>
      <g transform="translate(105, 44)" class="est-svg-bob">
        <rect x="0" y="18" width="150" height="58" rx="16" fill="#6366f1" stroke="#4338ca" stroke-width="3"/>
        <line x1="8" y1="28" x2="142" y2="28" stroke="#fbbf24" stroke-width="3" stroke-dasharray="5 3"/>
        <text x="24" y="60" font-size="22">⭐</text>
        <text x="64" y="60" font-size="22">⭐</text>
        <text x="104" y="60" font-size="22">⭐</text>
      </g>
      <text x="48" y="108" font-size="32">✏️</text>
      <text x="275" y="108" font-size="32">📏</text>
    `, "The Lost Pencil Case"),

  "The Peak Tram Adventure": () =>
    svgWrap("#bae6fd", "#dcfce7", `
      ${sun(60, 30, 15)}
      <!-- Steep Peak Mountain -->
      <polygon points="0,150 260,36 360,150" fill="#22c55e"/>
      <polygon points="150,150 280,50 360,150" fill="#16a34a"/>
      <!-- Peak Tower Silhouette -->
      <path d="M238 42 L282 42 L274 28 L246 28 Z" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>
      <!-- Steep Track & Red Peak Tram -->
      <line x1="20" y1="142" x2="255" y2="42" stroke="#475569" stroke-width="4"/>
      <g transform="translate(120, 72) rotate(-23)" class="est-svg-bob">
        <rect x="0" y="0" width="68" height="28" rx="6" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>
        <rect x="8" y="6" width="12" height="10" rx="2" fill="#fef08a"/>
        <rect x="26" y="6" width="12" height="10" rx="2" fill="#fef08a"/>
        <rect x="44" y="6" width="12" height="10" rx="2" fill="#fef08a"/>
      </g>
    `, "The Peak Tram Adventure"),

  "Dr. Panda's Healthy Plate": () =>
    svgWrap("#ecfdf5", "#fef9c3", `
      <!-- Healthy Plate -->
      <circle cx="220" cy="78" r="56" fill="#ffffff" stroke="#10b981" stroke-width="4"/>
      <line x1="220" y1="24" x2="220" y2="132" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="220" y1="78" x2="274" y2="78" stroke="#cbd5e1" stroke-width="2"/>
      <text x="176" y="72" font-size="26">🥦</text>
      <text x="178" y="106" font-size="24">🥕</text>
      <text x="228" y="68" font-size="24">🍚</text>
      <text x="228" y="106" font-size="24">🐟</text>
      <g class="est-svg-bob">
        <text x="64" y="96" font-size="56">🐼</text>
        <text x="112" y="54" font-size="24">🩺</text>
      </g>
    `, "Dr. Panda's Healthy Plate"),

  "The Clever Little Ant": () =>
    svgWrap("#fef9c3", "#dcfce7", `
      ${sun(296, 30, 16)}
      ${grass(108)}
      <path d="M230 120 Q275 68 320 120 Z" fill="#b45309"/>
      <g class="est-svg-bob">
        <text x="116" y="108" font-size="44">🐜</text>
        <text x="136" y="68" font-size="30">🍂</text>
      </g>
    `, "The Clever Little Ant"),

  "The Magic Magnet Experiment": () =>
    svgWrap("#f5f3ff", "#ede9fe", `
      <rect x="0" y="110" width="360" height="40" fill="#ddd6fe"/>
      <!-- Horseshoe Magnet -->
      <g transform="translate(120, 32)" class="est-svg-bob">
        <path d="M20 60 L20 26 A28 28 0 0 1 76 26 L76 60" fill="none" stroke="#ef4444" stroke-width="18" stroke-linecap="butt"/>
        <rect x="11" y="56" width="18" height="14" fill="#cbd5e1"/>
        <rect x="67" y="56" width="18" height="14" fill="#cbd5e1"/>
      </g>
      <text x="66" y="96" font-size="26">📎</text>
      <text x="242" y="92" font-size="26">🔩</text>
      <text x="266" y="112" font-size="22">✨</text>
    `, "The Magic Magnet Experiment"),

  "The Clockmaker's Busy Morning": () =>
    svgWrap("#fffbeb", "#fef3c7", `
      ${sun(60, 32, 16)}
      <!-- Big Wall Clock -->
      <g transform="translate(132, 22)" class="est-svg-bob">
        <circle cx="48" cy="48" r="44" fill="#ffffff" stroke="#d97706" stroke-width="6"/>
        <line x1="48" y1="48" x2="48" y2="24" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
        <line x1="48" y1="48" x2="72" y2="48" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>
        <circle cx="48" cy="48" r="5" fill="#1e293b"/>
      </g>
      <text x="58" y="122" font-size="32">⚙️</text>
      <text x="268" y="122" font-size="32">🕰️</text>
    `, "The Clockmaker's Busy Morning"),
};

export function renderStoryIllustration(story) {
  const key = story && story.title_en;
  if (key && STORY_SCENES[key]) {
    return STORY_SCENES[key]();
  }
  const emoji = (story && story.emoji) || "📖";
  return svgWrap("#e0f2fe", "#fef3c7", `
    ${sun(300, 32, 16)}
    ${cloud(45, 22, 0.9)}
    ${grass(112)}
    <text x="180" y="96" text-anchor="middle" font-size="54">${emoji}</text>
  `, key || "English Story");
}
