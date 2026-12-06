// Rendering + input. Stations are re-rendered on structural changes (G.dirty);
// fast-changing numbers are updated every frame by live().
import * as Gm from './game.js';
import { G, has, counts, money, clamp } from './game.js';
import { SPECIES, DRINKS, MILKS, SYRUPS, TOPPINGS, PASTRIES, ART, UPGRADES, STAFF_TASKS, FOAM_TARGETS, TARGET_DOSE } from './data.js';
import { portrait, staffPortrait } from './animals.js';
import { openPour, patternSVG } from './art.js';
import { sfx, startLoop, stopLoop, isMuted, setMuted, unlockAudio } from './audio.js';

const $ = id => document.getElementById(id);
const UI = { station: 'counter', holds: new Map(), rubs: new Map(), overlay: null, lastToast: 0, shopTab: 'equip' };

const STATIONS = [
  { id: 'counter', icon: '🧾', label: 'Counter' },
  { id: 'grind', icon: '⚙️', label: 'Grind' },
  { id: 'brew', icon: '☕', label: 'Brew' },
  { id: 'milk', icon: '🥛', label: 'Milk' },
  { id: 'build', icon: '🎨', label: 'Build' },
  { id: 'bake', icon: '🥐', label: 'Bake', req: 'oven' },
  { id: 'sink', icon: '🧽', label: 'Sink' },
];

const qColor = q => q >= 0.85 ? 'var(--good)' : q >= 0.6 ? 'var(--ok)' : 'var(--bad)';
const qWord = q => q >= 0.85 ? 'Great' : q >= 0.6 ? 'OK' : 'Poor';
const isHolding = (act, i) => [...UI.holds.values()].some(h => h.act === act && h.i === i);
const staffName = id => G.save.staff.find(s => s.id === id);

function clock(t, length) {
  const mins = 9 * 60 + (t / length) * 6 * 60;
  let h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}

// ================= SVG bits =================
function grinderSVG(gbw, b) {
  const fill = b.state === 'empty' ? 0 : clamp(b.dose / TARGET_DOSE);
  return `<svg viewBox="0 0 80 120" class="grinder-svg">
    <path d="M18 4 L62 4 L54 34 L26 34Z" fill="rgba(255,255,255,.55)" stroke="#8a7a6a" stroke-width="2"/>
    <path d="M22 14 L58 14 L54 32 L26 32Z" fill="#5b3420"/>
    <g fill="#3a1f12">${[...Array(7)].map((_, k) => `<ellipse cx="${28 + (k % 4) * 8}" cy="${18 + Math.floor(k / 4) * 7}" rx="3" ry="2"/>`).join('')}</g>
    <rect x="16" y="34" width="48" height="52" rx="8" fill="${gbw ? '#2f3b45' : '#c9c2b8'}"/>
    <rect x="22" y="42" width="36" height="16" rx="3" fill="${gbw ? '#7fe0b0' : '#efe8dc'}" opacity=".9"/>
    <text x="40" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#2a2a2a">${gbw ? '18.0g' : 'G' + b.dial}</text>
    <rect x="36" y="86" width="8" height="8" fill="#555"/>
    <rect x="12" y="96" width="56" height="8" rx="4" fill="#333"/>
    <path d="M22 100 Q40 ${100 + 4 + fill * 10} 58 100" fill="#3d2214" opacity="${fill ? 1 : 0}"/>
    <rect x="60" y="97" width="18" height="6" rx="3" fill="#222"/>
    <rect x="8" y="110" width="64" height="8" rx="2" fill="#7a6a5a"/>
  </svg>`;
}

function pitcherSVG(w, id) {
  const hasMilk = w.state !== 'empty';
  return `<svg viewBox="0 0 90 110" class="pitcher-svg">
    <defs><clipPath id="pc${id}"><path d="M18 20 L72 20 L68 100 Q45 106 22 100Z"/></clipPath></defs>
    <path d="M18 20 L72 20 L68 100 Q45 106 22 100Z" fill="#dfe3e6" stroke="#9aa3aa" stroke-width="2"/>
    <path d="M72 30 Q88 34 86 56 Q84 72 70 76" fill="none" stroke="#9aa3aa" stroke-width="5"/>
    <path d="M18 20 L8 14 L20 16Z" fill="#c6ccd1"/>
    ${hasMilk ? `<g clip-path="url(#pc${id})">
      <rect id="${id}-milk" x="0" y="60" width="90" height="50" fill="${MILKS[w.milk]?.color || '#fff'}"/>
      <rect id="${id}-foam" x="0" y="60" width="90" height="0" fill="#fffdf8" opacity=".95"/>
    </g>` : ''}
    ${w.state === 'steaming' || w.state === 'auto' || w.state === 'staff' ? `<g class="steam-puffs"><circle cx="40" cy="10" r="6"/><circle cx="52" cy="4" r="5"/><circle cx="30" cy="2" r="4"/></g>` : ''}
    <rect x="44" y="0" width="4" height="${w.state === 'empty' ? 14 : 70}" fill="#7d868d"/>
  </svg>`;
}

function mugSVG(cup, spec) {
  // side view, liquid layers bottom-up
  const H = 90, top = 22, bottom = 112;
  const layers = [];
  if (cup) {
    const sy = Object.entries(cup.syrups);
    const syrupH = sy.reduce((a, [, n]) => a + n * 3, 0);
    if (syrupH) layers.push({ h: syrupH, c: SYRUPS[sy[0][0]].color });
    if (cup.shots.length) layers.push({ h: cup.shots.length * 14, c: '#4a2614' });
    if (cup.water) layers.push({ h: 34, c: '#6b3a1f' });
    if (cup.milk) {
      const f = cup.milk.foam;
      layers.push({ h: Math.max(10, 50 - f * 30), c: '#c99b6f' });
      layers.push({ h: 6 + f * 26, c: '#f6ecdc' });
    }
  }
  let y = bottom, rects = '';
  for (const l of layers) {
    const h = Math.min(l.h, y - top);
    if (h <= 0) break;
    y -= h;
    rects += `<rect x="0" y="${y}" width="140" height="${h}" fill="${l.c}"/>`;
  }
  const tops = cup ? cup.toppings.map(k => k === 'whip'
    ? `<path d="M34 ${y} Q40 ${y - 22} 60 ${y - 14} Q70 ${y - 30} 80 ${y - 14} Q100 ${y - 22} 106 ${y}Z" fill="#fff" stroke="#eee"/>`
    : k === 'drizzle' ? `<path d="M36 ${y - 2} L56 ${y + 6} L74 ${y - 2} L92 ${y + 6} L104 ${y - 2}" stroke="#c27a2c" stroke-width="3" fill="none"/>`
    : `<g fill="${k === 'cocoa' ? '#3b2010' : '#8a4b22'}">${[...Array(10)].map((_, j) => `<circle cx="${40 + j * 6.5}" cy="${y + 2 + (j % 3)}" r="1.6"/>`).join('')}</g>`).join('') : '';
  return `<svg viewBox="0 0 140 130" class="mug-svg">
    <defs><clipPath id="mugclip"><path d="M30 ${top} L110 ${top} L104 ${bottom} Q70 ${bottom + 8} 36 ${bottom}Z"/></clipPath></defs>
    <path d="M108 40 Q134 42 132 66 Q130 90 104 92" fill="none" stroke="${cup ? '#efe7da' : '#d8cfc2'}" stroke-width="9"/>
    <path d="M30 ${top} L110 ${top} L104 ${bottom} Q70 ${bottom + 8} 36 ${bottom}Z" fill="${cup ? '#fbf7f0' : 'rgba(255,255,255,.25)'}" stroke="${cup ? '#d9cfc0' : '#bbb'}" stroke-width="2" ${cup ? '' : 'stroke-dasharray="5 5"'}/>
    <g clip-path="url(#mugclip)" opacity=".95">${rects}</g>
    ${tops}
    ${cup?.pastry ? `<text x="120" y="126" font-size="26" text-anchor="middle">${PASTRIES[cup.pastry.type].icon}</text>` : ''}
  </svg>`;
}

function cupIcon(q, label = '') {
  return `<span class="shot-chip" style="--q:${qColor(q)}"><span class="shot-cup"></span>${label}</span>`;
}

// ================= Shell =================
export function renderShell() {
  document.getElementById('app').innerHTML = `
    <header id="top">
      <button class="icon-btn" data-act="pause" aria-label="Pause">⏸</button>
      <div class="tb-money" id="tb-money"></div>
      <div class="tb-clock"><span id="tb-clock"></span><div class="daybar"><div id="tb-dayfill"></div></div></div>
      <div class="tb-rep" id="tb-rep"></div>
      <button class="icon-btn" data-act="staff" aria-label="Staff">👥</button>
    </header>
    <div id="rail"></div>
    <div id="hint"></div>
    <main id="station"></main>
    <nav id="tabs"></nav>
    <div id="results"></div>`;
}

export function renderAll() {
  if (!G.day) return;
  renderRail();
  renderTabs();
  renderStation();
}

function renderRail() {
  const D = G.day;
  if (!D.tickets.length) { $('rail').innerHTML = `<div class="rail-empty">No tickets yet</div>`; return; }
  $('rail').innerHTML = D.tickets.map(t => `
    <button class="tk ${t.id === D.active ? 'active' : ''}" data-act="ticket" data-id="${t.id}">
      <span class="tk-face">${portrait(t.cust.species, t.cust.mood)}</span>
      <span class="tk-txt"><b>#${t.num}</b> ${DRINKS[t.spec.drink].short}${t.spec.pastry ? ' ' + PASTRIES[t.spec.pastry].icon : ''}</span>
      <span class="tk-pat"><i id="tkp-${t.id}"></i></span>
      ${t.cup ? '<span class="tk-cup">☕</span>' : ''}
    </button>`).join('');
}

function renderTabs() {
  $('tabs').innerHTML = STATIONS.filter(s => !s.req || has(s.req)).map(s => `
    <button class="tab ${UI.station === s.id ? 'cur' : ''}" data-act="go" data-st="${s.id}">
      <span class="ti">${s.icon}</span><span class="tl">${s.label}</span><span class="badge" id="badge-${s.id}"></span>
    </button>`).join('');
}

function setHint(text) { $('hint').innerHTML = text ? `💡 ${text}` : ''; $('hint').style.display = text ? '' : 'none'; }

function staffOverlay(by) {
  const st = staffName(by);
  if (!st) return '';
  const job = Gm.staffJob(by);
  return `<div class="staff-busy">${staffPortrait(st.species)}<span>${st.name}: ${job?.label || 'working'}…</span></div>`;
}

function renderStation() {
  const el = $('station');
  const st = UI.station;
  const f = { counter: rCounter, grind: rGrind, brew: rBrew, milk: rMilk, build: rBuild, bake: rBake, sink: rSink }[st];
  el.className = 'st-' + st;
  el.innerHTML = f();
}

// ---------------- Counter ----------------
function rCounter() {
  const D = G.day;
  const front = D.queue[0];
  const behind = D.queue.slice(1);
  const orderStaff = G.save.staff.filter(s => s.task === 'orders');
  let hint = '';
  if (front && !front.by) hint = 'Tap <b>Take Order</b>. Their ticket appears on the rail up top.';
  else if (!D.tickets.length && !front) hint = D.closed ? '' : 'Waiting for customers… explore the stations below.';
  else hint = 'Make drinks: <b>Grind → Brew → Milk → Build</b>, then serve!';
  if (G.save.day > 3) hint = '';
  setHint(hint);
  const drinks = Gm.menuDrinks();
  return `
  <div class="scene counter-scene">
    <div class="wall">
      <div class="menuboard"><div class="mb-title">MENU</div>${drinks.map(k => `<div class="mb-row"><span>${DRINKS[k].name}</span><span>${money(DRINKS[k].price)}</span></div>`).join('')}</div>
      <div class="door"><div class="door-win"></div><div class="door-sign">${D.closed ? 'CLOSED' : 'OPEN'}</div></div>
      <div class="line-heads">${behind.map(c => `<div class="lh ${c.mood}">${portrait(c.species, c.mood)}</div>`).join('')}</div>
      ${has('decor1') ? '<div class="plant p1">🪴</div><div class="plant p2">🌿</div>' : ''}
      ${has('decor2') ? '<div class="lights">' + '<i></i>'.repeat(9) + '</div>' : ''}
      ${has('decor3') ? `<div class="mural">${['otter', 'highland', 'fox'].map(s => portrait(s, 'happy')).join('')}</div>` : ''}
      ${has('decor4') ? '<div class="record">🎶</div>' : ''}
    </div>
    <div class="front-cust">
      ${front ? `
        <div class="fc-portrait bob">${portrait(front.species, front.mood)}</div>
        <div class="bubble">${front.by ? '…' : front.greet}</div>
        <div class="nametag"><b>${front.name}</b><span>${SPECIES[front.species].label}</span><div class="pbar"><i id="front-pat"></i></div></div>
      ` : `<div class="no-cust">${D.closed ? 'Shop is closed.' : 'No one in line'}</div>`}
    </div>
    <div class="counter-top">
      <div class="register">🧾</div>
      ${front ? (front.by ? staffOverlay(front.by) : `<button class="btn big" data-act="order">Take Order</button>`) : ''}
      ${D.closed ? `<button class="btn ghost" data-act="endday">${D.tickets.length || D.queue.length ? 'Close early' : 'Finish day ➜'}</button>` : ''}
      ${orderStaff.length ? `<div class="small">${orderStaff.map(s => s.name).join(', ')} on orders</div>` : ''}
    </div>
    ${D.lastOrder ? `<div class="order-callout"><div class="oc-face">${portrait(D.lastOrder.tk.cust.species, 'happy')}</div><div><b>#${D.lastOrder.tk.num} ${D.lastOrder.tk.cust.name}:</b> “${Gm.orderText(D.lastOrder.tk.spec)}”</div></div>` : ''}
    <div class="pickup">
      <div class="pk-title">Waiting for drinks</div>
      <div class="pk-row">
        ${D.waiting.map(c => { const t = D.tickets.find(x => x.id === c.ticket); return `<div class="pk ${c.mood}" data-act="ticket" data-id="${t?.id}">${portrait(c.species, c.mood)}<span>#${t?.num}</span></div>`; }).join('')}
        ${D.leaving.map(l => `<div class="pk leaving">${portrait(l.cust.species, l.cust.mood)}<span class="${l.amount ? 'cash' : 'gone'}">${l.amount ? '+' + money(l.amount) : '💨'}</span></div>`).join('')}
        ${!D.waiting.length && !D.leaving.length ? '<div class="small muted">—</div>' : ''}
      </div>
    </div>
  </div>`;
}

// ---------------- Grind ----------------
function rGrind() {
  const D = G.day, gbw = has('gbw'), autoT = has('tamper_auto');
  const [lo, hi] = Gm.tampZone();
  const b0 = D.bays[0];
  let hint = '';
  if (b0.state === 'empty') hint = gbw ? 'Tap <b>Grind</b> — the grinder doses 18g for you.' : `Hold <b>Grind</b> until the scale reads <b>18g</b>. Today’s beans: <b>${G.save.bean}</b> — adjust the grind if shots run fast/slow.`;
  else if (b0.state === 'ground') hint = autoT ? 'Tap <b>Auto tamp</b>.' : 'Rub the puck to <b>stir</b> (WDT), then <b>hold Tamp</b> and release in the green zone.';
  else if (b0.state === 'tamped') hint = 'Puck ready! Go to <b>Brew</b> to pull the shot.';
  if (G.save.day > 3) hint = '';
  setHint(hint);
  return `<div class="bean-tag">🫘 ${G.save.bean}</div>` + D.bays.map(b => {
    let actions = '';
    if (b.state === 'empty') {
      actions = gbw ? `<button class="btn" data-act="gbw" data-i="${b.i}">Grind 18g</button>`
        : `<button class="btn hold ${isHolding('grind', b.i) ? 'holding' : ''}" data-hold="grind" data-i="${b.i}">Hold to Grind</button>`;
    } else if (b.state === 'grinding') {
      actions = `<div class="working">Grinding…</div>`;
    } else if (b.state === 'ground') {
      actions = `
        ${!gbw ? `<button class="btn ghost hold sm ${isHolding('grind', b.i) ? 'holding' : ''}" data-hold="grind" data-i="${b.i}">+ Grind</button>` : ''}
        ${autoT ? `<button class="btn" data-act="autotamp" data-i="${b.i}">Auto tamp</button>` : `
        <div class="rub-pad" data-rub="wdt" data-i="${b.i}"><div class="puck-top"><div class="wdt-lines" id="bay-wdtl-${b.i}"></div></div><span>Rub to stir</span><div class="mini-meter"><i id="bay-dist-${b.i}"></i></div></div>
        <div class="tamp-box">
          <div class="gauge"><div class="zone" style="left:${lo / 30 * 100}%;width:${(hi - lo) / 30 * 100}%"></div><div class="needle" id="bay-tamp-${b.i}"></div></div>
          <button class="btn hold ${isHolding('tamp', b.i) ? 'holding' : ''}" data-hold="tamp" data-i="${b.i}">Hold to Tamp</button>
        </div>`}
        <button class="btn ghost sm" data-act="dump" data-i="${b.i}">Dump</button>`;
    } else if (b.state === 'tamping') {
      actions = `<div class="working">Tamping…</div>`;
    } else if (b.state === 'tamped') {
      actions = `<div class="ready-puck"><span class="puck-ico"></span> Puck ready · <b style="color:${qColor(b.puckQ)}">${qWord(b.puckQ)}</b></div>
        <button class="btn sm" data-act="go" data-st="brew">To Brew →</button>
        <button class="btn ghost sm" data-act="dump" data-i="${b.i}">Dump</button>`;
    }
    return `<div class="bay card">
      ${b.by ? staffOverlay(b.by) : ''}
      <div class="bay-top">
        <div class="bay-art">${grinderSVG(gbw, b)}</div>
        <div class="bay-mid">
          <div class="scale"><span id="bay-dose-${b.i}">0.0</span><small>g / ${TARGET_DOSE}.0</small></div>
          ${gbw ? `<div class="dial auto">✓ Auto-dialed</div>` : `
          <div class="dial">
            <button class="dial-btn" data-act="dial" data-i="${b.i}" data-d="-1">−</button>
            <div class="dial-val"><small>grind</small><b>${b.dial}</b><small>fine · coarse</small></div>
            <button class="dial-btn" data-act="dial" data-i="${b.i}" data-d="1">+</button>
          </div>`}
        </div>
      </div>
      <div class="bay-actions">${actions}</div>
    </div>`;
  }).join('');
}

// ---------------- Brew ----------------
function rBrew() {
  const D = G.day;
  const ready = Gm.readyBays().length;
  const tier = D.groups.length;
  let hint = '';
  const g0 = D.groups[0];
  if (g0.state === 'empty') hint = ready ? 'Tap <b>Lock in puck</b>.' : 'No pucks ready — prep one at <b>Grind</b>.';
  else if (g0.state === 'loaded') hint = 'Tap <b>Start</b>. Aim for <b>36g in 25–32s</b>.';
  else if (g0.state === 'brewing') hint = has('volumetric') || g0.auto ? 'Auto-stops at 36g.' : 'Tap <b>Stop</b> at about <b>36g</b>! The timer tells you if your grind is right.';
  else if (g0.state === 'done') hint = 'Move the shot to the tray, then go to <b>Build</b>.';
  if (G.save.day > 3) hint = '';
  setHint(hint);
  const last = D.lastShot;
  return `
  <div class="machine tier${tier}">
    <div class="m-top"><span class="m-brand">CRITTER${tier === 3 ? ' PRO' : ''}</span><span class="m-lights"><i></i><i></i></span></div>
    <div class="m-groups">
      ${D.groups.map(g => {
        let btn = '';
        if (g.by) btn = staffOverlay(g.by);
        else if (g.state === 'empty') btn = `<button class="btn sm" data-act="load" data-i="${g.i}" ${ready ? '' : 'disabled'}>Lock in puck</button>`;
        else if (g.state === 'loaded') btn = `<button class="btn sm" data-act="start" data-i="${g.i}">Start ▶</button>`;
        else if (g.state === 'brewing') btn = `<button class="btn sm stop" data-act="stop" data-i="${g.i}">Stop ■</button>`;
        else btn = `<button class="btn sm" data-act="take" data-i="${g.i}">To tray ↓</button>`;
        return `<div class="group ${g.state}">
          <div class="gh"></div>
          <div class="pf ${g.state === 'empty' ? 'off' : ''}"><div class="pf-handle"></div></div>
          <div class="stream ${g.state === 'brewing' && g.t > 4 ? 'on' : ''}"></div>
          <div class="shot-glass"><div class="sg-fill" id="grp-fill-${g.i}"></div></div>
          <div class="readout"><span id="grp-t-${g.i}">0.0s</span><span id="grp-y-${g.i}">0.0g</span></div>
          ${g.state === 'done' && g.shot ? `<div class="shot-fb" style="color:${qColor(g.shot.q)}">${g.shot.fb}</div>` : ''}
          ${btn}
        </div>`;
      }).join('')}
    </div>
    <div class="m-drip"></div>
  </div>
  <div class="small center">${ready} puck${ready === 1 ? '' : 's'} ready at the grinders · target <b>36g</b> in <b>25–32s</b></div>
  ${last ? `<div class="card last-shot">Last shot: <span style="color:${qColor(last.q)}">${last.fb}</span></div>` : ''}
  <div class="card tray"><h3>Shot tray</h3><div class="tray-row">
    ${D.shots.length ? D.shots.map(s => cupIcon(s.q, `${qWord(s.q)}${s.age > 45 ? ' (stale)' : ''}`)).join('') : '<span class="muted small">Empty</span>'}
  </div></div>`;
}

// ---------------- Milk ----------------
function rMilk() {
  const D = G.day, auto = has('autosteam');
  const w0 = D.wands[0];
  let hint = '';
  if (w0.state === 'empty') hint = 'Pick a milk to fill a pitcher.';
  else if (w0.state === 'ready' || w0.state === 'steamed' || w0.state === 'steaming') hint = auto ? 'Pick a texture — the steamer does the rest.' : '<b>Aerate</b> early to build foam (more for cappuccino), then <b>Roll</b> to silk it. Stop at <b>60–65°C</b>.';
  if (G.save.day > 3) hint = '';
  setHint(hint);
  const milks = Gm.menuMilks();
  return D.wands.map(w => {
    let ctr = '';
    const id = 'w' + w.i;
    if (w.by) ctr = staffOverlay(w.by);
    else if (w.state === 'empty') ctr = `<div class="small">Fill a pitcher (${D.pit.clean} clean):</div><div class="btn-row">${milks.map(m => `<button class="btn sm" data-act="pitcher" data-i="${w.i}" data-milk="${m}" ${D.pit.clean ? '' : 'disabled'}>${MILKS[m].short}</button>`).join('')}</div>`;
    else if (w.state === 'auto') ctr = `<div class="working">Auto-steaming…</div>`;
    else {
      ctr = `<div class="small">${MILKS[w.milk].name}</div>`;
      if (auto && w.state === 'ready') ctr += `<div class="btn-row">${FOAM_TARGETS.map(f => `<button class="btn sm" data-act="autosteam" data-i="${w.i}" data-foam="${f.foam}">${f.label}</button>`).join('')}</div>`;
      else {
        ctr += `<div class="seg"><button class="${w.aerate ? 'on' : ''}" data-act="aerate" data-i="${w.i}" data-v="1">⬆ Aerate</button><button class="${!w.aerate ? 'on' : ''}" data-act="aerate" data-i="${w.i}" data-v="0">⬇ Roll</button></div>
          <button class="btn hold ${isHolding('steam', w.i) ? 'holding' : ''}" data-hold="steam" data-i="${w.i}">Hold to Steam</button>`;
      }
      ctr += `<div class="btn-row">${w.state === 'steamed' ? `<button class="btn sm" data-act="traypitcher" data-i="${w.i}">To tray →</button>` : ''}<button class="btn ghost sm" data-act="dumpwand" data-i="${w.i}">Dump</button></div>`;
    }
    return `<div class="wand card">
      <div class="wand-top">
        <div class="pitcher-wrap">${pitcherSVG(w, id)}</div>
        <div class="gauges">
          <div class="g-label">Temp <b id="${id}-temp">4°C</b></div>
          <div class="therm"><div class="zone" style="left:${58 / 90 * 100}%;width:${8 / 90 * 100}%"></div><i id="${id}-tfill"></i></div>
          <div class="g-label">Foam <b id="${id}-foamv">0%</b></div>
          <div class="foambar"><i id="${id}-ffill"></i>${FOAM_TARGETS.map(f => `<em style="left:${f.foam * 100}%">${f.label.split(' ')[0]}</em>`).join('')}</div>
        </div>
      </div>
      <div class="wand-ctr">${ctr}</div>
    </div>`;
  }).join('') + `
  <div class="card tray"><h3>Milk tray</h3><div class="tray-row">
    ${D.pitchers.length ? D.pitchers.map(p => `<span class="pitch-chip"><b>${MILKS[p.milk].short}</b> ${p.temp.toFixed(0)}° · ${Math.round(p.foam * 100)}% foam${p.forNum ? ` · for #${p.forNum}` : ''}</span>`).join('') : '<span class="muted small">Empty</span>'}
  </div></div>`;
}

// ---------------- Build ----------------
function rBuild() {
  const D = G.day, tk = Gm.activeTicket();
  if (!tk) { setHint(D.tickets.length ? 'Pick a ticket from the rail.' : 'No orders yet — take orders at the Counter.'); return `<div class="empty-state">${portrait('otter', 'happy')}<p>No ticket selected.</p></div>`; }
  const cup = tk.cup, spec = tk.spec, d = DRINKS[spec.drink];
  let hint = '';
  if (!cup) hint = 'Grab a mug to start this drink.';
  else if (Object.keys(spec.syrups).length && !Object.keys(cup.syrups).length) hint = 'Add syrup pumps first.';
  else if (!cup.shots.length) hint = 'Tap a shot from the tray to pour it in.';
  else if (d.water && !cup.water) hint = 'Add hot water.';
  else if (d.milk && !cup.milk) hint = 'Tap a milk pitcher to pour' + (spec.art ? ` — draw a <b>${ART[spec.art].name}</b>!` : '.');
  else hint = 'Add toppings/pastry if ordered, then <b>Serve</b>!';
  if (G.save.day > 3) hint = '';
  setHint(hint);
  const checks = Gm.cupChecks(tk);
  const can = !!cup;
  const syrups = Gm.menuSyrups().filter(k => k !== 'mocha' || has('mocha'));
  return `
  <div class="build">
    <div class="order card">
      <div class="order-head"><div class="oh-face">${portrait(tk.cust.species, tk.cust.mood)}</div>
        <div><b>#${tk.num} ${tk.cust.name}</b><div class="small">${d.name} · ${money(tk.price)}</div></div>
        ${spec.art ? `<div class="oh-art">${patternSVG(spec.art, 46)}</div>` : ''}
      </div>
      <ul class="checks">${checks.map(c => `<li class="${c.ok ? 'ok' : c.bad ? 'bad' : ''}">${c.ok ? '✓' : c.bad ? '✗' : '○'} ${c.label}</li>`).join('')}</ul>
    </div>
    <div class="cup-area">
      ${mugSVG(cup, spec)}
      ${cup?.milk?.img ? `<img class="art-thumb" src="${cup.milk.img}" alt="latte art"/>` : ''}
    </div>
    <div class="tools">
      <div class="tool-row">
        ${cup ? `<button class="btn ghost sm" data-act="trash">🗑 Trash</button>` : `<button class="btn" data-act="mug" ${D.mugs.clean ? '' : 'disabled'}>☕ Grab mug (${D.mugs.clean})</button>`}
        ${d.water || cup?.water ? `<button class="btn sm ${cup?.water ? 'on' : ''}" data-act="water" ${can ? '' : 'disabled'}>💧 Hot water</button>` : ''}
      </div>
      ${syrups.length ? `<div class="tool-label">Syrups</div><div class="tool-row">${syrups.map(k => `<button class="btn sm syr" style="--c:${SYRUPS[k].color};${SYRUPS[k].text ? 'color:' + SYRUPS[k].text : ''}" data-act="syrup" data-k="${k}" ${can ? '' : 'disabled'}>${SYRUPS[k].name}${cup?.syrups[k] ? ` ×${cup.syrups[k]}` : ''}</button>`).join('')}</div>` : ''}
      <div class="tool-label">Espresso shots</div>
      <div class="tool-row">${D.shots.length ? D.shots.map(s => `<button class="btn sm shot" data-act="addshot" data-id="${s.id}" ${can ? '' : 'disabled'}>${cupIcon(s.q, qWord(s.q))}</button>`).join('') : '<span class="muted small">No shots in tray — pull some at Brew.</span>'}</div>
      ${d.milk || D.pitchers.length ? `<div class="tool-label">Steamed milk</div>
      <div class="tool-row">${D.pitchers.length ? D.pitchers.map(p => `<button class="btn sm" data-act="pour" data-id="${p.id}" ${Gm.canPour() ? '' : 'disabled'}>🫗 ${MILKS[p.milk].short} ${p.temp.toFixed(0)}° ${Math.round(p.foam * 100)}%${p.forNum ? ` #${p.forNum}` : ''}</button>`).join('') : '<span class="muted small">No milk in tray — steam some at Milk.</span>'}</div>` : ''}
      ${Gm.menuToppings().length ? `<div class="tool-label">Toppings</div><div class="tool-row">${Gm.menuToppings().map(k => `<button class="btn sm ${cup?.toppings.includes(k) ? 'on' : ''}" data-act="topping" data-k="${k}" ${can ? '' : 'disabled'}>${TOPPINGS[k].icon} ${TOPPINGS[k].name}</button>`).join('')}</div>` : ''}
      ${has('oven') ? `<div class="tool-label">Pastry case</div><div class="tool-row">${Gm.menuPastries().map(k => { const n = D.case[k]?.length || 0; return `<button class="btn sm ${cup?.pastry?.type === k ? 'on' : ''}" data-act="pastry" data-k="${k}" ${can && n ? '' : 'disabled'}>${PASTRIES[k].icon} ×${n}</button>`; }).join('')}</div>` : ''}
    </div>
    <button class="btn big serve" data-act="serve" ${can ? '' : 'disabled'}>Serve to ${tk.cust.name} →</button>
  </div>`;
}

// ---------------- Bake ----------------
function rBake() {
  const D = G.day;
  setHint(G.save.day > 4 ? '' : 'Put pastries in, and take them out when the bar is in the <b>golden</b> zone.');
  const pas = Gm.menuPastries();
  return `<div class="oven">
    <div class="oven-title">🔥 Oven</div>
    ${D.oven.map(o => {
      let ctr;
      if (o.by) ctr = staffOverlay(o.by);
      else if (o.state === 'empty') ctr = `<div class="btn-row">${pas.map(k => `<button class="btn sm" data-act="ovenput" data-i="${o.i}" data-k="${k}">${PASTRIES[k].icon} ${PASTRIES[k].name.split(' ').pop()}</button>`).join('')}</div>`;
      else ctr = `<button class="btn sm" data-act="oventake" data-i="${o.i}">Take out</button>`;
      return `<div class="tray-slot card">
        <div class="slot-win"><span class="pastry-ico" id="ov-ico-${o.i}">${o.type ? PASTRIES[o.type].icon : ''}</span></div>
        <div class="slot-body">
          ${o.type ? `<div class="bake-bar"><div class="zone" style="left:${0.9 / 1.5 * 100}%;width:${0.25 / 1.5 * 100}%"></div><i id="ov-p-${o.i}"></i></div><div class="small" id="ov-s-${o.i}"></div>` : '<div class="small muted">Empty tray</div>'}
          ${ctr}
        </div>
      </div>`;
    }).join('')}
  </div>
  <div class="card case"><h3>Pastry case</h3><div class="case-row">
    ${pas.map(k => { const l = D.case[k] || []; return `<div class="case-item"><span class="ci-ico">${PASTRIES[k].icon}</span><b>×${l.length}</b>${l.length ? `<span class="small" style="color:${qColor(Math.max(...l))}">${qWord(Math.max(...l))}</span>` : ''}</div>`; }).join('')}
  </div></div>`;
}

// ---------------- Sink ----------------
function rSink() {
  const D = G.day, w = D.washer;
  setHint(G.save.day > 4 ? '' : 'Grab a dirty dish, then rub the sink to scrub it clean.');
  return `<div class="sink-stats">
    <div class="card stat"><span>☕</span><b>${D.mugs.clean}</b> clean · <b class="${D.mugs.dirty ? 'warn' : ''}">${D.mugs.dirty}</b> dirty mugs</div>
    <div class="card stat"><span>🫗</span><b>${D.pit.clean}</b> clean · <b class="${D.pit.dirty ? 'warn' : ''}">${D.pit.dirty}</b> dirty pitchers</div>
  </div>
  <div class="sink card">
    ${D.sink.item ? `
      <div class="rub-pad sink-pad" data-rub="scrub"><div class="sink-item">${D.sink.item === 'mug' ? '☕' : '🫗'}</div><div class="bubbles" id="sink-bub"></div><span>Rub to scrub!</span></div>
      <div class="mini-meter wide"><i id="sink-scrub"></i></div>`
    : `<div class="sink-basin">🚰</div>
      <div class="btn-row">
        <button class="btn" data-act="sink" data-k="mug" ${D.mugs.dirty ? '' : 'disabled'}>Wash a mug</button>
        <button class="btn" data-act="sink" data-k="pit" ${D.pit.dirty ? '' : 'disabled'}>Wash a pitcher</button>
      </div>`}
  </div>
  ${has('dishwasher') ? `<div class="card washer"><h3>🫧 Dishwasher</h3>
    ${w.running ? `<div class="mini-meter wide"><i id="washer-p"></i></div><div class="small">Washing ${w.mugs + w.pit} dishes…</div>`
      : `<button class="btn" data-act="washer" ${D.mugs.dirty + D.pit.dirty ? '' : 'disabled'}>Load & run (${D.mugs.dirty + D.pit.dirty} dishes)</button>`}
  </div>` : ''}`;
}

// ================= Live updates =================
export function live() {
  const D = G.day;
  if (!D) return;
  const s = G.save;
  $('tb-money').textContent = money(s.money);
  $('tb-clock').textContent = D.closed ? 'Closed' : clock(D.t, D.length);
  $('tb-dayfill').style.width = Math.min(100, D.t / D.length * 100) + '%';
  $('tb-rep').textContent = '★ ' + Math.round(s.rep);
  for (const t of D.tickets) {
    const el = $('tkp-' + t.id);
    if (!el) continue;
    const pm = SPECIES[t.cust.species].patience * (1 + 0.12 * counts().decor);
    const v = clamp(1 - (D.t - t.created) / (240 * pm));
    el.style.width = v * 100 + '%';
    el.style.background = v > 0.5 ? 'var(--good)' : v > 0.25 ? 'var(--ok)' : 'var(--bad)';
  }
  // badges
  const badge = (id, n) => { const el = $('badge-' + id); if (el) { el.textContent = n || ''; el.style.display = n ? '' : 'none'; } };
  badge('counter', D.queue.length);
  badge('grind', D.bays.filter(b => b.state === 'tamped').length);
  badge('brew', D.groups.filter(g => g.state === 'done').length);
  badge('milk', D.wands.filter(w => w.state === 'steamed').length);
  badge('build', D.tickets.length);
  badge('bake', D.oven.filter(o => o.state === 'baking' && o.p >= 0.9).length);
  badge('sink', D.mugs.dirty + D.pit.dirty);

  const st = UI.station;
  if (st === 'counter') {
    const f = D.queue[0], el = $('front-pat');
    if (f && el) { const v = clamp(1 - f.wait / f.patience); el.style.width = v * 100 + '%'; el.style.background = v > 0.4 ? 'var(--good)' : 'var(--bad)'; }
  } else if (st === 'grind') {
    for (const b of D.bays) {
      const d = $('bay-dose-' + b.i);
      if (d) { d.textContent = b.dose.toFixed(1); d.parentElement.style.color = b.state === 'empty' ? '' : Math.abs(b.dose - TARGET_DOSE) <= 0.5 ? 'var(--good)' : b.dose > TARGET_DOSE ? 'var(--bad)' : ''; }
      const di = $('bay-dist-' + b.i); if (di) di.style.width = b.dist * 100 + '%';
      const wl = $('bay-wdtl-' + b.i); if (wl) wl.style.opacity = 1 - b.dist;
      const n = $('bay-tamp-' + b.i); if (n) n.style.left = (b.tampP / 30 * 100) + '%';
    }
  } else if (st === 'brew') {
    for (const g of D.groups) {
      const t = $('grp-t-' + g.i), y = $('grp-y-' + g.i), f = $('grp-fill-' + g.i);
      if (!t) continue;
      t.textContent = g.t.toFixed(1) + 's';
      y.textContent = g.y.toFixed(1) + 'g';
      f.style.height = Math.min(100, g.y / 45 * 100) + '%';
      y.style.color = g.state === 'brewing' && Math.abs(g.y - 36) <= 2 ? 'var(--good)' : '';
    }
  } else if (st === 'milk') {
    for (const w of D.wands) {
      const id = 'w' + w.i;
      const te = $(id + '-temp');
      if (!te) continue;
      te.textContent = w.temp.toFixed(0) + '°C';
      te.style.color = w.temp > 70 ? 'var(--bad)' : w.temp >= 58 ? 'var(--good)' : '';
      $(id + '-tfill').style.width = Math.min(100, w.temp / 90 * 100) + '%';
      $(id + '-foamv').textContent = Math.round(w.foam * 100) + '%';
      $(id + '-ffill').style.width = w.foam * 100 + '%';
      const milk = $(id + '-milk'), foam = $(id + '-foam');
      if (milk && foam) {
        const fh = w.foam * 34; // foam expands volume
        const top = 62 - fh;
        foam.setAttribute('y', top); foam.setAttribute('height', fh);
        milk.setAttribute('y', 62);
      }
    }
  } else if (st === 'bake') {
    for (const o of D.oven) {
      const p = $('ov-p-' + o.i);
      if (!p) continue;
      p.style.width = Math.min(100, o.p / 1.5 * 100) + '%';
      const ico = $('ov-ico-' + o.i);
      ico.style.filter = `brightness(${1.25 - Math.min(1.5, o.p) * 0.45}) saturate(${0.6 + o.p * 0.5})`;
      const s2 = $('ov-s-' + o.i);
      s2.textContent = o.p < 0.9 ? 'Baking…' : o.p <= 1.15 ? '✨ Golden! Take it out' : o.p < 1.35 ? 'Getting dark…' : '🔥 Burnt!';
      s2.style.color = o.p < 0.9 ? '' : o.p <= 1.15 ? 'var(--good)' : 'var(--bad)';
    }
  } else if (st === 'sink') {
    const sc = $('sink-scrub'); if (sc) sc.style.width = D.sink.scrub * 100 + '%';
    const wp = $('washer-p'); if (wp) wp.style.width = (1 - D.washer.t / 14) * 100 + '%';
  }
  // results cards & toasts
  renderResults();
  renderToasts();
}

function renderResults() {
  const box = $('results');
  if (!box) return;
  const now = performance.now();
  const r = G.results[0];
  if (r && now - r.t > 5200) { G.results.shift(); box.innerHTML = ''; return; }
  if (r && !box.dataset.shown?.includes(String(r.t))) {
    box.dataset.shown = String(r.t);
    box.innerHTML = `<div class="result-card" data-act="dismissresult">
      <div class="rc-face">${portrait(r.cust.species, r.cust.mood)}</div>
      <div class="rc-body">
        <div class="rc-stars">${'★'.repeat(r.stars)}<span>${'★'.repeat(5 - r.stars)}</span> <b>${r.score}</b></div>
        <div class="rc-comps">${r.comps.map(c => `<div class="rc-c"><span>${c.k}</span><div class="mini-meter"><i style="width:${c.v * 100}%;background:${qColor(c.v)}"></i></div></div>`).join('')}</div>
        ${r.issues.length ? `<div class="rc-issues">${r.issues.slice(0, 3).join(' · ')}</div>` : ''}
        <div class="rc-money">+${money(r.price)} <span class="tip">${r.tip ? '+ ' + money(r.tip) + ' tip' : ''}</span></div>
      </div>
      ${r.img ? `<img class="rc-art" src="${r.img}"/>` : ''}
    </div>`;
  } else if (!r && box.innerHTML) box.innerHTML = '';
}

function renderToasts() {
  if (!G.toasts.length) return;
  const t = G.toasts.shift();
  const el = document.createElement('div');
  el.className = 'toast ' + t.kind;
  el.textContent = t.msg;
  document.getElementById('toasts').appendChild(el);
  if (t.kind === 'bad') sfx.bad();
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3200);
}

// ================= Overlays =================
export function modal(html, cls = '') {
  const o = $('overlay');
  o.className = 'show ' + cls;
  o.innerHTML = `<div class="modal">${html}</div>`;
}
export function closeModal() { const o = $('overlay'); o.className = ''; o.innerHTML = ''; }

export function showTitle() {
  G.paused = true;
  const s = Gm.loadSave();
  const parade = ['otter', 'highland', 'fox', 'macaw', 'tortoise', 'chinchilla', 'bullfrog', 'emu'];
  modal(`
    <div class="title-screen">
      <div class="logo"><span>Critter</span><span>Grounds</span></div>
      <div class="tagline">a cozy critter coffee bar</div>
      <div class="parade">${parade.map((p, i) => `<div style="animation-delay:${i * 0.15}s">${portrait(p, 'happy')}</div>`).join('')}</div>
      ${s ? `<button class="btn big" data-act="continue">Continue — Day ${s.day}</button>` : ''}
      <button class="btn ${s ? 'ghost' : 'big'}" data-act="newgame">${s ? 'New game' : 'Start a new café'}</button>
      <button class="btn ghost" data-act="howto">How to play</button>
      <div class="small muted">Tip: on iPhone, tap Share → “Add to Home Screen” to install.</div>
    </div>`, 'full');
}

export function showHowTo(back = 'title') {
  modal(`
    <h2>How to play</h2>
    <div class="howto">
      <p><b>🧾 Counter</b> — take orders. Each order becomes a ticket on the rail at the top. Tap a ticket to make it active.</p>
      <p><b>⚙️ Grind</b> — hold to grind until the scale reads <b>18g</b>. Rub the puck to stir (WDT) for even extraction, then hold to tamp and release in the green zone.</p>
      <p><b>☕ Brew</b> — lock in the puck, start the shot, and stop at <b>~36g</b>. If it got there in under 25s, grind <b>finer</b> (lower number). Over 32s? Grind <b>coarser</b>. Beans change daily!</p>
      <p><b>🥛 Milk</b> — fill a pitcher, <b>Aerate</b> while cold to build foam (lots for cappuccino, a little for latte, barely any for flat white), then <b>Roll</b> to make it silky. Stop at 60–65°C.</p>
      <p><b>🎨 Build</b> — grab a mug, add syrup, shots, water or milk. Pouring milk opens the latte-art canvas: hold still to grow a blob, drag to draw lines. Fill the dotted shape!</p>
      <p><b>🥐 Bake</b> & <b>🧽 Sink</b> — bake pastries (pull them in the golden zone) and keep mugs & pitchers clean.</p>
      <p><b>Multitask!</b> Shots keep pulling and pastries keep baking while you work elsewhere. Upgrade to more grinders, groups and wands to make several drinks at once — or hire critter staff (👥) and assign them tasks.</p>
    </div>
    <button class="btn big" data-act="${back === 'title' ? 'title' : 'resume'}">Got it</button>`);
}

export function showDayIntro() {
  const s = G.save, D = G.day;
  G.paused = true;
  const c = counts();
  const tips = s.day === 1 ? `
    <ol class="intro-steps">
      <li>Take an order at the <b>Counter</b>.</li>
      <li><b>Grind</b> 18g, stir, tamp.</li>
      <li><b>Brew</b>: stop at ~36g.</li>
      <li><b>Milk</b> (for lattes/cappuccinos).</li>
      <li><b>Build</b> the drink and serve!</li>
    </ol>` : `<div class="intro-gear">⚙️×${c.grinders} grinders · ☕×${c.groups} groups · 🥛×${c.wands} wands${c.ovenSlots ? ` · 🔥×${c.ovenSlots} trays` : ''}</div>`;
  const staff = s.staff.length ? `<div class="small">Staff: ${s.staff.map(st => `${st.name} (${STAFF_TASKS[st.task].icon} ${STAFF_TASKS[st.task].name})`).join(', ')}</div>` : '';
  modal(`
    <h2>Day ${s.day}</h2>
    <div class="bean-card">🫘 Today’s beans: <b>${s.bean}</b>${has('gbw') ? '<div class="small">Your grind-by-weight grinders will dial in automatically.</div>' : '<div class="small">New beans may need a different grind setting. Watch your shot times!</div>'}</div>
    ${tips}${staff}
    <button class="btn big" data-act="beginday">Open the shop ☀️</button>`);
}

function showPause() {
  G.paused = true;
  modal(`<h2>Paused</h2>
    <button class="btn big" data-act="resume">Resume</button>
    <button class="btn ghost" data-act="howto2">How to play</button>
    <button class="btn ghost" data-act="mute">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
    <button class="btn ghost" data-act="quit">Quit to title <span class="small">(today’s progress is lost)</span></button>`);
}

function staffCard(st, inShop) {
  const job = Gm.staffJob(st.id);
  const tasks = Object.entries(STAFF_TASKS).filter(([, t]) => !t.req || has(t.req));
  return `<div class="staff-card card">
    <div class="sc-head"><div class="sc-face">${staffPortrait(st.species)}</div>
      <div><b>${st.name}</b> <span class="small">${SPECIES[st.species].label}</span><div class="small">Skill ${'⭐'.repeat(st.level)} · wage ${money(Gm.wageOf(st))}/day</div>
      ${job ? `<div class="small good">${job.label}…</div>` : ''}</div></div>
    <div class="task-grid">${tasks.map(([k, t]) => `<button class="task ${st.task === k ? 'on' : ''}" data-act="assign" data-id="${st.id}" data-k="${k}" title="${t.desc}">${t.icon}<span>${t.name}</span></button>`).join('')}</div>
    <div class="small muted">${STAFF_TASKS[st.task].desc}</div>
    ${inShop ? `<div class="btn-row">${st.level < 3 ? `<button class="btn sm" data-act="train" data-id="${st.id}" ${G.save.money >= Gm.TRAIN_COST(st.level) ? '' : 'disabled'}>Train (${money(Gm.TRAIN_COST(st.level))})</button>` : ''}<button class="btn ghost sm" data-act="fire" data-id="${st.id}">Let go</button></div>` : ''}
  </div>`;
}

function showStaff() {
  G.paused = true;
  const s = G.save;
  modal(`<h2>Staff</h2>
    ${s.staff.length ? s.staff.map(st => staffCard(st, false)).join('') : '<p class="muted">No staff yet. Hire critters in the shop between days!</p>'}
    <button class="btn big" data-act="resume">Back to work</button>`);
}

export function showSummary(sum) {
  const stars = sum.avgStars;
  modal(`<h2>Day ${sum.day} complete!</h2>
    <div class="summary">
      <div class="sum-row"><span>Customers served</span><b>${sum.served}</b></div>
      <div class="sum-row"><span>Walked out / unserved</span><b class="${sum.lost ? 'warn' : ''}">${sum.lost}</b></div>
      <div class="sum-row"><span>Average rating</span><b>${stars ? stars.toFixed(1) + ' ★' : '—'}</b></div>
      <div class="sum-row"><span>Sales</span><b>${money(sum.earned)}</b></div>
      <div class="sum-row"><span>Tips</span><b class="good">${money(sum.tips)}</b></div>
      ${sum.wages ? `<div class="sum-row"><span>Staff wages</span><b class="warn">−${money(sum.wages)}</b></div>` : ''}
      <div class="sum-row total"><span>Net</span><b>${money(sum.net)}</b></div>
      <div class="sum-row"><span>Reputation</span><b>★ ${Math.round(sum.rep)}</b></div>
    </div>
    <button class="btn big" data-act="shop">Visit the shop 🛒</button>`);
}

export function showShop() {
  G.paused = true;
  const s = G.save;
  const tabs = [['equip', '⚙️ Gear'], ['menu', '📋 Menu'], ['art', '🎨 Art'], ['staff', '👥 Staff'], ['decor', '🪴 Decor']];
  let body = '';
  if (UI.shopTab === 'staff') {
    body = `<div class="small">Staff are paid at the end of each day. Up to 4 critters.</div>
      ${s.staff.map(st => staffCard(st, true)).join('')}
      <h3>Applicants</h3>
      ${(s.candidates || []).map(c => `<div class="card cand"><div class="sc-face">${staffPortrait(c.species)}</div>
        <div class="cand-info"><b>${c.name}</b> <span class="small">${SPECIES[c.species].label}</span><div class="small">Skill ${'⭐'.repeat(c.level)} · wage ${money(Gm.wageOf(c))}/day</div></div>
        <button class="btn sm" data-act="hire" data-id="${c.id}" ${s.money >= Gm.HIRE_COST * c.level && s.staff.length < 4 ? '' : 'disabled'}>Hire ${money(Gm.HIRE_COST * c.level)}</button></div>`).join('') || '<p class="muted small">No applicants today.</p>'}`;
  } else {
    body = UPGRADES.filter(u => u.cat === UI.shopTab).map(u => {
      const st = Gm.upgradeState(u);
      const extra = u.cat === 'art' ? patternSVG(u.id.replace('art_', ''), 40) : `<span class="u-ico">${u.icon}</span>`;
      return `<div class="card upg ${st}">
        ${extra}
        <div class="u-info"><b>${u.name}</b><div class="small">${u.desc}</div>${st === 'locked' ? `<div class="small muted">Requires ${UPGRADES.find(x => x.id === u.req).name}</div>` : ''}</div>
        ${st === 'owned' ? '<span class="owned">✓ Owned</span>' : `<button class="btn sm" data-act="buy" data-id="${u.id}" ${st === 'buy' ? '' : 'disabled'}>${money(u.cost)}</button>`}
      </div>`;
    }).join('');
  }
  modal(`
    <div class="shop-head"><h2>Shop</h2><div class="shop-money">${money(s.money)}</div></div>
    <div class="shop-tabs">${tabs.map(([k, l]) => `<button class="${UI.shopTab === k ? 'on' : ''}" data-act="shoptab" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="shop-body">${body}</div>
    <button class="btn big" data-act="nextday">Open Day ${s.day} ➜</button>`, 'full shop');
}

// ================= Input =================
function onAct(act, ds) {
  const D = G.day;
  const i = ds.i !== undefined ? +ds.i : undefined;
  switch (act) {
    // meta
    case 'newgame':
      if (Gm.loadSave() && !confirm('Start over? Your current café will be erased.')) return;
      G.save = Gm.newSave(); Gm.persist(); startFreshDay(); break;
    case 'continue': G.save = Gm.loadSave(); startFreshDay(); break;
    case 'howto': showHowTo('title'); break;
    case 'howto2': showHowTo('game'); break;
    case 'title': showTitle(); break;
    case 'beginday': closeModal(); G.paused = false; UI.station = 'counter'; Gm.markDirty(); break;
    case 'pause': showPause(); break;
    case 'resume': closeModal(); G.paused = false; Gm.markDirty(); break;
    case 'mute': setMuted(!isMuted()); showPause(); break;
    case 'quit': G.day = null; showTitle(); break;
    case 'staff': showStaff(); break;
    case 'assign': Gm.assign(ds.id, ds.k); if (G.day) showStaff(); else showShop(); break;
    case 'train': Gm.train(ds.id) && sfx.cash(); showShop(); break;
    case 'fire': if (confirm('Let this critter go?')) { Gm.fire(ds.id); } showShop(); break;
    case 'hire': Gm.hire(ds.id) && sfx.cash(); showShop(); break;
    case 'buy': if (Gm.buyUpgrade(ds.id)) sfx.cash(); showShop(); break;
    case 'shoptab': UI.shopTab = ds.k; showShop(); break;
    case 'shop': showShop(); break;
    case 'nextday': startFreshDay(); break;
    case 'endday': {
      if ((D.tickets.length || D.queue.length) && !confirm('Close now? Customers still waiting will leave unhappy.')) return;
      finishDay(); break;
    }
    case 'dismissresult': G.results.shift(); $('results').innerHTML = ''; break;
    // nav
    case 'go': UI.station = ds.st; Gm.markDirty(); break;
    case 'ticket': if (ds.id && ds.id !== 'undefined') { Gm.selectTicket(+ds.id); if (UI.station === 'counter') UI.station = 'build'; } break;
    // counter
    case 'order': { const tk = Gm.takeOrder(); if (tk) sfx.pop(); break; }
    // grind
    case 'dial': Gm.dial(i, +ds.d); break;
    case 'gbw': Gm.gbwGrind(i); break;
    case 'dump': Gm.dumpBay(i); break;
    case 'autotamp': Gm.autoTamp(i); break;
    // brew
    case 'load': Gm.loadGroup(i) && sfx.click(); break;
    case 'start': Gm.startShot(i); break;
    case 'stop': Gm.stopShot(i); break;
    case 'take': Gm.takeShot(i); sfx.pop(); break;
    // milk
    case 'pitcher': Gm.addPitcher(i, ds.milk); break;
    case 'aerate': D.wands[i].aerate = ds.v === '1'; Gm.markDirty(); break;
    case 'autosteam': Gm.autoSteam(i, +ds.foam); break;
    case 'traypitcher': Gm.trayPitcher(i); sfx.pop(); break;
    case 'dumpwand': Gm.dumpWand(i); break;
    // build
    case 'mug': Gm.grabMug(); sfx.click(); break;
    case 'trash': Gm.trashCup(); break;
    case 'water': Gm.addWater(); break;
    case 'syrup': Gm.addSyrup(ds.k); sfx.click(); break;
    case 'addshot': Gm.addShot(+ds.id); sfx.pop(); break;
    case 'topping': Gm.toggleTopping(ds.k); break;
    case 'pastry': Gm.addPastry(ds.k); break;
    case 'pour': startPour(+ds.id); break;
    case 'serve': { const r = Gm.serve(); if (r) { r.stars >= 3 ? sfx.cash() : sfx.bad(); } break; }
    // bake / sink
    case 'ovenput': Gm.ovenPut(i, ds.k); break;
    case 'oventake': Gm.ovenTake(i); sfx.pop(); break;
    case 'sink': Gm.sinkGrab(ds.k); break;
    case 'washer': Gm.runWasher(); break;
  }
}

function startPour(pid) {
  const D = G.day, tk = Gm.activeTicket();
  const p = D.pitchers.find(x => x.id === pid);
  if (!tk || !p) return;
  if (!Gm.canPour()) { Gm.toast('Add espresso to the mug first!', 'bad'); return; }
  const o = $('overlay');
  o.className = 'show pour';
  openPour(o, {
    target: tk.spec.art, targetName: tk.spec.art ? ART[tk.spec.art].name : '',
    milkColor: MILKS[p.milk].color, foam: p.foam,
    onDone: res => { closeModal(); Gm.finishPour(pid, res); sfx.pop(); },
  });
}

function startFreshDay() {
  closeModal();
  Gm.startDay();
  renderShell();
  UI.station = 'counter';
  Gm.markDirty();
  showDayIntro();
}

function finishDay() {
  const sum = Gm.endDay();
  sfx.ding();
  showSummary(sum);
}

const HOLD = {
  grind: { tick: (i, dt) => Gm.grindHold(i, dt), end: () => {} },
  tamp: { tick: (i, dt) => Gm.tampHold(i, dt), end: i => Gm.tampRelease(i) },
  steam: { tick: (i, dt) => Gm.steamHold(i, dt), end: i => Gm.steamRelease(i) },
};

export function initInput() {
  document.addEventListener('click', e => {
    unlockAudio();
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    onAct(el.dataset.act, el.dataset);
  });
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-hold]');
    if (h && !h.disabled) {
      e.preventDefault();
      unlockAudio();
      UI.holds.set(e.pointerId, { act: h.dataset.hold, i: +h.dataset.i });
      h.classList.add('holding');
      try { h.releasePointerCapture?.(e.pointerId); } catch (err) { /* ignore */ }
    }
    const r = e.target.closest('[data-rub]');
    if (r) {
      e.preventDefault();
      UI.rubs.set(e.pointerId, { act: r.dataset.rub, i: +(r.dataset.i || 0), x: e.clientX, y: e.clientY });
    }
  }, { passive: false });
  window.addEventListener('pointermove', e => {
    const r = UI.rubs.get(e.pointerId);
    if (!r) return;
    const d = Math.hypot(e.clientX - r.x, e.clientY - r.y);
    r.x = e.clientX; r.y = e.clientY;
    if (r.act === 'wdt') Gm.rubBay(r.i, d);
    else if (r.act === 'scrub') Gm.rubSink(d);
  });
  const end = e => {
    const h = UI.holds.get(e.pointerId);
    if (h) {
      UI.holds.delete(e.pointerId);
      HOLD[h.act].end(h.i);
      document.querySelectorAll('.holding').forEach(el => { if (!isHolding(el.dataset.hold, +el.dataset.i)) el.classList.remove('holding'); });
      Gm.markDirty();
    }
    UI.rubs.delete(e.pointerId);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  // Stop iOS double-tap zoom / context menu
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.day && !G.paused) showPause(); });
}

export function frameInput(dt) {
  for (const h of UI.holds.values()) HOLD[h.act].tick(h.i, dt);
}

export function frameSound() {
  const fx = G.fx;
  fx.grind ? startLoop('grind') : stopLoop('grind');
  fx.steam ? startLoop('steam') : stopLoop('steam');
  fx.brew ? startLoop('brew') : stopLoop('brew');
  if (fx.door) sfx.door();
  if (fx.ding) sfx.ding();
  G.fx = {};
}

export function checkDayEnd() {
  if (G.day && !G.paused && Gm.dayOver() && !$('overlay').classList.contains('show')) finishDay();
}
