// Hand-built SVG portraits for each critter. viewBox 0 0 200 200, head-and-shoulders over a counter.

const INK = '#22160f';

function eye(x, y, r = 7, iris = null) {
  let s = '';
  if (iris) s += `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${iris}"/>`;
  s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
  s += `<circle cx="${x + r * 0.35}" cy="${y - r * 0.38}" r="${Math.max(1.6, r * 0.33)}" fill="#fff"/>`;
  return s;
}

function mouth(x, y, w, mood, c = INK) {
  const st = `stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"`;
  if (mood === 'happy') return `<path d="M${x - w} ${y} Q${x} ${y + w * 0.95} ${x + w} ${y}" ${st}/>`;
  if (mood === 'sad') return `<path d="M${x - w} ${y + w * 0.45} Q${x} ${y - w * 0.45} ${x + w} ${y + w * 0.45}" ${st}/>`;
  if (mood === 'wow') return `<ellipse cx="${x}" cy="${y + 3}" rx="${w * 0.45}" ry="${w * 0.6}" fill="${c}"/>`;
  return `<path d="M${x - w * 0.6} ${y + 2} Q${x} ${y + w * 0.3} ${x + w * 0.6} ${y + 2}" ${st}/>`;
}

const blush = (x, y, o = 0.35) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5.5" fill="#ff7f7f" opacity="${o}"/>`;
const whiskers = (x, y, side, c = '#5a4a40') => {
  const d = side < 0 ? -1 : 1;
  return `<g stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity=".7">
    <path d="M${x} ${y} L${x + d * 34} ${y - 7}"/><path d="M${x} ${y + 4} L${x + d * 36} ${y + 4}"/><path d="M${x} ${y + 8} L${x + d * 32} ${y + 15}"/></g>`;
};
const shoulders = (c, c2 = null) => `<path d="M24 205 Q26 150 100 142 Q174 150 176 205Z" fill="${c}"/>` +
  (c2 ? `<path d="M70 205 Q72 165 100 160 Q128 165 130 205Z" fill="${c2}"/>` : '');
const apron = () => ''; // reserved for staff

const PORTRAITS = {
  tortoise: (m) => `
    <ellipse cx="100" cy="190" rx="92" ry="62" fill="#7a5a2e"/>
    <g fill="none" stroke="#5a3f1c" stroke-width="4"><path d="M40 170 L62 150 L92 150 L108 170 L92 192 L62 192Z"/><path d="M108 170 L124 150 L152 150 L170 172"/><path d="M92 150 L100 132"/></g>
    <path d="M78 160 Q76 120 100 112 Q124 120 122 160Z" fill="#b6a46a"/>
    <ellipse cx="100" cy="88" rx="40" ry="42" fill="#c2b278"/>
    <path d="M70 70 Q100 52 130 70" stroke="#a8955c" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
    ${eye(82, 86, 6.5)}${eye(118, 86, 6.5)}
    <circle cx="95" cy="104" r="2" fill="${INK}"/><circle cx="105" cy="104" r="2" fill="${INK}"/>
    ${mouth(100, 113, 13, m)}${blush(74, 100)}${blush(126, 100)}`,

  emu: (m) => `
    <path d="M14 205 Q20 150 60 140 L70 150 L80 138 L92 152 L100 140 L108 152 L120 138 L130 150 L140 140 Q180 150 186 205Z" fill="#4b3a2c"/>
    <path d="M86 150 Q84 110 88 82 L112 82 Q116 110 114 150Z" fill="#8a9cb0"/>
    <ellipse cx="100" cy="66" rx="28" ry="30" fill="#91a4b8"/>
    <path d="M78 48 Q84 30 92 42 Q98 26 104 42 Q112 28 118 46 Q110 40 100 42 Q88 40 78 48Z" fill="#3b2e24"/>
    ${eye(88, 64, 5.5, '#c8661c')}${eye(112, 64, 5.5, '#c8661c')}
    <ellipse cx="100" cy="88" rx="12" ry="6" fill="#3a302b"/><path d="M89 88 L111 88" stroke="#1b1512" stroke-width="2"/>
    ${m === 'happy' ? `<path d="M90 92 Q100 98 110 92" stroke="${INK}" stroke-width="2.5" fill="none"/>` : m === 'sad' ? `<path d="M90 96 Q100 90 110 96" stroke="${INK}" stroke-width="2.5" fill="none"/>` : ''}
    ${blush(80, 76, 0.25)}${blush(120, 76, 0.25)}`,

  bullfrog: (m) => `
    <ellipse cx="100" cy="148" rx="90" ry="70" fill="#6f8c3b"/>
    <ellipse cx="100" cy="178" rx="58" ry="34" fill="#e7d68e"/>
    <circle cx="62" cy="88" r="22" fill="#6f8c3b"/><circle cx="138" cy="88" r="22" fill="#6f8c3b"/>
    <circle cx="62" cy="86" r="14" fill="#d9a531"/><circle cx="138" cy="86" r="14" fill="#d9a531"/>
    <ellipse cx="62" cy="86" rx="9" ry="4" fill="${INK}"/><ellipse cx="138" cy="86" rx="9" ry="4" fill="${INK}"/>
    <circle cx="66" cy="81" r="3" fill="#fff"/><circle cx="142" cy="81" r="3" fill="#fff"/>
    <g fill="#55702b" opacity=".7"><circle cx="100" cy="110" r="5"/><circle cx="76" cy="122" r="4"/><circle cx="128" cy="120" r="4"/></g>
    <circle cx="92" cy="118" r="2.2" fill="${INK}"/><circle cx="108" cy="118" r="2.2" fill="${INK}"/>
    ${m === 'happy' ? `<path d="M44 136 Q100 172 156 136" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : m === 'sad' ? `<path d="M50 148 Q100 128 150 148" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M46 140 Q100 152 154 140" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`}
    ${blush(50, 130, 0.3)}${blush(150, 130, 0.3)}`,

  macaw: (m) => `
    ${shoulders('#2c76c4', '#f2c230')}
    <ellipse cx="100" cy="92" rx="46" ry="50" fill="#2f7fd0"/>
    <path d="M60 70 Q100 30 140 70 Q120 56 100 56 Q80 56 60 70Z" fill="#6fbf4a"/>
    <ellipse cx="80" cy="92" rx="17" ry="20" fill="#f6f3ec"/><ellipse cx="120" cy="92" rx="17" ry="20" fill="#f6f3ec"/>
    <g stroke="#2a2a2a" stroke-width="1.6" fill="none" opacity=".75"><path d="M68 98 Q78 102 90 98"/><path d="M70 104 Q80 108 90 104"/><path d="M110 98 Q122 102 132 98"/><path d="M110 104 Q120 108 130 104"/></g>
    ${eye(82, 86, 5.5, '#f2e6a6')}${eye(118, 86, 5.5, '#f2e6a6')}
    <path d="M86 102 Q100 92 114 102 Q118 124 100 138 Q104 122 96 116 Q90 112 86 102Z" fill="#26201d"/>
    <path d="M90 118 Q100 126 110 116 Q108 128 100 130 Q92 128 90 118Z" fill="#3c3430"/>
    ${m === 'happy' ? `<path d="M70 116 Q74 122 80 120" stroke="${INK}" stroke-width="2" fill="none"/><path d="M130 116 Q126 122 120 120" stroke="${INK}" stroke-width="2" fill="none"/>` : ''}
    ${m === 'sad' ? `<path d="M70 74 L88 78" stroke="${INK}" stroke-width="3"/><path d="M130 74 L112 78" stroke="${INK}" stroke-width="3"/>` : ''}`,

  crow: (m) => `
    ${shoulders('#2b2c36')}
    <ellipse cx="100" cy="92" rx="44" ry="46" fill="#3a3c4a"/>
    <path d="M86 50 Q92 36 100 48 Q106 34 112 50" fill="#3a3c4a"/>
    <circle cx="80" cy="88" r="12" fill="#d8dbe6"/><circle cx="120" cy="88" r="12" fill="#d8dbe6"/>
    <path d="M72 70 Q100 58 128 70" stroke="#4b4f63" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>
    ${eye(80, 88, 6.5)}${eye(120, 88, 6.5)}
    <path d="M84 104 L116 104 L100 138Z" fill="#1c1c22"/><path d="M84 104 L116 104 L100 116Z" fill="#4a4a55"/>
    ${m === 'happy' ? `<path d="M64 108 Q70 114 76 112" stroke="#777" stroke-width="2" fill="none"/><path d="M136 108 Q130 114 124 112" stroke="#777" stroke-width="2" fill="none"/>` : ''}
    ${m === 'sad' ? `<path d="M68 76 L90 82" stroke="#888" stroke-width="3"/><path d="M132 76 L110 82" stroke="#888" stroke-width="3"/>` : ''}
    <circle cx="140" cy="64" r="4" fill="#e9c44a" opacity=".9"/>`,

  chinchilla: (m) => `
    ${shoulders('#9ea3a9', '#d8dadc')}
    <circle cx="56" cy="50" r="30" fill="#a3a8ae"/><circle cx="144" cy="50" r="30" fill="#a3a8ae"/>
    <circle cx="56" cy="52" r="20" fill="#e8b3b5"/><circle cx="144" cy="52" r="20" fill="#e8b3b5"/>
    <ellipse cx="100" cy="100" rx="54" ry="48" fill="#aeb3b9"/>
    <ellipse cx="100" cy="118" rx="30" ry="22" fill="#d8dadc"/>
    ${eye(78, 94, 10)}${eye(122, 94, 10)}
    <ellipse cx="100" cy="112" rx="5" ry="3.5" fill="#d98b93"/>
    ${mouth(100, 120, 8, m)}
    ${whiskers(84, 114, -1)}${whiskers(116, 114, 1)}${blush(68, 112)}${blush(132, 112)}`,

  rat: (m) => `
    ${shoulders('#cfc8c2', '#f2eeea')}
    <circle cx="58" cy="62" r="24" fill="#cbbfb8"/><circle cx="142" cy="62" r="24" fill="#cbbfb8"/>
    <circle cx="58" cy="64" r="16" fill="#f0a9b0"/><circle cx="142" cy="64" r="16" fill="#f0a9b0"/>
    <path d="M56 90 Q60 52 100 52 Q140 52 144 90 Q140 120 100 140 Q60 120 56 90Z" fill="#d6cfc9"/>
    <path d="M80 112 Q100 140 120 112 Q112 132 100 140 Q88 132 80 112Z" fill="#f4f0ec"/>
    ${eye(80, 90, 6.5)}${eye(120, 90, 6.5)}
    <ellipse cx="100" cy="128" rx="6" ry="4.5" fill="#e88e9a"/>
    ${m === 'happy' ? `<path d="M93 134 Q100 140 107 134" stroke="${INK}" stroke-width="2.4" fill="none"/>` : m === 'sad' ? `<path d="M93 138 Q100 133 107 138" stroke="${INK}" stroke-width="2.4" fill="none"/>` : ''}
    ${whiskers(90, 124, -1)}${whiskers(110, 124, 1)}${blush(72, 106)}${blush(128, 106)}`,

  chicken: (m) => `
    ${shoulders('#f4efe6')}
    <path d="M80 56 Q80 36 92 44 Q96 28 106 42 Q116 30 120 50 Q126 46 124 60Z" fill="#d93a2f"/>
    <ellipse cx="100" cy="94" rx="42" ry="44" fill="#fbf7f0"/>
    <path d="M60 110 Q66 130 80 136" stroke="#e7dfd2" stroke-width="6" fill="none"/>
    ${eye(82, 88, 6)}${eye(118, 88, 6)}
    <path d="M90 100 L110 100 L100 116Z" fill="#f2a52b"/>
    <path d="M94 114 Q90 132 100 134 Q110 132 106 114Z" fill="#d93a2f"/>
    ${m === 'happy' ? blush(74, 104, 0.5) + blush(126, 104, 0.5) : ''}
    ${m === 'sad' ? `<path d="M70 76 L90 80" stroke="${INK}" stroke-width="3"/><path d="M130 76 L110 80" stroke="${INK}" stroke-width="3"/>` : ''}`,

  cow: (m) => `
    ${shoulders('#f6f2ec')}<path d="M34 205 Q40 168 70 160 L60 205Z" fill="#2a2523"/>
    <ellipse cx="44" cy="80" rx="22" ry="11" fill="#f2ede6" transform="rotate(-18 44 80)"/><ellipse cx="156" cy="80" rx="22" ry="11" fill="#2a2523" transform="rotate(18 156 80)"/>
    <ellipse cx="46" cy="80" rx="12" ry="6" fill="#efb7b0" transform="rotate(-18 46 80)"/>
    <path d="M72 60 Q68 46 76 44 Q80 52 82 58Z" fill="#e8dcc0"/><path d="M128 60 Q132 46 124 44 Q120 52 118 58Z" fill="#e8dcc0"/>
    <ellipse cx="100" cy="96" rx="44" ry="50" fill="#f8f5f0"/>
    <path d="M60 80 Q64 56 92 58 Q96 76 80 92 Q66 96 60 80Z" fill="#2a2523"/>
    <path d="M126 112 Q140 104 144 118 Q140 132 128 128Z" fill="#2a2523"/>
    ${eye(82, 90, 6.5)}${eye(118, 90, 6.5)}
    <ellipse cx="100" cy="128" rx="32" ry="20" fill="#f1b5ad"/>
    <ellipse cx="89" cy="126" rx="4" ry="6" fill="#9a5a55"/><ellipse cx="111" cy="126" rx="4" ry="6" fill="#9a5a55"/>
    ${mouth(100, 137, 10, m, '#7a3f3a')}`,

  fox: (m) => `
    ${shoulders('#d4672a', '#f7efe4')}
    <path d="M52 76 L58 26 L92 60Z" fill="#d86c2c"/><path d="M148 76 L142 26 L108 60Z" fill="#d86c2c"/>
    <path d="M58 26 L64 42 L70 36Z M142 26 L136 42 L130 36Z" fill="#2a1d18"/>
    <path d="M60 62 L62 38 L80 58Z M140 62 L138 38 L120 58Z" fill="#f1d7c4"/>
    <path d="M50 84 Q54 54 100 54 Q146 54 150 84 Q148 110 100 146 Q52 110 50 84Z" fill="#e0752f"/>
    <path d="M56 96 Q76 100 90 116 L100 146 Q60 124 56 96Z M144 96 Q124 100 110 116 L100 146 Q140 124 144 96Z" fill="#f8f1e8"/>
    ${eye(80, 90, 6.5, '#7a4a1a')}${eye(120, 90, 6.5, '#7a4a1a')}
    <ellipse cx="100" cy="134" rx="8" ry="6" fill="#1f1714"/>
    ${m === 'happy' ? `<path d="M92 142 Q100 148 108 142" stroke="${INK}" stroke-width="2.4" fill="none"/>` : m === 'sad' ? `<path d="M68 76 L90 82" stroke="${INK}" stroke-width="3"/><path d="M132 76 L110 82" stroke="${INK}" stroke-width="3"/>` : ''}`,

  snake: (m) => `
    <ellipse cx="100" cy="188" rx="88" ry="26" fill="#6e5a2c"/>
    <ellipse cx="100" cy="166" rx="72" ry="22" fill="#866d34"/>
    <g fill="#3e3118" opacity=".8"><ellipse cx="60" cy="188" rx="12" ry="7"/><ellipse cx="120" cy="190" rx="14" ry="7"/><ellipse cx="88" cy="166" rx="12" ry="6"/><ellipse cx="140" cy="166" rx="10" ry="6"/></g>
    <path d="M110 160 Q130 130 110 110 Q96 98 100 84" stroke="#866d34" stroke-width="30" fill="none" stroke-linecap="round"/>
    <g fill="#3e3118" opacity=".7"><ellipse cx="118" cy="132" rx="8" ry="6"/><ellipse cx="104" cy="104" rx="6" ry="5"/></g>
    <ellipse cx="100" cy="76" rx="34" ry="26" fill="#9a7d3d"/>
    <path d="M74 66 Q100 52 126 66" stroke="#3e3118" stroke-width="5" fill="none" opacity=".6"/>
    ${eye(80, 74, 6, '#c9a93a')}${eye(120, 74, 6, '#c9a93a')}
    <circle cx="94" cy="88" r="1.8" fill="${INK}"/><circle cx="106" cy="88" r="1.8" fill="${INK}"/>
    ${m === 'happy' ? `<path d="M100 98 L100 110 M100 110 L94 116 M100 110 L106 116" stroke="#d6334a" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : ''}
    ${mouth(100, 92, 12, m === 'happy' ? 'neutral' : m)}`,

  highland: (m) => `
    ${shoulders('#b9652e')}
    <path d="M62 64 Q30 66 14 40 Q10 30 18 34 Q34 52 64 50Z" fill="#efe3c4"/><path d="M138 64 Q170 66 186 40 Q190 30 182 34 Q166 52 136 50Z" fill="#efe3c4"/>
    <ellipse cx="50" cy="86" rx="20" ry="10" fill="#b25e2a" transform="rotate(-15 50 86)"/><ellipse cx="150" cy="86" rx="20" ry="10" fill="#b25e2a" transform="rotate(15 150 86)"/>
    <ellipse cx="100" cy="100" rx="46" ry="52" fill="#c46b30"/>
    ${eye(82, 96, 6)}${eye(118, 96, 6)}
    <path d="M56 76 L64 98 L70 80 L78 104 L84 82 L92 106 L98 84 L104 106 L110 84 L118 104 L124 82 L132 102 L138 80 L144 96 Q140 50 100 48 Q60 50 56 76Z" fill="#d97e3c"/>
    <path d="M60 70 L70 90 L80 72 M120 72 L130 90 L140 70" stroke="#e99a55" stroke-width="3" fill="none"/>
    <ellipse cx="100" cy="134" rx="30" ry="19" fill="#8c5240"/>
    <ellipse cx="90" cy="132" rx="4" ry="6" fill="#4d2a22"/><ellipse cx="110" cy="132" rx="4" ry="6" fill="#4d2a22"/>
    ${mouth(100, 143, 9, m, '#3a1d15')}`,

  otter: (m) => `
    ${shoulders('#7a5230', '#d8bf98')}
    <circle cx="62" cy="62" r="11" fill="#6c4627"/><circle cx="138" cy="62" r="11" fill="#6c4627"/>
    <ellipse cx="100" cy="94" rx="48" ry="44" fill="#86592f"/>
    <ellipse cx="100" cy="114" rx="36" ry="24" fill="#e2cba5"/>
    ${eye(80, 88, 6.5)}${eye(120, 88, 6.5)}
    <path d="M90 104 Q100 98 110 104 Q108 112 100 113 Q92 112 90 104Z" fill="#2a1d16"/>
    ${mouth(100, 118, 8, m)}
    ${whiskers(86, 112, -1)}${whiskers(114, 112, 1)}
    <ellipse cx="80" cy="150" rx="13" ry="10" fill="#6c4627"/><ellipse cx="120" cy="150" rx="13" ry="10" fill="#6c4627"/>
    ${blush(70, 106)}${blush(130, 106)}`,
};

export function portrait(species, mood = 'neutral', extra = '') {
  const fn = PORTRAITS[species] || PORTRAITS.otter;
  return `<svg class="critter" viewBox="0 0 200 200" aria-hidden="true">${fn(mood)}${extra}</svg>`;
}

// Staff wear a little green apron + cap
export function staffPortrait(species) {
  const fn = PORTRAITS[species] || PORTRAITS.otter;
  const ap = `<path d="M70 205 L74 160 Q100 150 126 160 L130 205Z" fill="#4f7a55"/><path d="M78 160 L74 150 M122 160 L126 150" stroke="#3b5c40" stroke-width="3"/><circle cx="100" cy="178" r="6" fill="#f3e6c8"/>`;
  return `<svg class="critter" viewBox="0 0 200 200" aria-hidden="true">${fn('happy')}${ap}</svg>`;
}

export const SPECIES_IDS = Object.keys(PORTRAITS);
