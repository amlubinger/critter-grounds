// Core game state, simulation and actions. No DOM here.
import {
  TARGET_DOSE, TARGET_YIELD, SAVE_KEY, SPECIES, GREETINGS, DRINKS, MILKS, SYRUPS, TOPPINGS, PASTRIES, ART, BEANS,
  UPGRADES, STAFF_SPECIES,
} from './data.js';
import { plainCupImage } from './art.js';

export const G = { save: null, day: null, paused: false, dirty: true, toasts: [], results: [], fx: {} };

// ---------- helpers ----------
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const money = v => (v < 0 ? '-$' : '$') + Math.abs(v).toFixed(2);
const chance = p => Math.random() < p;
let uid = 1;
const nextId = () => uid++;

export function markDirty() { G.dirty = true; }
export function toast(msg, kind = '') { G.toasts.push({ msg, kind, t: performance.now() }); }

// ---------- save ----------
export function newSave() {
  return {
    version: 1, money: 40, day: 1, owned: [], staff: [], rep: 50,
    dials: [10, 10, 10], ideal: 12, bean: BEANS[0],
    stats: { served: 0, earned: 0, bestDay: 0, fiveStars: 0 },
    candidates: null, lastSummary: null,
  };
}
export function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.version === 1) return s;
  } catch (e) { /* ignore */ }
  return null;
}
export function persist() { if (G.save) localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); }

export const has = id => !!G.save && G.save.owned.includes(id);
export function counts() {
  return {
    grinders: 1 + has('grinder2') + has('grinder3'),
    groups: 1 + has('machine2') + has('machine3'),
    wands: 1 + has('wand2'),
    ovenSlots: has('oven_big') ? 4 : has('oven') ? 2 : 0,
    mugs: 6 + 3 * has('mugs1') + 3 * has('mugs2'),
    pitchers: 3 + 2 * has('pitchers1'),
    decor: has('decor1') + has('decor2') + has('decor3') + has('decor4'),
  };
}
const unlocked = item => !!(item.starter || (item.unlock && has(item.unlock)));
export const menuDrinks = () => Object.keys(DRINKS).filter(k => unlocked(DRINKS[k]));
export const menuMilks = () => Object.keys(MILKS).filter(k => unlocked(MILKS[k]));
export const menuSyrups = () => Object.keys(SYRUPS).filter(k => unlocked(SYRUPS[k]));
export const menuToppings = () => Object.keys(TOPPINGS).filter(k => unlocked(TOPPINGS[k]));
export const menuPastries = () => Object.keys(PASTRIES).filter(k => unlocked(PASTRIES[k]));
export const menuArt = () => Object.keys(ART).filter(k => unlocked(ART[k]));

export function upgradeState(u) {
  if (has(u.id)) return 'owned';
  if (u.req && !has(u.req)) return 'locked';
  return G.save.money >= u.cost ? 'buy' : 'poor';
}
export function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || upgradeState(u) !== 'buy') return false;
  G.save.money -= u.cost;
  G.save.owned.push(id);
  persist();
  return true;
}

// ---------- staff ----------
export const wageOf = s => 26 + 14 * (s.level - 1);
export const HIRE_COST = 60;
export const TRAIN_COST = lvl => 90 + 70 * (lvl - 1);
export function makeCandidates() {
  const used = new Set(G.save.staff.map(s => s.name));
  const out = [];
  while (out.length < 3) {
    const sp = pick(STAFF_SPECIES);
    const name = pick(SPECIES[sp].names);
    if (used.has(name)) continue;
    used.add(name);
    out.push({ id: 's' + Date.now().toString(36) + out.length, name, species: sp, level: chance(0.25) ? 2 : 1, task: 'none' });
  }
  return out;
}
export function hire(cid) {
  const s = G.save;
  const c = (s.candidates || []).find(x => x.id === cid);
  if (!c) return false;
  const cost = HIRE_COST * c.level;
  if (s.money < cost || s.staff.length >= 4) return false;
  s.money -= cost;
  s.staff.push(c);
  s.candidates = s.candidates.filter(x => x !== c);
  persist();
  return true;
}
export function train(sid) {
  const st = G.save.staff.find(x => x.id === sid);
  if (!st || st.level >= 3 || G.save.money < TRAIN_COST(st.level)) return false;
  G.save.money -= TRAIN_COST(st.level);
  st.level++;
  persist();
  return true;
}
export function fire(sid) {
  G.save.staff = G.save.staff.filter(x => x.id !== sid);
  if (G.day) delete G.day.staff[sid];
  persist();
}
export function assign(sid, task) {
  const st = G.save.staff.find(x => x.id === sid);
  if (!st) return;
  st.task = task;
  persist();
}

// ---------- day setup ----------
export function startDay() {
  const s = G.save, c = counts();
  if (s.day > 1) s.ideal = clamp(s.ideal + randInt(-2, 2), 6, 15);
  s.bean = s.day === 1 ? BEANS[0] : pick(BEANS);
  G.day = {
    t: 0, length: 300, closed: false, nextArrival: 3, ticketSeq: 0,
    queue: [], waiting: [], leaving: [], tickets: [], active: null, lastOrder: null,
    bays: Array.from({ length: c.grinders }, (_, i) => ({ i, dial: s.dials[i] ?? 9, dose: 0, g: 9, state: 'empty', dist: 0, tampP: 0, tampQ: 0, puckQ: 0, by: null, timer: 0 })),
    groups: Array.from({ length: c.groups }, (_, i) => ({ i, state: 'empty', puck: null, t: 0, y: 0, t36: 28, shot: null, auto: false, by: null })),
    shots: [],
    wands: Array.from({ length: c.wands }, (_, i) => ({ i, state: 'empty', milk: 'whole', temp: 4, foam: 0, silk: 0, aerate: true, autoT: 0, autoFoam: 0, by: null })),
    pitchers: [],
    oven: Array.from({ length: c.ovenSlots }, (_, i) => ({ i, state: 'empty', type: null, p: 0, by: null })),
    case: {},
    mugs: { clean: c.mugs, dirty: 0, total: c.mugs },
    pit: { clean: c.pitchers, dirty: 0, total: c.pitchers },
    sink: { item: null, scrub: 0 },
    washer: { running: false, t: 0, mugs: 0, pit: 0 },
    returns: [], earned: 0, tips: 0, served: 0, lost: 0, starsSum: 0, staff: {}, lastShot: null,
  };
  G.paused = false;
  markDirty();
}

function patienceMult() {
  return 1 + 0.12 * counts().decor + (G.save.rep - 50) / 250;
}
function arrivalInterval() {
  const s = G.save, c = counts();
  const base = Math.max(10, 44 - s.day * 2.6 - c.decor * 2 - (s.rep - 50) * 0.1 - G.save.staff.length * 1.5);
  return base * rand(0.7, 1.3);
}

function spawnCustomer() {
  const D = G.day;
  const sp = pick(Object.keys(SPECIES));
  const cust = {
    id: nextId(), species: sp, name: pick(SPECIES[sp].names), wait: 0,
    patience: 75 * SPECIES[sp].patience * patienceMult(), mood: 'neutral', state: 'line', by: null,
    greet: pick(GREETINGS),
  };
  D.queue.push(cust);
  G.fx.door = true;
  markDirty();
}

function makeOrder() {
  const drink = pick(menuDrinks());
  const d = DRINKS[drink];
  const spec = { drink, shots: chance(drink === 'espresso' ? 0.35 : 0.18) ? 2 : 1, milk: null, syrups: {}, art: null, topping: null, pastry: null };
  if (d.milk) {
    const alts = menuMilks().filter(m => m !== 'whole');
    spec.milk = alts.length && chance(0.3) ? pick(alts) : 'whole';
  }
  if (d.sauce) spec.syrups[d.sauce] = 2;
  const syr = menuSyrups().filter(k => k !== 'mocha');
  if (drink !== 'espresso' && syr.length && chance(0.35)) spec.syrups[pick(syr)] = randInt(1, 3);
  if (d.art && chance(0.7)) spec.art = pick(menuArt());
  const tops = menuToppings();
  if (d.milk && tops.length && chance(0.3)) spec.topping = pick(tops);
  const pas = menuPastries();
  if (pas.length && chance(0.4)) spec.pastry = pick(pas);
  return spec;
}

export function priceOf(spec) {
  let p = DRINKS[spec.drink].price;
  if (spec.shots > 1) p += 0.75;
  if (spec.milk && spec.milk !== 'whole') p += MILKS[spec.milk].price || 0;
  p += Object.keys(spec.syrups).filter(k => k !== 'mocha').length * 0.5;
  if (spec.topping) p += 0.5;
  if (spec.art && spec.art !== 'heart') p += 0.5;
  if (spec.pastry) p += PASTRIES[spec.pastry].price;
  return Math.round(p * 100) / 100;
}

export function orderText(spec) {
  const d = DRINKS[spec.drink];
  const parts = [];
  if (spec.shots > 1) parts.push('double');
  if (spec.milk && spec.milk !== 'whole') parts.push(MILKS[spec.milk].short.toLowerCase() + ' milk');
  for (const [k, n] of Object.entries(spec.syrups)) if (k !== 'mocha') parts.push(`${n}-pump ${SYRUPS[k].name.toLowerCase()}`);
  let s = `Can I get a ${parts.join(' ')} ${d.name.toLowerCase()}`.replace(/\s+/g, ' ');
  const extras = [];
  if (spec.art) extras.push(`with a ${ART[spec.art].name.toLowerCase()} on top`);
  if (spec.topping) extras.push(`${TOPPINGS[spec.topping].name.toLowerCase()} on it`);
  if (spec.pastry) extras.push(`a ${PASTRIES[spec.pastry].name.toLowerCase()}`);
  if (extras.length === 1) s += ', ' + extras[0];
  else if (extras.length > 1) s += ', ' + extras.slice(0, -1).join(', ') + ' and ' + extras[extras.length - 1];
  return s + '?';
}

export function takeOrder(cust) {
  const D = G.day;
  cust = cust || D.queue.find(c => !c.by);
  if (!cust) return null;
  D.queue = D.queue.filter(c => c !== cust);
  const spec = makeOrder();
  const tk = { id: nextId(), num: ++D.ticketSeq, cust, spec, created: D.t, cup: null, price: priceOf(spec) };
  cust.state = 'waiting';
  cust.by = null;
  cust.ticket = tk.id;
  D.waiting.push(cust);
  D.tickets.push(tk);
  D.lastOrder = { tk, until: D.t + 7 };
  if (!D.active) D.active = tk.id;
  markDirty();
  return tk;
}

export const activeTicket = () => G.day && G.day.tickets.find(t => t.id === G.day.active);
export function selectTicket(id) { G.day.active = id; markDirty(); }

// ---------- grinding ----------
export const readyBays = () => G.day.bays.filter(b => b.state === 'tamped' && !b.by);
export function dial(i, d) {
  const b = G.day.bays[i];
  if (b.by) return;
  b.dial = clamp(b.dial + d, 1, 20);
  markDirty();
}
export function grindHold(i, dt) {
  const b = G.day.bays[i];
  if (b.by || has('gbw')) return;
  if (b.state === 'empty') { b.state = 'ground'; b.g = b.dial; b.dose = 0; markDirty(); }
  if (b.state !== 'ground') return;
  b.dose = Math.min(26, b.dose + 2.6 * dt);
  G.fx.grind = true;
}
export function gbwGrind(i) {
  const b = G.day.bays[i];
  if (b.by || b.state !== 'empty') return;
  b.state = 'grinding'; b.timer = 2.5;
  markDirty();
}
export function dumpBay(i) {
  const b = G.day.bays[i];
  if (b.by) return;
  Object.assign(b, { state: 'empty', dose: 0, dist: 0, tampP: 0, tampQ: 0, puckQ: 0 });
  markDirty();
}
export function rubBay(i, d) {
  const b = G.day.bays[i];
  if (b.by || b.state !== 'ground' || b.dose < 1) return;
  const before = b.dist;
  b.dist = Math.min(1, b.dist + d / 900);
  if (before < 1 && b.dist >= 1) markDirty();
}
export const tampZone = () => has('tamper_cal') ? [9, 21] : [13, 17];
export function tampHold(i, dt) {
  const b = G.day.bays[i];
  if (b.by || b.state !== 'ground') return;
  b.tampP = Math.min(30, b.tampP + 13 * dt);
}
export function tampRelease(i) {
  const b = G.day.bays[i];
  if (b.by || b.state !== 'ground') return;
  if (b.tampP < 3) { b.tampP = 0; return; }
  const [lo, hi] = tampZone();
  const p = b.tampP;
  b.tampQ = p >= lo && p <= hi ? 1 : clamp(1 - (p < lo ? lo - p : p - hi) / 8);
  finishPuck(b);
}
function finishPuck(b) {
  const doseQ = clamp(1 - Math.abs(b.dose - TARGET_DOSE) / 3);
  b.puckQ = doseQ * 0.45 + b.dist * 0.25 + b.tampQ * 0.3;
  b.state = 'tamped';
  b.tampP = 0;
  markDirty();
}
export function autoTamp(i) {
  const b = G.day.bays[i];
  if (b.by || b.state !== 'ground' || b.dose < 1) return;
  b.state = 'tamping'; b.timer = 1.4;
  markDirty();
}

// ---------- brewing ----------
export function loadGroup(gi) {
  const g = G.day.groups[gi];
  const b = readyBays()[0];
  if (g.state !== 'empty' || g.by || !b) return false;
  g.puck = { dose: b.dose, g: b.g, q: b.puckQ, bay: b.i };
  g.state = 'loaded';
  Object.assign(b, { state: 'empty', dose: 0, dist: 0, tampP: 0, tampQ: 0, puckQ: 0 });
  markDirty();
  return true;
}
export function startShot(gi, auto = false) {
  const g = G.day.groups[gi];
  if (g.state !== 'loaded') return;
  const p = g.puck;
  g.t36 = 28 * Math.exp((G.save.ideal - p.g) * 0.16) * (1 + (p.dose - TARGET_DOSE) * 0.06) * (0.78 + 0.22 * p.q);
  g.t = 0; g.y = 0; g.state = 'brewing'; g.auto = auto;
  markDirty();
}
export function stopShot(gi) {
  const g = G.day.groups[gi];
  if (g.state !== 'brewing') return;
  const t = g.t, y = g.y;
  const timeQ = t >= 25 && t <= 32 ? 1 : clamp(1 - (t < 25 ? 25 - t : t - 32) / 12);
  const dy = Math.abs(y - TARGET_YIELD);
  const yieldQ = dy <= 2 ? 1 : clamp(1 - (dy - 2) / 12);
  const q = clamp(0.45 * timeQ + 0.35 * yieldQ + 0.2 * g.puck.q);
  let fb;
  if (y < 8) fb = 'Barely dripped… way too fine or stopped early.';
  else if (t < 22) fb = `Too fast (${t.toFixed(0)}s) — sour. Grind FINER (lower number).`;
  else if (t > 34) fb = `Too slow (${t.toFixed(0)}s) — bitter. Grind COARSER (higher number).`;
  else if (y < 31) fb = `Stopped early (${y.toFixed(0)}g). Aim for ~36g.`;
  else if (y > 41) fb = `Ran long (${y.toFixed(0)}g). Stop around 36g.`;
  else fb = q > 0.85 ? `Perfect shot! ${t.toFixed(0)}s / ${y.toFixed(0)}g` : `Decent shot. ${t.toFixed(0)}s / ${y.toFixed(0)}g`;
  g.shot = { id: nextId(), q, t, y, fb, age: 0, bay: g.puck.bay };
  G.day.lastShot = g.shot;
  g.state = 'done';
  markDirty();
}
export function takeShot(gi) {
  const g = G.day.groups[gi];
  if (g.state !== 'done') return;
  G.day.shots.push(g.shot);
  Object.assign(g, { state: 'empty', shot: null, puck: null, t: 0, y: 0, auto: false });
  markDirty();
}

// ---------- milk ----------
export function addPitcher(wi, milk) {
  const D = G.day, w = D.wands[wi];
  if (w.by || w.state !== 'empty') return;
  if (D.pit.clean <= 0) { toast('No clean pitchers! Wash some at the sink.', 'bad'); return; }
  D.pit.clean--;
  Object.assign(w, { state: 'ready', milk, temp: 4, foam: 0, silk: 0, aerate: true });
  markDirty();
}
export function toggleAerate(wi) { const w = G.day.wands[wi]; w.aerate = !w.aerate; markDirty(); }
export function steamHold(wi, dt) {
  const w = G.day.wands[wi];
  if (w.by || !(w.state === 'ready' || w.state === 'steamed' || w.state === 'steaming')) return;
  if (w.state !== 'steaming') { w.state = 'steaming'; markDirty(); }
  w.temp = Math.min(95, w.temp + 3.6 * dt);
  if (w.aerate) w.foam = Math.min(1, w.foam + (w.temp < 40 ? 0.075 : 0.025) * dt);
  else { w.silk = Math.min(1, w.silk + dt / 4); w.foam = Math.max(0, w.foam - 0.004 * dt); }
  G.fx.steam = true;
}
export function steamRelease(wi) {
  const w = G.day.wands[wi];
  if (w.state === 'steaming') { w.state = 'steamed'; markDirty(); }
}
export function autoSteam(wi, foam) {
  const w = G.day.wands[wi];
  if (w.by || w.state !== 'ready') return;
  w.state = 'auto'; w.autoT = 9; w.autoFoam = foam;
  markDirty();
}
export function trayPitcher(wi) {
  const D = G.day, w = D.wands[wi];
  if (w.state !== 'steamed') return;
  D.pitchers.push({ id: nextId(), milk: w.milk, temp: w.temp, foam: w.foam, silk: w.silk, forNum: null });
  Object.assign(w, { state: 'empty', temp: 4, foam: 0, silk: 0 });
  markDirty();
}
export function dumpWand(wi) {
  const D = G.day, w = D.wands[wi];
  if (w.by || w.state === 'empty' || w.state === 'auto') return;
  D.pit.dirty++;
  Object.assign(w, { state: 'empty', temp: 4, foam: 0, silk: 0 });
  markDirty();
}

// ---------- build ----------
export function grabMug() {
  const D = G.day, tk = activeTicket();
  if (!tk || tk.cup) return;
  if (D.mugs.clean <= 0) { toast('No clean mugs! Head to the sink.', 'bad'); return; }
  D.mugs.clean--;
  tk.cup = { shots: [], water: false, syrups: {}, milk: null, toppings: [], pastry: null };
  markDirty();
}
export function addSyrup(k) {
  const tk = activeTicket(); if (!tk?.cup) return;
  if (tk.cup.milk) { toast('Syrup goes in before the milk!', 'bad'); return; }
  tk.cup.syrups[k] = (tk.cup.syrups[k] || 0) + 1;
  markDirty();
}
export function addShot(id) {
  const D = G.day, tk = activeTicket(); if (!tk?.cup) return;
  const s = D.shots.find(x => x.id === id); if (!s) return;
  if (tk.cup.milk) { toast('Too late — milk is already in.', 'bad'); return; }
  D.shots = D.shots.filter(x => x !== s);
  tk.cup.shots.push(s.q);
  markDirty();
}
export function addWater() {
  const tk = activeTicket(); if (!tk?.cup) return;
  tk.cup.water = !tk.cup.water;
  markDirty();
}
export function canPour() {
  const tk = activeTicket();
  return tk && tk.cup && !tk.cup.milk && tk.cup.shots.length > 0;
}
export function finishPour(pitcherId, result) {
  const D = G.day, tk = activeTicket();
  const p = D.pitchers.find(x => x.id === pitcherId);
  if (!tk?.cup || !p) return;
  D.pitchers = D.pitchers.filter(x => x !== p);
  D.pit.dirty++;
  tk.cup.milk = { milk: p.milk, temp: p.temp, foam: p.foam, silk: p.silk, art: result.score, img: result.img, pattern: tk.spec.art };
  markDirty();
}
export function toggleTopping(k) {
  const tk = activeTicket(); if (!tk?.cup) return;
  const a = tk.cup.toppings;
  tk.cup.toppings = a.includes(k) ? a.filter(x => x !== k) : [...a, k];
  markDirty();
}
export function addPastry(type) {
  const D = G.day, tk = activeTicket(); if (!tk?.cup) return;
  const list = D.case[type];
  if (!list || !list.length) return;
  if (tk.cup.pastry) { (D.case[tk.cup.pastry.type] ||= []).push(tk.cup.pastry.q); }
  list.sort((a, b) => b - a);
  tk.cup.pastry = { type, q: list.shift() };
  markDirty();
}
export function trashCup() {
  const D = G.day, tk = activeTicket(); if (!tk?.cup) return;
  if (tk.cup.pastry) (D.case[tk.cup.pastry.type] ||= []).push(tk.cup.pastry.q);
  tk.cup = null;
  D.mugs.dirty++;
  markDirty();
}

function avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }

export function cupChecks(tk) {
  const spec = tk.spec, d = DRINKS[spec.drink], cup = tk.cup;
  const rows = [];
  const n = cup ? cup.shots.length : 0;
  rows.push({ label: `${spec.shots > 1 ? 'Double' : 'Single'} espresso (${n}/${spec.shots})`, ok: n === spec.shots, bad: n > spec.shots });
  for (const [k, want] of Object.entries(spec.syrups)) {
    const got = cup?.syrups[k] || 0;
    rows.push({ label: `${SYRUPS[k].name} ×${want} (${got})`, ok: got === want, bad: got > want });
  }
  if (cup) for (const [k, got] of Object.entries(cup.syrups)) if (!spec.syrups[k]) rows.push({ label: `${SYRUPS[k].name} — not ordered!`, ok: false, bad: true });
  if (d.water) rows.push({ label: 'Hot water', ok: !!cup?.water });
  else if (cup?.water) rows.push({ label: 'Hot water — not ordered!', ok: false, bad: true });
  if (d.milk) rows.push({ label: `${MILKS[spec.milk].name}, steamed`, ok: !!cup?.milk && cup.milk.milk === spec.milk, bad: !!cup?.milk && cup.milk.milk !== spec.milk });
  if (spec.art) rows.push({ label: `Latte art: ${ART[spec.art].name}`, ok: !!cup?.milk });
  if (spec.topping) rows.push({ label: TOPPINGS[spec.topping].name, ok: !!cup?.toppings.includes(spec.topping) });
  if (cup) for (const k of cup.toppings) if (k !== spec.topping) rows.push({ label: `${TOPPINGS[k].name} — not ordered!`, ok: false, bad: true });
  if (spec.pastry) rows.push({ label: PASTRIES[spec.pastry].name, ok: cup?.pastry?.type === spec.pastry, bad: !!cup?.pastry && cup.pastry.type !== spec.pastry });
  return rows;
}

export function serve() {
  const D = G.day, s = G.save, tk = activeTicket();
  if (!tk) return null;
  const cup = tk.cup;
  if (!cup) { toast('Grab a mug and make the drink first!', 'bad'); return null; }
  const spec = tk.spec, d = DRINKS[spec.drink];
  const issues = [];
  if (!cup.shots.length) issues.push('No espresso!');
  else if (cup.shots.length !== spec.shots) issues.push(`Wanted ${spec.shots} shot${spec.shots > 1 ? 's' : ''}, got ${cup.shots.length}`);
  if (d.water && !cup.water) issues.push('Forgot the hot water');
  if (!d.water && cup.water) issues.push('Watered down!');
  if (d.milk && !cup.milk) issues.push('No milk!');
  if (!d.milk && cup.milk) issues.push(`Milk in an ${d.name.toLowerCase()}?!`);
  if (d.milk && cup.milk && cup.milk.milk !== spec.milk) issues.push(`Wrong milk — wanted ${MILKS[spec.milk].short.toLowerCase()}`);
  const keys = new Set([...Object.keys(spec.syrups), ...Object.keys(cup.syrups)]);
  for (const k of keys) {
    const w = spec.syrups[k] || 0, g = cup.syrups[k] || 0;
    if (w !== g) issues.push(`${SYRUPS[k].name}: wanted ${w}, got ${g}`);
  }
  if (spec.topping && !cup.toppings.includes(spec.topping)) issues.push(`Missing ${TOPPINGS[spec.topping].name.toLowerCase()}`);
  for (const k of cup.toppings) if (k !== spec.topping) issues.push(`Didn't want ${TOPPINGS[k].name.toLowerCase()}`);
  if (spec.pastry && cup.pastry?.type !== spec.pastry) issues.push(cup.pastry ? `Wrong pastry` : `Forgot the ${PASTRIES[spec.pastry].name.toLowerCase()}`);
  if (!spec.pastry && cup.pastry) issues.push('Didn\'t order a pastry');

  const comps = [];
  comps.push({ k: 'Accuracy', w: 35, v: clamp(1 - issues.length * 0.22) });
  comps.push({ k: 'Espresso', w: 20, v: avg(cup.shots) });
  if (d.milk) {
    let v = 0;
    if (cup.milk) {
      const t = cup.milk.temp;
      const tq = t >= 58 && t <= 66 ? 1 : clamp(1 - (t < 58 ? 58 - t : t - 66) / 12);
      const fq = clamp(1 - Math.abs(cup.milk.foam - d.foam) / 0.3);
      v = 0.45 * tq + 0.4 * fq + 0.15 * cup.milk.silk;
    }
    comps.push({ k: 'Milk', w: 15, v });
  }
  if (spec.art) comps.push({ k: 'Latte art', w: 15, v: cup.milk?.art ?? 0 });
  if (spec.pastry) comps.push({ k: 'Pastry', w: 10, v: cup.pastry?.type === spec.pastry ? cup.pastry.q : 0 });
  const pm = patienceMult() * SPECIES[tk.cust.species].patience;
  const wait = D.t - tk.created;
  comps.push({ k: 'Speed', w: 15, v: clamp(1 - (wait - 75 * pm) / (170 * pm)) });
  const score = Math.round(100 * comps.reduce((a, c) => a + c.w * c.v, 0) / comps.reduce((a, c) => a + c.w, 0));
  const stars = score >= 90 ? 5 : score >= 75 ? 4 : score >= 60 ? 3 : score >= 40 ? 2 : 1;
  let price = tk.price;
  if (spec.pastry && cup.pastry?.type !== spec.pastry) price -= PASTRIES[spec.pastry].price;
  let tip = 0;
  if (score >= 55) tip = price * (score - 55) / 90 * (1 + 0.15 * counts().decor) * rand(0.85, 1.25);
  if ((spec.art === 'swan' || spec.art === 'rosetta') && (cup.milk?.art ?? 0) > 0.7) tip += 1;
  tip = Math.round(tip * 100) / 100;
  s.money += price + tip;
  D.earned += price; D.tips += tip; D.served++; D.starsSum += stars;
  s.stats.served++; s.stats.earned += price + tip;
  if (stars === 5) s.stats.fiveStars++;
  s.rep = clamp(s.rep + (score - 65) / 25, 0, 100);
  const cust = tk.cust;
  cust.mood = score >= 75 ? 'happy' : score >= 50 ? 'neutral' : 'sad';
  cust.state = 'leaving';
  D.waiting = D.waiting.filter(c => c !== cust);
  D.leaving.push({ cust, until: D.t + 4, amount: price + tip });
  D.returns.push({ at: D.t + 25 });
  D.tickets = D.tickets.filter(t => t !== tk);
  D.active = D.tickets[0]?.id ?? null;
  const res = { score, stars, comps, issues, price, tip, cust, img: cup.milk?.img, spec, t: performance.now() };
  G.results.push(res);
  markDirty();
  return res;
}

// ---------- oven & sink ----------
export function ovenPut(si, type) {
  const o = G.day.oven[si];
  if (o.by || o.state !== 'empty') return;
  Object.assign(o, { state: 'baking', type, p: 0 });
  markDirty();
}
export function pastryQ(p) {
  if (p < 0.9) return clamp(p / 0.9) * 0.7;
  if (p <= 1.15) return 1;
  return clamp(1 - (p - 1.15) / 0.3, 0.05, 1);
}
export function ovenTake(si) {
  const D = G.day, o = D.oven[si];
  if (o.by || o.state !== 'baking') return;
  (D.case[o.type] ||= []).push(pastryQ(o.p));
  Object.assign(o, { state: 'empty', type: null, p: 0 });
  markDirty();
}
export function sinkGrab(kind) {
  const D = G.day;
  if (D.sink.item) return;
  const pool = kind === 'mug' ? D.mugs : D.pit;
  if (pool.dirty <= 0) return;
  pool.dirty--;
  D.sink = { item: kind, scrub: 0 };
  markDirty();
}
export function rubSink(d) {
  const D = G.day;
  if (!D.sink.item) return;
  D.sink.scrub += d / 1300;
  if (D.sink.scrub >= 1) {
    (D.sink.item === 'mug' ? D.mugs : D.pit).clean++;
    D.sink = { item: null, scrub: 0 };
    G.fx.ding = true;
    markDirty();
  }
}
export function runWasher() {
  const D = G.day, w = D.washer;
  if (!has('dishwasher') || w.running || (D.mugs.dirty + D.pit.dirty) === 0) return;
  Object.assign(w, { running: true, t: 14, mugs: D.mugs.dirty, pit: D.pit.dirty });
  D.mugs.dirty = 0; D.pit.dirty = 0;
  markDirty();
}

// ---------- staff AI ----------
function staffWork(dt) {
  const D = G.day;
  for (const st of G.save.staff) {
    const S = (D.staff[st.id] ||= { job: null });
    const speed = 1 + 0.35 * (st.level - 1);
    if (S.job) {
      S.job.t -= dt * speed;
      if (S.job.t <= 0) { completeJob(st, S.job); S.job = null; markDirty(); }
      continue;
    }
    if (st.task === 'none') continue;
    S.job = findJob(st);
    if (S.job) markDirty();
  }
}

export function staffJob(sid) { return G.day?.staff[sid]?.job || null; }

function findJob(st) {
  const D = G.day, L = st.level;
  switch (st.task) {
    case 'orders': {
      const c = D.queue.find(x => !x.by);
      if (c) { c.by = st.id; return { kind: 'order', t: 3, cust: c, label: 'Taking an order' }; }
      break;
    }
    case 'dishes': {
      if (has('dishwasher') && !D.washer.running && D.mugs.dirty + D.pit.dirty >= 3) return { kind: 'washer', t: 1, label: 'Loading the dishwasher' };
      if (D.mugs.dirty > 0) { D.mugs.dirty--; return { kind: 'wash', item: 'mug', t: 4, label: 'Washing a mug' }; }
      if (D.pit.dirty > 0) { D.pit.dirty--; return { kind: 'wash', item: 'pit', t: 4, label: 'Washing a pitcher' }; }
      break;
    }
    case 'pucks': {
      const b = D.bays.find(x => x.state === 'empty' && !x.by);
      if (b) { b.by = st.id; return { kind: 'puck', t: 7, bay: b, label: 'Prepping a puck' }; }
      break;
    }
    case 'shots': {
      const done = D.groups.find(g => g.state === 'done' && !g.by);
      if (done) { done.by = st.id; return { kind: 'takeShot', t: 1.2, g: done, label: 'Moving a shot to the tray' }; }
      const empty = D.groups.find(g => g.state === 'empty' && !g.by);
      const bay = readyBays()[0];
      if (empty && bay) { empty.by = st.id; bay.by = st.id; return { kind: 'load', t: 2, g: empty, bay, label: 'Loading the portafilter' }; }
      const loaded = D.groups.find(g => g.state === 'loaded' && !g.by);
      if (loaded) { loaded.by = st.id; return { kind: 'start', t: 0.8, g: loaded, label: 'Starting a shot' }; }
      break;
    }
    case 'milk': {
      const need = D.tickets.filter(t => DRINKS[t.spec.drink].milk && !t.cup?.milk).sort((a, b) => a.created - b.created);
      const covered = D.pitchers.length + D.wands.filter(w => w.state !== 'empty').length;
      if (need.length > covered) {
        const w = D.wands.find(x => x.state === 'empty' && !x.by);
        if (w && D.pit.clean > 0) {
          const tk = need[covered];
          D.pit.clean--;
          w.by = st.id; w.state = 'staff'; w.milk = tk.spec.milk;
          return { kind: 'milk', t: 11, w, tk, label: `Steaming milk for #${tk.num}` };
        }
      }
      break;
    }
    case 'baking': {
      const ready = D.oven.find(o => o.state === 'baking' && o.p >= 0.97 && !o.by);
      if (ready) { ready.by = st.id; return { kind: 'ovenTake', t: 1, o: ready, label: 'Taking pastries out' }; }
      const slot = D.oven.find(o => o.state === 'empty' && !o.by);
      if (slot) {
        const demand = {};
        for (const t of D.tickets) if (t.spec.pastry && !t.cup?.pastry) demand[t.spec.pastry] = (demand[t.spec.pastry] || 0) + 1;
        const baking = {};
        for (const o of D.oven) if (o.type) baking[o.type] = (baking[o.type] || 0) + 1;
        const stock = k => (D.case[k]?.length || 0) + (baking[k] || 0);
        let type = Object.keys(demand).find(k => stock(k) < demand[k]);
        if (!type) type = menuPastries().find(k => stock(k) < 2);
        if (type) { slot.by = st.id; return { kind: 'ovenPut', t: 1.5, o: slot, type, label: `Baking a ${PASTRIES[type].name.toLowerCase()}` }; }
      }
      break;
    }
  }
  return null;
}

function completeJob(st, j) {
  const D = G.day, L = st.level;
  switch (j.kind) {
    case 'order':
      if (D.queue.includes(j.cust)) takeOrder(j.cust);
      break;
    case 'washer': runWasher(); break;
    case 'wash': (j.item === 'mug' ? D.mugs : D.pit).clean++; break;
    case 'puck': {
      const b = j.bay;
      b.by = null;
      if (b.state !== 'empty') break;
      const gbw = has('gbw');
      b.dose = gbw ? TARGET_DOSE : TARGET_DOSE + rand(-0.9, 0.9) / L;
      b.g = gbw ? G.save.ideal : b.dial;
      if (gbw) b.dial = G.save.ideal;
      b.dist = 1;
      b.tampQ = clamp(0.7 + 0.12 * L + rand(-0.05, 0.05));
      finishPuck(b);
      break;
    }
    case 'takeShot': {
      const g = j.g; g.by = null;
      const shot = g.shot;
      if (g.state === 'done') {
        // Like a real barista: nudge the grinder if the shot ran off.
        if (shot && !has('gbw')) {
          const bay = D.bays[shot.bay];
          if (bay && shot.t < 24) bay.dial = clamp(bay.dial - 1, 1, 20);
          if (bay && shot.t > 33) bay.dial = clamp(bay.dial + 1, 1, 20);
        }
        takeShot(g.i);
      }
      break;
    }
    case 'load': {
      j.g.by = null; j.bay.by = null;
      if (j.g.state === 'empty' && j.bay.state === 'tamped') {
        // load this specific bay
        const g = j.g, b = j.bay;
        g.puck = { dose: b.dose, g: b.g, q: b.puckQ, bay: b.i };
        g.state = 'loaded';
        Object.assign(b, { state: 'empty', dose: 0, dist: 0, tampP: 0, tampQ: 0, puckQ: 0 });
        startShot(g.i, true);
      }
      break;
    }
    case 'start': j.g.by = null; startShot(j.g.i, true); break;
    case 'milk': {
      const w = j.w;
      const foam = DRINKS[j.tk.spec.drink].foam;
      D.pitchers.push({ id: nextId(), milk: w.milk, temp: 62 + rand(-3, 3) / L, foam: clamp(foam + rand(-0.08, 0.08) / L), silk: clamp(0.6 + 0.15 * L), forNum: j.tk.num });
      Object.assign(w, { state: 'empty', by: null, temp: 4, foam: 0, silk: 0 });
      break;
    }
    case 'ovenTake': j.o.by = null; ovenTake(j.o.i); break;
    case 'ovenPut': j.o.by = null; ovenPut(j.o.i, j.type); break;
  }
}

// Staff auto-pour for milk drinks? Not implemented: building the cup is always the player's job.
export { plainCupImage };

// ---------- tick ----------
export function tick(dt) {
  const D = G.day;
  if (!D || G.paused) return;
  D.t += dt;
  const s = G.save;

  // arrivals
  if (!D.closed) {
    if (D.t >= D.length) { D.closed = true; toast('🔔 Closing time! Finish the last orders.'); markDirty(); }
    else {
      D.nextArrival -= dt;
      if (D.nextArrival <= 0) {
        if (D.queue.length < 6) spawnCustomer();
        D.nextArrival = arrivalInterval();
      }
    }
  }
  // line patience
  for (const c of [...D.queue]) {
    if (c.by) continue;
    c.wait += dt;
    const m = c.wait > c.patience * 0.6 ? 'sad' : 'neutral';
    if (m !== c.mood) { c.mood = m; markDirty(); }
    if (c.wait > c.patience) {
      D.queue = D.queue.filter(x => x !== c);
      D.lost++;
      s.rep = clamp(s.rep - 3, 0, 100);
      D.leaving.push({ cust: c, until: D.t + 3, amount: 0 });
      toast(`${c.name} the ${SPECIES[c.species].label.toLowerCase()} got tired of waiting and left.`, 'bad');
      markDirty();
    }
  }
  for (const c of D.waiting) {
    const tk = D.tickets.find(t => t.id === c.ticket);
    if (!tk) continue;
    const pm = patienceMult() * SPECIES[c.species].patience;
    const m = D.t - tk.created > 150 * pm ? 'sad' : 'neutral';
    if (m !== c.mood) { c.mood = m; markDirty(); }
  }
  if (D.leaving.some(l => l.until <= D.t)) { D.leaving = D.leaving.filter(l => l.until > D.t); markDirty(); }
  if (D.lastOrder && D.lastOrder.until <= D.t) { D.lastOrder = null; markDirty(); }

  // grinders
  for (const b of D.bays) {
    if (b.state === 'grinding') {
      G.fx.grind = true;
      b.timer -= dt;
      b.dose = TARGET_DOSE * clamp(1 - b.timer / 2.5);
      if (b.timer <= 0) { b.dose = TARGET_DOSE; b.g = s.ideal; b.dial = s.ideal; b.state = 'ground'; markDirty(); }
    } else if (b.state === 'tamping') {
      b.timer -= dt;
      if (b.timer <= 0) { b.dist = 1; b.tampQ = 1; finishPuck(b); }
    }
  }
  // groups
  for (const g of D.groups) {
    if (g.state !== 'brewing') continue;
    G.fx.brew = true;
    g.t += dt;
    if (g.t < 4) g.y += dt * 0.3;
    else g.y += dt * (TARGET_YIELD - 1.2) / Math.max(1, g.t36 - 4);
    if ((g.auto || has('volumetric')) && g.y >= TARGET_YIELD) { g.y = TARGET_YIELD; stopShot(g.i); G.fx.ding = true; }
    else if (g.t > 70 || g.y > 60) stopShot(g.i);
  }
  for (const sh of D.shots) { sh.age += dt; if (sh.age > 45) sh.q = Math.max(0.3, sh.q - 0.008 * dt); }
  for (const p of D.pitchers) p.temp = Math.max(20, p.temp - 0.05 * dt);
  // wands
  for (const w of D.wands) {
    if (w.state === 'auto') {
      G.fx.steam = true;
      w.autoT -= dt;
      const k = clamp(1 - w.autoT / 9);
      w.temp = 4 + 59 * k; w.foam = w.autoFoam * Math.min(1, k * 1.6); w.silk = k;
      if (w.autoT <= 0) { w.temp = 63; w.foam = w.autoFoam; w.silk = 1; w.state = 'steamed'; G.fx.ding = true; markDirty(); }
    } else if (w.state === 'staff') G.fx.steam = true;
  }
  // oven
  for (const o of D.oven) {
    if (o.state !== 'baking') continue;
    const before = o.p;
    o.p += dt / PASTRIES[o.type].bake;
    if (before < 0.9 && o.p >= 0.9) { G.fx.ding = true; markDirty(); }
    if (before < 1.15 && o.p >= 1.15) markDirty();
  }
  // dishwasher
  if (D.washer.running) {
    D.washer.t -= dt;
    if (D.washer.t <= 0) {
      D.mugs.clean += D.washer.mugs; D.pit.clean += D.washer.pit;
      Object.assign(D.washer, { running: false, mugs: 0, pit: 0 });
      G.fx.ding = true;
      markDirty();
    }
  }
  // mug returns
  if (D.returns.some(r => r.at <= D.t)) {
    const n = D.returns.filter(r => r.at <= D.t).length;
    D.returns = D.returns.filter(r => r.at > D.t);
    D.mugs.dirty += n;
    markDirty();
  }
  staffWork(dt);
}

export function dayOver() {
  const D = G.day;
  return D && D.closed && D.queue.length === 0 && D.tickets.length === 0;
}

export function endDay() {
  const D = G.day, s = G.save;
  // anyone still waiting leaves unhappy
  const unserved = D.tickets.length + D.queue.length;
  if (unserved) { D.lost += unserved; s.rep = clamp(s.rep - 2 * unserved, 0, 100); }
  const wages = s.staff.reduce((a, st) => a + wageOf(st), 0);
  s.money -= wages;
  const summary = {
    day: s.day, served: D.served, lost: D.lost, earned: D.earned, tips: D.tips, wages,
    net: D.earned + D.tips - wages, avgStars: D.served ? D.starsSum / D.served : 0, rep: s.rep,
  };
  s.stats.bestDay = Math.max(s.stats.bestDay, summary.net);
  s.dials = D.bays.map(b => b.dial).concat(s.dials.slice(D.bays.length));
  s.day++;
  s.candidates = makeCandidates();
  s.lastSummary = summary;
  G.day = null;
  persist();
  return summary;
}
