// Persos originaux de Wishi : petits personnages vectoriels façon jeu mobile (dégradés, reflets, gros yeux).
const INK = '#2B2350';

const grad = (id, a, b, cx = 0.35, cy = 0.28) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const lin = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const eye = (x, y, r = 6) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.42}" r="${r * 0.4}" fill="#fff"/><circle cx="${x - r * 0.32}" cy="${y + r * 0.38}" r="${r * 0.17}" fill="#fff"/>`;
const eyes = (y, dx = 12, r = 6, cx = 50) => eye(cx - dx, y, r) + eye(cx + dx, y, r);
const cheeks = (y, dx = 21, cx = 50) =>
  `<ellipse cx="${cx - dx}" cy="${y}" rx="5.5" ry="3.4" fill="#FF6FA8" opacity=".45"/><ellipse cx="${cx + dx}" cy="${y}" rx="5.5" ry="3.4" fill="#FF6FA8" opacity=".45"/>`;
const smile = (y, w = 6, cx = 50) => `<path d="M${cx - w} ${y} q${w} ${w * 0.9} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const open = (y, cx = 50) => `<path d="M${cx - 5} ${y} q5 9 10 0z" fill="${INK}"/><path d="M${cx - 2.6} ${y + 3.6} q2.6 2.2 5.2 0" fill="#FF7A9C"/>`;
const gloss = (x, y, rx = 10, ry = 6, rot = -25) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45" transform="rotate(${rot} ${x} ${y})"/>`;
const ground = `<ellipse cx="50" cy="94" rx="27" ry="4.5" fill="${INK}" opacity=".12"/>`;

const DRAW = {
  cat: () => `<defs>${grad('b', '#FFD08A', '#FF8A3D')}</defs>${ground}
    <path d="M22 44 L20 12 L44 28Z M78 44 L80 12 L56 28Z" fill="url(#b)"/><path d="M25 36 L24 19 L37 28Z M75 36 L76 19 L63 28Z" fill="#FF9EC4"/>
    <ellipse cx="50" cy="58" rx="36" ry="32" fill="url(#b)"/>
    <path d="M44 30 l2 8 M50 28 v9 M56 30 l-2 8" stroke="#E8701F" stroke-width="3" stroke-linecap="round"/>
    ${gloss(32, 40)}${eyes(56)}${cheeks(66, 23)}
    <path d="M47 63 h6 l-3 3.5z" fill="#FF6FA8"/><path d="M44 69 q3 3 6 0 q3 3 6 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M12 60 h14 M13 67 l13 -3 M88 60 h-14 M87 67 l-13 -3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  slime: () => `<defs>${grad('b', '#A6FFD6', '#14B97E')}</defs>${ground}
    <path d="M50 12 C66 30 88 46 88 68 C88 86 71 93 50 93 C29 93 12 86 12 68 C12 46 34 30 50 12Z" fill="url(#b)"/>
    ${gloss(33, 46, 9, 6)}<circle cx="64" cy="40" r="3" fill="#fff" opacity=".6"/>${eyes(64, 13, 6.5)}${cheeks(75, 24)}${open(73)}`,
  ghost: () => `<defs>${grad('b', '#FFFFFF', '#CFD6FF')}</defs>${ground}
    <path d="M18 52 a32 32 0 0 1 64 0 V86 q-8 8 -16 0 q-8 -8 -16 0 q-8 8 -16 0 q-8 -8 -16 0Z" fill="url(#b)"/>
    <path d="M18 62 q-9 2 -8 -6 M82 62 q9 2 8 -6" stroke="#CFD6FF" stroke-width="6" stroke-linecap="round" fill="none"/>
    ${gloss(32, 34)}${eyes(52, 12, 6.5)}${cheeks(63, 22)}<ellipse cx="50" cy="66" rx="3.6" ry="4.6" fill="${INK}"/>`,
  bunny: () => `<defs>${grad('b', '#FFFFFF', '#DCCFFF')}</defs>${ground}
    <g transform="rotate(-10 36 26)"><ellipse cx="36" cy="26" rx="9" ry="23" fill="url(#b)"/><ellipse cx="36" cy="28" rx="4.5" ry="16" fill="#FFB3D1"/></g>
    <g transform="rotate(10 64 26)"><ellipse cx="64" cy="26" rx="9" ry="23" fill="url(#b)"/><ellipse cx="64" cy="28" rx="4.5" ry="16" fill="#FFB3D1"/></g>
    <ellipse cx="50" cy="64" rx="34" ry="29" fill="url(#b)"/>${gloss(32, 50)}${eyes(61)}${cheeks(71, 22)}
    <ellipse cx="50" cy="69" rx="3.4" ry="2.6" fill="#FF6FA8"/><path d="M45 73 q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="47" y="74.5" width="6" height="5" rx="1.5" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`,
  shroom: () => `<defs>${grad('b', '#FF8C9A', '#E0283F')}${grad('f', '#FFF8EC', '#F0D2AA')}</defs>${ground}
    <rect x="27" y="44" width="46" height="48" rx="20" fill="url(#f)"/>
    <path d="M10 54 C8 18 92 18 90 54 Q50 64 10 54Z" fill="url(#b)"/>
    <circle cx="30" cy="38" r="6" fill="#fff"/><circle cx="56" cy="28" r="7.5" fill="#fff"/><circle cx="76" cy="44" r="5" fill="#fff"/><circle cx="44" cy="48" r="3.5" fill="#fff"/>
    ${gloss(28, 28, 8, 4)}${eyes(70, 10, 5.5)}${cheeks(79, 17)}${smile(80, 4)}`,
  toast: () => `<defs>${lin('c', '#E9A45A', '#B86A23')}${grad('b', '#FFF0C7', '#FFD48A')}</defs>${ground}
    <path d="M16 42 C10 14 42 8 50 18 C58 8 90 14 84 42 V84 q0 8 -8 8 H24 q-8 0 -8 -8Z" fill="url(#c)"/>
    <path d="M23 44 C19 22 43 17 50 25 C57 17 81 22 77 44 V82 q0 4 -4 4 H27 q-4 0 -4 -4Z" fill="url(#b)"/>
    <rect x="54" y="30" width="18" height="13" rx="3" fill="#FFE45C" transform="rotate(12 63 36)"/><rect x="57" y="32" width="7" height="3" rx="1.5" fill="#fff" opacity=".7" transform="rotate(12 63 36)"/>
    ${eyes(58, 11, 6)}${cheeks(68, 20)}${open(67)}`,
  pickle: () => `<defs>${grad('b', '#C8F27A', '#4E9E22')}</defs>${ground}
    <g transform="rotate(-8 50 52)"><ellipse cx="50" cy="52" rx="25" ry="41" fill="url(#b)"/>
    <circle cx="34" cy="30" r="2.6" fill="#E2FFB0"/><circle cx="66" cy="38" r="2.6" fill="#E2FFB0"/><circle cx="31" cy="66" r="2.6" fill="#E2FFB0"/><circle cx="68" cy="72" r="2.6" fill="#E2FFB0"/><circle cx="52" cy="84" r="2.6" fill="#E2FFB0"/>
    ${gloss(40, 24, 7, 4)}${eyes(46, 10, 5.5)}${cheeks(56, 17)}${smile(57, 5)}</g>`,
  potato: () => `<defs>${grad('b', '#F2D29E', '#B5793D')}</defs>${ground}
    <path d="M50 16 C78 14 90 38 86 62 C82 86 64 94 46 92 C24 90 12 74 14 52 C16 30 28 17 50 16Z" fill="url(#b)"/>
    <path d="M52 16 q-2 -10 8 -12 q0 9 -8 12z" fill="#5FD068"/>
    <ellipse cx="28" cy="40" rx="3" ry="2" fill="#9A6330" opacity=".6"/><ellipse cx="72" cy="76" rx="3.4" ry="2.2" fill="#9A6330" opacity=".6"/><ellipse cx="76" cy="36" rx="2.4" ry="1.8" fill="#9A6330" opacity=".6"/>
    ${gloss(34, 30)}${eyes(54, 12, 6)}${cheeks(65, 22)}${smile(66, 6)}`,
  pad: () => `<defs>${grad('b', '#9AA6FF', '#4450DD')}</defs>${ground}
    <path d="M24 34 h52 a16 16 0 0 1 16 14 l4 26 a11 11 0 0 1 -19 9 l-10 -11 H33 l-10 11 a11 11 0 0 1 -19 -9 l4 -26 a16 16 0 0 1 16 -14Z" fill="url(#b)"/>
    ${gloss(28, 42, 9, 4)}
    <path d="M20 54 h12 M26 48 v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <circle cx="74" cy="49" r="3.6" fill="#FFD23F"/><circle cx="81" cy="56" r="3.6" fill="#FF5C8A"/><circle cx="67" cy="56" r="3.6" fill="#2EE6A6"/><circle cx="74" cy="63" r="3.6" fill="#38B6FF"/>
    ${eyes(53, 8, 5)}${smile(63, 4)}`,
  knight: () => `<defs>${grad('b', '#FFFFFF', '#98A2C9')}${lin('p', '#FF7A9C', '#E0284F')}</defs>${ground}
    <path d="M50 22 C46 8 58 2 66 6 C60 8 58 14 58 22Z" fill="url(#p)"/>
    <path d="M18 90 V54 a32 32 0 0 1 64 0 V90 q-32 6 -64 0Z" fill="url(#b)"/>
    <path d="M50 22 V46" stroke="#7D86AF" stroke-width="3" stroke-linecap="round"/>
    <rect x="24" y="52" width="52" height="16" rx="8" fill="${INK}"/>
    <ellipse cx="38" cy="60" rx="5" ry="3.4" fill="#5CF2FF"/><ellipse cx="62" cy="60" rx="5" ry="3.4" fill="#5CF2FF"/>
    <circle cx="36" cy="80" r="2.5" fill="#7D86AF"/><circle cx="64" cy="80" r="2.5" fill="#7D86AF"/>${gloss(32, 36, 9, 5)}`,
  wizard: () => `<defs>${grad('s', '#FFE8D2', '#F2B184')}${lin('h', '#A57BFF', '#5A2FD6')}</defs>${ground}
    <ellipse cx="50" cy="66" rx="27" ry="23" fill="url(#s)"/>
    <path d="M28 76 q22 26 44 0 q-4 10 -22 12 q-18 -2 -22 -12z" fill="#fff"/>
    <path d="M30 82 q20 18 40 0" fill="#fff"/>
    <path d="M50 4 L80 48 H20Z" fill="url(#h)"/><ellipse cx="50" cy="48" rx="36" ry="7" fill="#5A2FD6"/>
    <path d="M44 22 l1.6 3.4 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5z" fill="#FFD23F"/><circle cx="58" cy="36" r="2.4" fill="#FFD23F"/>
    ${eyes(64, 10, 5)}${cheeks(72, 18)}`,
  robot: () => `<defs>${grad('b', '#D6F2FF', '#57AEEB')}</defs>${ground}
    <path d="M50 26 V12" stroke="#7FA6C8" stroke-width="3.5"/><circle cx="50" cy="10" r="5.5" fill="#FF5C8A"/><circle cx="48" cy="8" r="1.8" fill="#fff"/>
    <rect x="10" y="48" width="10" height="20" rx="5" fill="#57AEEB"/><rect x="80" y="48" width="10" height="20" rx="5" fill="#57AEEB"/>
    <rect x="16" y="26" width="68" height="62" rx="22" fill="url(#b)"/>
    <rect x="25" y="38" width="50" height="34" rx="13" fill="#1E2752"/>
    <path d="M33 56 q5 -8 10 0 M57 56 q5 -8 10 0" stroke="#5CF2FF" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M44 63 q6 5 12 0" stroke="#5CF2FF" stroke-width="3" fill="none" stroke-linecap="round"/>${gloss(28, 32, 9, 4)}`,
  alien: () => `<defs>${grad('b', '#C6FF9E', '#33B84F')}</defs>${ground}
    <path d="M36 30 L26 10 M64 30 L74 10" stroke="#33B84F" stroke-width="3.5" stroke-linecap="round"/><circle cx="26" cy="9" r="5" fill="#FF6FD1"/><circle cx="74" cy="9" r="5" fill="#FF6FD1"/>
    <path d="M50 24 C82 24 90 46 86 62 C82 80 66 92 50 92 C34 92 18 80 14 62 C10 46 18 24 50 24Z" fill="url(#b)"/>
    <ellipse cx="36" cy="56" rx="9" ry="12" fill="${INK}" transform="rotate(-18 36 56)"/><ellipse cx="64" cy="56" rx="9" ry="12" fill="${INK}" transform="rotate(18 64 56)"/>
    <circle cx="39" cy="51" r="3.4" fill="#fff"/><circle cx="67" cy="51" r="3.4" fill="#fff"/>${gloss(30, 36)}${smile(75, 5)}`,
  dragon: () => `<defs>${grad('b', '#8FF5E6', '#14A99B')}${grad('w', '#C9A6FF', '#7B4DE8')}</defs>${ground}
    <path d="M18 60 L4 38 L22 46 L16 30 L30 44Z M82 60 L96 38 L78 46 L84 30 L70 44Z" fill="url(#w)"/>
    <path d="M34 30 L30 12 L42 26Z M66 30 L70 12 L58 26Z" fill="#FFE7B8"/>
    <ellipse cx="50" cy="58" rx="33" ry="32" fill="url(#b)"/>
    <path d="M44 27 l6 -8 6 8z" fill="#FF8A3D"/>
    <ellipse cx="50" cy="74" rx="20" ry="13" fill="#D8FFF5"/><circle cx="45" cy="71" r="1.8" fill="${INK}"/><circle cx="55" cy="71" r="1.8" fill="${INK}"/>
    ${gloss(32, 42)}${eyes(54, 13, 6)}${smile(79, 5)}`,
  mimic: () => `<defs>${lin('w', '#D9975A', '#94572A')}${lin('w2', '#C7874B', '#7D4520')}</defs>${ground}
    <rect x="12" y="56" width="76" height="34" rx="9" fill="url(#w2)"/>
    <path d="M14 58 H86 V52 H14Z" fill="#3A1830"/><path d="M38 62 q12 12 24 0 q-2 14 -12 14 q-10 0 -12 -14z" fill="#FF6F91"/>
    <path d="M18 56 l5 8 5 -8 5 8 5 -8 M62 56 l5 8 5 -8 5 8 5 -8" fill="#fff"/>
    <path d="M12 52 V34 q0 -16 16 -16 H72 q16 0 16 16 V52Z" fill="url(#w)"/>
    <path d="M24 18 V52 M76 18 V52 M24 70 V90 M76 70 V90" stroke="#FFC93C" stroke-width="5"/>
    <path d="M18 48 l5 -8 5 8 5 -8 5 8 M62 48 l5 -8 5 8 5 -8 5 8" fill="#fff"/>
    <ellipse cx="40" cy="34" rx="5" ry="6" fill="#FFE45C"/><ellipse cx="60" cy="34" rx="5" ry="6" fill="#FFE45C"/><circle cx="41" cy="35" r="2.2" fill="${INK}"/><circle cx="61" cy="35" r="2.2" fill="${INK}"/>
    ${gloss(30, 26, 8, 3)}`,
  coin: () => `<defs>${grad('b', '#FFF2A8', '#F2A817')}</defs>${ground}
    <circle cx="50" cy="52" r="40" fill="url(#b)"/><circle cx="50" cy="52" r="31" fill="none" stroke="#E08E0B" stroke-width="3.5" opacity=".7"/>
    ${gloss(32, 30, 11, 6)}<path d="M78 16 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#fff"/>
    ${eyes(50, 11, 6)}${cheeks(60, 19)}${open(60)}`,
};

export const AVATARS = [
  ['cat', 'Chaton', 'cute', 0], ['slime', 'Slimy', 'cute', 0], ['ghost', 'Boubou', 'cute', 0], ['bunny', 'Lapinou', 'cute', 0],
  ['shroom', 'Champi', 'cute', 0], ['toast', 'Toasty', 'fun', 0], ['pickle', 'Cornichon', 'fun', 0], ['potato', 'Patate', 'fun', 0],
  ['pad', 'Manette', 'fun', 0], ['knight', 'Chevalier', 'hero', 0], ['wizard', 'Mage', 'hero', 0], ['robot', 'Robo', 'hero', 0],
  ['alien', 'Zorg', 'hero', 0], ['dragon', 'Dragonnet', 'hero', 5], ['mimic', 'Coffre-glouton', 'hero', 6], ['coin', 'Piécette', 'hero', 8],
].map(([id, name, cat, lock]) => ({ id, name, cat, lock }));

export const CATS = [['all', 'Tous'], ['cute', 'Mignons'], ['fun', 'Drôles'], ['hero', 'Héros']];

export function avatarById(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

const cache = {};
export function avatarUrl(id) {
  const a = avatarById(id);
  if (cache[a.id]) return cache[a.id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${DRAW[a.id]()}</svg>`.replace(/\s+/g, ' ');
  return (cache[a.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}

export const levelOf = (xp) => Math.floor((xp || 0) / 100) + 1;
