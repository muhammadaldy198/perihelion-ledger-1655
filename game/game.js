'use strict';
/* Perihelion Ledger — a 90-day survey voyage across 36 systems.
   Chart stars, plot lanes, land the rover, recover 60 relics. */
// Voyage ledger rules, in one place: win at 60 relics or 36 charted systems,
// lose at hull 0 or past Day 90; every lane, scan, landing and launch spends days.
const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- world data: 6 regions x 6 systems = 36 ---------------- */
const REGIONS = [
  { name: 'Ember Verge', color: '#ff9a5c', hue: 'rgba(255,138,76,', cx: 0.16, cy: 0.24 },
  { name: 'Glass Shoals', color: '#3fd9c0', hue: 'rgba(63,217,192,', cx: 0.47, cy: 0.16 },
  { name: 'Violet Deep', color: '#a78bfa', hue: 'rgba(167,139,250,', cx: 0.80, cy: 0.22 },
  { name: 'Sable Reach', color: '#5ea8ff', hue: 'rgba(94,168,255,', cx: 0.20, cy: 0.74 },
  { name: 'Thorn Belt', color: '#7ee08a', hue: 'rgba(126,224,138,', cx: 0.52, cy: 0.66 },
  { name: 'Perihelion Rim', color: '#f2c14e', hue: 'rgba(242,193,78,', cx: 0.83, cy: 0.76 },
];
const SYSTEM_NAMES = [
  'Cindervale', 'Ash Meridian', 'Pyre Hollow', 'Emberfall', 'Soot Crown', 'Kiln Drift',
  'Glassmere', 'Shardhaven', 'Prism Shoal', 'Lumen Reef', 'Vitrum', 'Mirrorfall',
  'Vesper Deep', 'Umbral Choir', 'Night Ledger', 'Velvet Maw', 'Dusk Reliquary', 'Obsidian Veil',
  'Sable Crossing', 'Quiet Anchorage', 'Driftmarket', 'Low Lantern', 'Cartographer Rest', 'Harbour Nine',
  'Thornmother', 'Briar Signal', 'Verdant Scar', 'Seedvault', 'Moss Cathedral', 'Pollen Wake',
  'Perihelion Gate', 'Solar Ledger', 'Aurum Reach', 'Crown of Noon', 'Last Aphelion', 'The Ninetieth Bell',
];
const STAR_TYPES = ['G-type amber', 'K-type ember', 'M-type crimson', 'F-type ivory', 'A-type azure', 'white dwarf'];
const STAR_COLORS = ['#ffd97a', '#ffb36b', '#ff8a7a', '#fff3d6', '#a9ccff', '#e8f4ff'];
const WORLD_KINDS = ['ocean world', 'desert world', 'ice world', 'jungle world', 'volcanic world', 'gas giant', 'ringed giant', 'ruined world'];
const SITE_KINDS = ['survey beacon', 'sunken archive', 'signal spire', 'seed vault', 'tide observatory', 'ore cathedral', 'memory cairn', 'glass orchard'];
const RELIC_NAMES = ['brass astrolabe', 'choir key', 'tide bell', 'star ledger page', 'glass heart', 'ember crown shard', 'void compass', 'seed of noon', 'mirror coin', 'storm harp', 'ninth bell clapper', 'cartographer eye'];

const SYSTEMS = [];
{
  const rng = mulberry(1655);
  let relicBudget = 60;
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k < 6; k++) {
      const i = r * 6 + k;
      const ang = (k / 6) * Math.PI * 2 + rng() * 0.7;
      const rad = k === 0 ? 0.015 : 0.075 + rng() * 0.055;
      const x = clamp(REGIONS[r].cx + Math.cos(ang) * rad * 1.25, 0.045, 0.955);
      const y = clamp(REGIONS[r].cy + Math.sin(ang) * rad * 1.45, 0.07, 0.93);
      const worlds = [];
      const nWorlds = 2 + Math.floor(rng() * 3);
      for (let w = 0; w < nWorlds; w++) worlds.push(WORLD_KINDS[Math.floor(rng() * WORLD_KINDS.length)]);
      const giant = worlds.includes('gas giant') || worlds.includes('ringed giant');
      const relicsHere = i === 35 ? relicBudget : clamp(Math.round(relicBudget / (36 - i) + (rng() - 0.5)), 0, 3);
      relicBudget -= relicsHere;
      SYSTEMS.push({
        id: i, name: SYSTEM_NAMES[i], region: r, x, y,
        star: Math.floor(rng() * STAR_TYPES.length),
        worlds, giant,
        dock: i % 5 === 0 || i === 20,
        storm: rng() < 0.3,
        sites: 4, relicsTotal: relicsHere,
        desc: '',
      });
    }
  }
  for (const s of SYSTEMS) {
    const dockTxt = s.dock ? ' A dock ring turns slowly above the primary world.' : '';
    const giantTxt = s.giant ? ' A gas giant here can sling the ship onward and refund fuel.' : '';
    const stormTxt = s.storm ? ' Charged storm lanes rake this approach.' : '';
    s.desc = `${s.name} holds ${s.worlds.length} charted worlds — ${s.worlds.join(', ')} — around a ${STAR_TYPES[s.star]} star.${dockTxt}${giantTxt}${stormTxt}`;
  }
}
const LANES = [];
for (let i = 0; i < 36; i++) {
  const near = SYSTEMS.filter((s) => s.id !== i)
    .sort((a, b) => dist2(SYSTEMS[i], a) - dist2(SYSTEMS[i], b)).slice(0, 3);
  for (const n of near) if (i < n.id) LANES.push([i, n.id]);
}
function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
function laneDistance(a, b) { return Math.round(Math.sqrt(dist2(a, b)) * 46 * 10) / 10; }

/* ---------------- contracts & upgrades ---------------- */
const CONTRACTS = [
  { id: 'chart10', name: 'Survey Charter', goal: 'Chart 10 systems', target: 10, pay: 140, metric: (s) => s.charted.size },
  { id: 'relic10', name: 'Reliquary Tithe', goal: 'Recover 10 relics', target: 10, pay: 180, metric: (s) => s.relics },
  { id: 'scan8', name: 'Deep Census', goal: 'Scan 8 systems', target: 8, pay: 120, metric: (s) => s.scanned.size },
  { id: 'science100', name: 'Archive Grant', goal: 'Gather 100 science', target: 100, pay: 160, metric: (s) => s.scienceEarned },
  { id: 'land6', name: 'Boots on Regolith', goal: 'Land on 6 surfaces', target: 6, pay: 130, metric: (s) => s.landed.size },
  { id: 'regions', name: 'Sixfold Passage', goal: 'Visit all 6 regions', target: 6, pay: 220, metric: (s) => new Set([...s.charted].map((i) => SYSTEMS[i].region)).size },
];
const UPGRADES = [
  { id: 'engine', name: 'Ion Engine Tuning', desc: 'Leaner burns on every lane. Each tier cuts fuel cost by 15%.', effect: (t) => `Fuel cost x${(1 - 0.15 * t).toFixed(2)}`, cost: [90, 150, 230] },
  { id: 'plating', name: 'Hull Plating', desc: 'Layered ablative plate. Each tier adds +25 maximum hull and repairs 25 now.', effect: (t) => `Max hull ${100 + 25 * t}`, cost: [80, 140, 210] },
  { id: 'scanner', name: 'Deep Scanner Array', desc: 'Long-baseline interferometry. Each tier adds +60% science from scans and samples.', effect: (t) => `Science x${(1 + 0.6 * t).toFixed(1)}`, cost: [70, 130, 200] },
  { id: 'battery', name: 'Rover Battery Bank', desc: 'Denser cells for longer surface drives. Each tier adds +10 rover battery.', effect: (t) => `Battery ${24 + 10 * t}`, cost: [60, 110, 180] },
  { id: 'cargo', name: 'Salvage Cargo Rig', desc: 'Better cutters, better prices. Each tier adds +50% crystal and site credits.', effect: (t) => `Salvage x${(1 + 0.5 * t).toFixed(1)}`, cost: [65, 120, 190] },
  { id: 'shield', name: 'Storm Shielding', desc: 'Faraday lattice against charged lanes. Each tier halves storm hull damage.', effect: (t) => `Storm damage x${Math.pow(0.5, t).toFixed(2)}`, cost: [75, 135, 205] },
];

/* ---------------- state ---------------- */
let S = null;
function freshState() {
  return {
    day: 1, fuel: 80, hull: 100, credits: 120, science: 0, scienceEarned: 0,
    relics: 0, sitesFound: 0, current: 20, selected: 20,
    charted: new Set([20]), scanned: new Set(), landed: new Set(),
    relicsTaken: {}, sitesTaken: {}, upgrades: { engine: 0, plating: 0, scanner: 0, battery: 0, cargo: 0, shield: 0 },
    contractsPaid: new Set(), view: 'chart', paused: false, over: false,
    surface: null, shipAnim: null, sound: true, log: [],
  };
}
function maxHull() { return 100 + 25 * S.upgrades.plating; }
function maxFuel() { return 100; }
function batteryMax() { return 24 + 10 * S.upgrades.battery; }

function demoState(view) {
  const s = freshState();
  s.day = 34; s.fuel = 62; s.hull = 78; s.credits = 340; s.science = 128; s.scienceEarned = 164;
  s.relics = 17; s.sitesFound = 41; s.current = 14; s.selected = 17;
  s.charted = new Set([20, 21, 22, 18, 19, 23, 12, 13, 14, 15, 16, 6, 7, 24, 25]);
  s.scanned = new Set([20, 21, 22, 18, 12, 13, 14, 6, 24, 25]);
  s.landed = new Set([20, 21, 18, 12, 13, 14, 6, 24]);
  s.upgrades = { engine: 2, plating: 1, scanner: 2, battery: 1, cargo: 1, shield: 1 };
  s.contractsPaid = new Set(['chart10', 'relic10', 'scan8', 'land6']);
  s.relicsTaken = { 20: 1, 21: 2, 18: 1, 12: 2, 13: 1, 14: 1, 6: 2, 24: 2, 22: 1, 19: 1, 23: 1, 15: 1, 16: 1 };
  s.view = view;
  return s;
}
const DEMO_LOG = [
  ['gold', 'Recovered the <b>storm harp</b> from a glass orchard on Night Ledger. Relics 17 / 60.'],
  ['teal', 'Charted <b>Seedvault</b> — 15 of 36 systems now inked in the ledger.'],
  ['violet', 'Deep scan of <b>Night Ledger</b> returned +14 science: a drowned archive under violet ice.'],
  ['', 'Gravity assist around the ringed giant at <b>Velvet Maw</b> refunded 9 fuel.'],
  ['rose', 'Storm lane into <b>Umbral Choir</b> raked the hull for 7. Shielding held the rest.'],
  ['teal', 'Contract paid: <b>Boots on Regolith</b> +130 credits.'],
  ['gold', 'Rover hauled a <b>mirror coin</b> and two crystal clusters off the Sable Crossing flats.'],
  ['', 'Docked at <b>Driftmarket</b>: refuelled, patched plating, sold survey data.'],
];

/* ---------------- sound (WebAudio, generated) ---------------- */
let audioCtx = null;
function beep(freq, dur, type, gain) {
  if (!S || !S.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.05, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.15));
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + (dur || 0.15));
  } catch (e) { /* audio unavailable */ }
}
const sfx = {
  click: () => beep(660, 0.07, 'triangle', 0.04),
  travel: () => { beep(220, 0.35, 'sawtooth', 0.03); setTimeout(() => beep(440, 0.3, 'sine', 0.04), 160); },
  scan: () => { beep(880, 0.12, 'sine', 0.04); setTimeout(() => beep(1320, 0.16, 'sine', 0.04), 120); },
  pickup: () => { beep(990, 0.1, 'triangle', 0.05); setTimeout(() => beep(1480, 0.14, 'triangle', 0.05), 90); },
  hurt: () => beep(140, 0.25, 'square', 0.045),
  coin: () => { beep(1180, 0.09, 'square', 0.03); setTimeout(() => beep(1560, 0.13, 'square', 0.03), 80); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.05), i * 150)),
};

/* ---------------- logging & status ---------------- */
function log(kind, html) {
  S.log.unshift({ day: S.day, kind, html });
  S.log = S.log.slice(0, 40);
  renderLog();
}
function renderLog() {
  $('log-list').innerHTML = S.log.map((e) =>
    `<li class="${e.kind}"><span class="log-day">D${e.day}</span>${e.html}</li>`).join('');
}
function setStatus(text) { $('status-text').textContent = text; }

/* ---------------- derived plot math ---------------- */
function plotFor(targetId) {
  const from = SYSTEMS[S.current], to = SYSTEMS[targetId];
  const dist = laneDistance(from, to);
  let fuel = Math.ceil(dist * 1.6 * (1 - 0.15 * S.upgrades.engine));
  let refund = 0;
  if (targetId !== S.current && (from.giant || to.giant)) refund = Math.min(fuel - 1, 4 + Math.round(dist * 0.35));
  const days = Math.max(1, Math.round(dist / 7));
  const storm = targetId !== S.current && (to.storm || from.storm);
  const stormDmg = storm ? Math.round((5 + dist * 0.5) * Math.pow(0.5, S.upgrades.shield)) : 0;
  return { dist, fuel, refund, netFuel: fuel - refund, days, storm, stormDmg };
}

/* ---------------- rendering: resources & panels ---------------- */
function renderResources() {
  $('v-day').textContent = `${S.day} / 90`;
  $('v-fuel').textContent = `${S.fuel} / ${maxFuel()}`;
  $('v-hull').textContent = `${S.hull} / ${maxHull()}`;
  $('v-credits').textContent = S.credits;
  $('v-science').textContent = S.science;
  $('v-relics').textContent = `${S.relics} / 60`;
  $('v-charted').textContent = `${S.charted.size} / 36`;
  $('v-sites').textContent = `${S.sitesFound} / 144`;
  $('bar-day').style.width = `${(S.day / 90) * 100}%`;
  $('bar-fuel').style.width = `${(S.fuel / maxFuel()) * 100}%`;
  $('bar-hull').style.width = `${(S.hull / maxHull()) * 100}%`;
  $('bar-relics').style.width = `${(S.relics / 60) * 100}%`;
  $('bar-charted').style.width = `${(S.charted.size / 36) * 100}%`;
  $('res-fuel').classList.toggle('low', S.fuel < 20);
  $('res-hull').classList.toggle('low', S.hull < 30);
  $('res-day').classList.toggle('low', S.day > 78);
  const progress = Math.max(S.relics / 60, S.charted.size / 36);
  $('objective-fill').style.width = `${Math.round(progress * 100)}%`;
  $('objective-text').textContent = S.relics >= 60 || S.charted.size >= 36
    ? 'Ledger complete — the voyage is won.'
    : `${S.charted.size}/36 systems · ${S.relics}/60 relics`;
  $('codex-count').textContent = `${S.charted.size} / 36 charted · ${S.relics} / 60 relics`;
  $('yard-credits').textContent = `Credits ${S.credits} · Science ${S.science}`;
}
function renderSystemPanel() {
  const sel = SYSTEMS[S.selected], cur = SYSTEMS[S.current];
  const here = S.selected === S.current;
  $('sys-kicker').textContent = here ? 'Current System' : 'Plotted Destination';
  $('sys-region').textContent = REGIONS[sel.region].name;
  $('sys-name').textContent = S.charted.has(sel.id) || here ? sel.name : 'Uncharted Signal';
  const tags = [];
  if (sel.dock) tags.push('Dock');
  if (sel.giant) tags.push('Gas giant assist');
  if (sel.storm) tags.push('Storm lanes');
  if (S.scanned.has(sel.id)) tags.push('Scanned');
  $('sys-meta').textContent = `${STAR_TYPES[sel.star]} · ${sel.worlds.length} worlds · ${sel.sites} sites · ${sel.relicsTotal} relics${tags.length ? ' · ' + tags.join(' · ') : ''}`;
  $('sys-desc').textContent = S.charted.has(sel.id)
    ? sel.desc
    : `A faint signal in the ${REGIONS[sel.region].name}. Travel there to chart it and open its four sites to the rover.`;
  const p = plotFor(S.selected);
  $('plot-dist').textContent = here ? '— in orbit —' : `${p.dist.toFixed(1)} ly from ${cur.name}`;
  $('plot-fuel').innerHTML = here ? '—' : (p.refund > 0
    ? `${p.netFuel} fuel <span class="good">(assist −${p.refund})</span>` : `${p.netFuel} fuel`);
  $('plot-fuel').className = !here && p.netFuel > S.fuel ? 'warn' : '';
  $('plot-days').textContent = here ? '—' : `${p.days} day${p.days > 1 ? 's' : ''} · arrive Day ${S.day + p.days}`;
  $('plot-hazard').textContent = here ? 'None' : (p.storm ? `Storm lane · hull −${p.stormDmg}` : 'Clear lane');
  $('plot-hazard').className = !here && p.storm ? 'warn' : 'good';
  $('btn-travel').disabled = here || S.over || !!S.surface || p.netFuel > S.fuel;
  $('btn-travel').textContent = here ? 'In Orbit' : (p.netFuel > S.fuel ? 'Not Enough Fuel' : 'Travel');
  $('btn-scan').disabled = S.over || !!S.surface;
  $('btn-scan').textContent = S.scanned.has(S.current) ? 'Rescan System' : 'Scan System';
  $('btn-land').disabled = S.over || !!S.surface;
  $('btn-launch').disabled = !S.surface || S.over;
  if (S.surface) {
    $('rover-battery').textContent = `${S.surface.battery} / ${batteryMax()}`;
    $('rover-haul').textContent = S.surface.haul.length ? S.surface.haul.join(', ') : 'empty hold';
  } else {
    $('rover-battery').textContent = 'in bay';
    $('rover-haul').textContent = '—';
  }
}
function renderContracts() {
  let paid = 0;
  $('contract-list').innerHTML = CONTRACTS.map((c) => {
    const done = S.contractsPaid.has(c.id);
    if (done) paid++;
    const cur = Math.min(c.metric(S), c.target);
    return `<li class="contract ${done ? 'done' : ''}">
      <span class="c-name">${done ? '✓ ' : ''}${c.goal}</span><span class="c-pay">${c.pay} cr</span>
      <span class="c-prog"><span class="c-bar"><span style="width:${(cur / c.target) * 100}%"></span></span><span title="${c.goal}">${cur}/${c.target}</span></span>
    </li>`;
  }).join('');
  $('contracts-chip').textContent = `${paid} / 6 paid`;
}
function checkContracts() {
  for (const c of CONTRACTS) {
    if (!S.contractsPaid.has(c.id) && c.metric(S) >= c.target) {
      S.contractsPaid.add(c.id);
      S.credits += c.pay;
      log('teal', `Contract paid: <b>${c.name}</b> +${c.pay} credits.`);
      setStatus(`Contract complete: ${c.name} (+${c.pay} cr).`);
      sfx.coin();
    }
  }
}

/* ---------------- star chart canvas ---------------- */
const BG_STARS = (() => { const r = mulberry(77); return Array.from({ length: 260 }, () => ({ x: r(), y: r(), s: r() * 1.6 + 0.4, a: 0.25 + r() * 0.75 })); })();
function drawChart(now) {
  const cv = $('chart-canvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const grad = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.75);
  grad.addColorStop(0, '#0d1738'); grad.addColorStop(1, '#04061a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (const st of BG_STARS) {
    ctx.globalAlpha = st.a; ctx.fillStyle = '#cdd9ff';
    ctx.fillRect(st.x * W, st.y * H, st.s, st.s);
  }
  ctx.globalAlpha = 1;
  // region nebulae + labels
  for (const reg of REGIONS) {
    const cx = reg.cx * W, cy = reg.cy * H;
    const ng = ctx.createRadialGradient(cx, cy, 8, cx, cy, 150);
    ng.addColorStop(0, reg.hue + '0.20)'); ng.addColorStop(1, reg.hue + '0)');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.ellipse(cx, cy, 168, 118, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const labelW = ctx.measureText(reg.name.toUpperCase()).width + 16;
    ctx.fillStyle = 'rgba(5,8,26,0.72)';
    ctx.beginPath(); ctx.roundRect(cx - labelW / 2, cy - 102, labelW, 19, 5); ctx.fill();
    ctx.fillStyle = reg.color; ctx.globalAlpha = 0.95;
    ctx.fillText(reg.name.toUpperCase(), cx, cy - 88);
    ctx.globalAlpha = 1;
  }
  // lanes
  for (const [a, b] of LANES) {
    const A = SYSTEMS[a], B = SYSTEMS[b];
    const known = S.charted.has(a) && S.charted.has(b);
    ctx.strokeStyle = known ? 'rgba(94,168,255,0.34)' : 'rgba(110,130,190,0.13)';
    ctx.lineWidth = known ? 1.4 : 1;
    ctx.beginPath(); ctx.moveTo(A.x * W, A.y * H); ctx.lineTo(B.x * W, B.y * H); ctx.stroke();
  }
  // plotted course
  if (S.selected !== S.current) {
    const A = SYSTEMS[S.current], B = SYSTEMS[S.selected];
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4; ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -(now / 40) % 14;
    ctx.beginPath(); ctx.moveTo(A.x * W, A.y * H); ctx.lineTo(B.x * W, B.y * H); ctx.stroke();
    ctx.setLineDash([]);
    const p = plotFor(S.selected);
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe1a0';
    ctx.fillText(`${p.dist.toFixed(1)} ly · ${p.netFuel} fuel · ${p.days}d`, (A.x + B.x) / 2 * W, (A.y + B.y) / 2 * H - 10);
  }
  // systems
  for (const s of SYSTEMS) {
    const x = s.x * W, y = s.y * H;
    const charted = S.charted.has(s.id);
    const r = 5 + s.worlds.length * 1.15;
    if (s.giant) { ctx.strokeStyle = 'rgba(167,139,250,0.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x, y, r + 6, (r + 6) * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke(); }
    const sg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
    sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.45, STAR_COLORS[s.star]); sg.addColorStop(1, charted ? REGIONS[s.region].color : '#54648f');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(x, y, charted ? r : r * 0.72, 0, Math.PI * 2); ctx.fill();
    if (charted) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke(); }
    if (s.dock) { ctx.fillStyle = '#3fd9c0'; ctx.fillRect(x + r + 2, y - r - 5, 5, 5); }
    if (s.storm) {
      ctx.strokeStyle = '#ff7a8a'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x - r - 6, y + 3); ctx.lineTo(x - r - 2, y - 4); ctx.lineTo(x - r + 1, y + 1); ctx.lineTo(x - r - 3, y + 7); ctx.stroke();
    }
    if (s.id === S.selected) {
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r + 8 + Math.sin(now / 300) * 1.6, 0, Math.PI * 2); ctx.stroke();
    }
    if (charted || s.id === S.selected) {
      ctx.font = `${s.id === S.selected ? '700 ' : ''}11.5px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = s.id === S.selected ? '#ffe1a0' : 'rgba(232,237,251,0.88)';
      ctx.fillText(s.name, x, y + r + 15);
      const left = Math.max(0, s.relicsTotal - (S.relicsTaken[s.id] || 0));
      if (charted && left > 0) { ctx.fillStyle = '#f2c14e'; ctx.font = '700 10px "Segoe UI", system-ui, sans-serif'; ctx.fillText(`◆ ${left}`, x, y - r - 7); }
    } else {
      ctx.fillStyle = 'rgba(154,168,207,0.75)'; ctx.font = '11px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('?', x, y + r + 14);
    }
  }
  // region labels on top, so no star ever covers a region name
  for (const reg of REGIONS) {
    const cx = reg.cx * W, cy = reg.cy * H;
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const labelW = ctx.measureText(reg.name.toUpperCase()).width + 16;
    ctx.fillStyle = 'rgba(5,8,26,0.78)';
    ctx.beginPath(); ctx.roundRect(cx - labelW / 2, cy - 102, labelW, 19, 5); ctx.fill();
    ctx.fillStyle = reg.color;
    ctx.fillText(reg.name.toUpperCase(), cx, cy - 88);
  }
  // ship
  let shipX, shipY;
  if (S.shipAnim) {
    const t = clamp((now - S.shipAnim.start) / S.shipAnim.dur, 0, 1);
    const A = SYSTEMS[S.shipAnim.from], B = SYSTEMS[S.shipAnim.to];
    shipX = (A.x + (B.x - A.x) * t) * W; shipY = (A.y + (B.y - A.y) * t) * H - Math.sin(t * Math.PI) * 26;
    ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(A.x * W, A.y * H); ctx.lineTo(shipX, shipY); ctx.stroke();
  } else {
    const C = SYSTEMS[S.current]; shipX = C.x * W; shipY = C.y * H;
  }
  ctx.save(); ctx.translate(shipX, shipY);
  ctx.fillStyle = 'rgba(242,193,78,0.18)';
  ctx.beginPath(); ctx.arc(0, 0, 17 + Math.sin(now / 260) * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b1122'; ctx.beginPath(); ctx.arc(0, -3, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe1a0';
  ctx.fillText('SS LEDGER', shipX, shipY - 24);
}

/* ---------------- rover surface ---------------- */
const SURF_W = 16, SURF_H = 10;
function makeSurface(systemId, demo) {
  const rng = mulberry(9000 + systemId * 131 + (demo ? 7 : S.day));
  const sys = SYSTEMS[systemId];
  const tiles = [];
  for (let y = 0; y < SURF_H; y++) for (let x = 0; x < SURF_W; x++) {
    tiles.push({ x, y, shade: rng(), kind: 'plain' });
  }
  const free = tiles.filter((t) => !(t.x === 1 && t.y === SURF_H - 2));
  const place = (kind, n) => {
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(rng() * free.length);
      if (free[idx]) { free[idx].kind = kind; free.splice(idx, 1); }
    }
  };
  const relicsLeft = Math.max(0, sys.relicsTotal - (S.relicsTaken[systemId] || 0));
  place('relic', Math.min(relicsLeft, 3));
  place('site', 4);
  place('sample', 5);
  place('crystal', 5);
  place('fissure', 9);
  place('rock', 14);
  return {
    systemId, tiles, rover: { x: 1, y: SURF_H - 2, dir: 1 },
    battery: demo ? 19 : batteryMax(), haul: demo ? ['storm harp', 'crystal x2'] : [],
    collected: demo ? 6 : 0,
  };
}
const TERRAIN = ['#2a2140', '#33264a', '#3d2c52', '#2e3a5c', '#24365a'];
function drawSurface(now) {
  const cv = $('surface-canvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const sys = SYSTEMS[S.surface ? S.surface.systemId : S.current];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#141b3d'); sky.addColorStop(0.32, '#3a2a55'); sky.addColorStop(0.34, '#1c1730'); sky.addColorStop(1, '#120e22');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const st of BG_STARS.slice(0, 90)) { ctx.globalAlpha = st.a * 0.8; ctx.fillStyle = '#dfe7ff'; ctx.fillRect(st.x * W, st.y * H * 0.3, st.s, st.s); }
  ctx.globalAlpha = 1;
  // planet + moons in the sky
  const pg = ctx.createRadialGradient(W * 0.82 - 18, 52, 6, W * 0.82, 66, 58);
  pg.addColorStop(0, '#ffe9c4'); pg.addColorStop(0.55, REGIONS[sys.region].color); pg.addColorStop(1, '#241a44');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(W * 0.82, 66, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(W * 0.82, 66, 72, 17, -0.28, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#cfd9f5'; ctx.beginPath(); ctx.arc(W * 0.60, 44, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8fa3d8'; ctx.beginPath(); ctx.arc(W * 0.67, 76, 7, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(232,237,251,0.92)';
  ctx.fillText(`${sys.name} — primary world surface`, 18, 34);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = 'rgba(154,168,207,0.95)';
  ctx.fillText(S.surface ? `Battery ${S.surface.battery}/${batteryMax()} · haul: ${S.surface.haul.join(', ') || 'empty'} · drive WASD / arrows` : 'Land the rover to drive this surface.', 18, 54);
  if (!S.surface) {
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe1a0';
    ctx.fillText('Rover is in the bay. Press “Land Rover”.', W / 2, H / 2);
    return;
  }
  const gx = 34, gy = 96, gw = W - 68, gh = H - 128;
  const tw = gw / SURF_W, th = gh / SURF_H;
  for (const t of S.surface.tiles) {
    const x = gx + t.x * tw, y = gy + t.y * th;
    ctx.fillStyle = TERRAIN[Math.floor(t.shade * TERRAIN.length)];
    ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);
    ctx.strokeStyle = 'rgba(120,140,210,0.16)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, tw - 2, th - 2);
    const cx = x + tw / 2, cy = y + th / 2;
    if (t.kind === 'rock') {
      ctx.fillStyle = '#4a5578';
      ctx.beginPath(); ctx.moveTo(cx - 11, cy + 7); ctx.lineTo(cx - 4, cy - 8); ctx.lineTo(cx + 7, cy - 5); ctx.lineTo(cx + 12, cy + 7); ctx.closePath(); ctx.fill();
    } else if (t.kind === 'fissure') {
      ctx.fillStyle = '#170a12'; ctx.fillRect(x + 4, y + 4, tw - 8, th - 8);
      ctx.strokeStyle = '#ff7a8a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 13, cy + 6); ctx.lineTo(cx - 4, cy - 3); ctx.lineTo(cx + 3, cy + 4); ctx.lineTo(cx + 13, cy - 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,122,138,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, 12 + Math.sin(now / 280 + t.x) * 2, 0, Math.PI * 2); ctx.fill();
    } else if (t.kind === 'relic') {
      ctx.fillStyle = 'rgba(242,193,78,0.22)'; ctx.beginPath(); ctx.arc(cx, cy, 15 + Math.sin(now / 240) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy + 12); ctx.lineTo(cx - 9, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b1122'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    } else if (t.kind === 'site') {
      ctx.fillStyle = '#3fd9c0'; ctx.fillRect(cx - 3, cy - 12, 6, 18);
      ctx.beginPath(); ctx.arc(cx, cy - 13, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(63,217,192,0.65)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy - 13, 10 + (now / 90 + t.x * 3) % 7, -0.6, 0.9); ctx.stroke();
      ctx.fillStyle = '#123c36'; ctx.fillRect(cx - 9, cy + 6, 18, 5);
    } else if (t.kind === 'sample') {
      ctx.fillStyle = '#7ee08a';
      ctx.beginPath(); ctx.ellipse(cx - 6, cy + 3, 7, 10, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6, cy + 1, 6, 9, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2c6b38'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy + 11); ctx.lineTo(cx, cy - 4); ctx.stroke();
    } else if (t.kind === 'crystal') {
      ctx.fillStyle = '#a78bfa'; ctx.strokeStyle = '#e4dbff'; ctx.lineWidth = 1.2;
      for (const [dx, h] of [[-8, 14], [0, 20], [8, 12]]) {
        ctx.beginPath(); ctx.moveTo(cx + dx - 5, cy + 9); ctx.lineTo(cx + dx, cy + 9 - h); ctx.lineTo(cx + dx + 5, cy + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }
  // lander pad
  const padX = gx + 1 * tw, padY = gy + (SURF_H - 2) * th;
  ctx.strokeStyle = 'rgba(63,217,192,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.strokeRect(padX + 3, padY + 3, tw - 6, th - 6); ctx.setLineDash([]);
  ctx.font = '700 9.5px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#3fd9c0';
  ctx.fillText('LANDER', padX + tw / 2, padY + th - 5);
  // rover
  const rv = S.surface.rover;
  const rx = gx + rv.x * tw + tw / 2, ry = gy + rv.y * th + th / 2;
  ctx.save(); ctx.translate(rx, ry); ctx.scale(rv.dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 13, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8edfb'; ctx.strokeStyle = '#26335c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(-16, -9, 32, 15, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-16, -9, 32, 5);
  ctx.fillStyle = '#5ea8ff'; ctx.fillRect(4, -15, 11, 8);
  ctx.strokeStyle = '#e8edfb'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-14, -20); ctx.stroke();
  ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.arc(-14, -21, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141c36';
  for (const wx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(wx, 9, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9aa8cf'; ctx.beginPath(); ctx.arc(wx, 9, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#141c36'; }
  ctx.restore();
}

/* ---------------- codex & yard ---------------- */
function renderCodex() {
  $('codex-grid').innerHTML = SYSTEMS.map((s) => {
    const charted = S.charted.has(s.id);
    const left = Math.max(0, s.relicsTotal - (S.relicsTaken[s.id] || 0));
    const tags = [s.dock ? 'Dock' : '', s.giant ? 'Giant' : '', s.storm ? 'Storm' : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="codex-card ${charted ? '' : 'dark'} ${s.id === S.current ? 'current' : ''}" data-sys="${s.id}" role="listitem">
      <span class="codex-top"><span class="codex-star" style="background:${STAR_COLORS[s.star]}"></span><span class="codex-name">${charted ? s.name : 'Uncharted ' + (s.id + 1)}</span></span>
      <span class="codex-region">${REGIONS[s.region].name}${s.id === S.current ? ' · you are here' : ''}</span>
      <span class="codex-meta">${charted
        ? `${s.worlds.length} worlds · ${s.sites} sites · relics <b>${left}/${s.relicsTotal}</b>${tags ? ' · ' + tags : ''}`
        : 'Signal only · 4 sites'}</span>
    </button>`;
  }).join('');
  for (const el of $('codex-grid').querySelectorAll('.codex-card')) {
    el.addEventListener('click', () => { selectSystem(Number(el.dataset.sys)); switchView('chart'); });
  }
}
function renderYard() {
  $('upgrade-grid').innerHTML = UPGRADES.map((u) => {
    const tier = S.upgrades[u.id];
    const cost = tier < 3 ? u.cost[tier] : null;
    return `<div class="upgrade">
      <div class="upgrade-head"><span class="upgrade-name">${u.name}</span>
      <span class="pips">${[0, 1, 2].map((i) => `<span class="pip ${i < tier ? 'on' : ''}"></span>`).join('')}</span></div>
      <p class="upgrade-desc">${u.desc}</p>
      <div class="upgrade-foot"><span class="upgrade-effect">${u.effect(tier)}${tier < 3 ? ' → ' + u.effect(tier + 1) : ' · MAX'}</span>
      <button type="button" class="action" data-upgrade="${u.id}" ${cost === null || S.credits < cost ? 'disabled' : ''} style="flex:none;padding:7px 14px">${cost === null ? 'Maxed' : 'Buy ' + cost + ' cr'}</button></div>
    </div>`;
  }).join('');
  for (const el of $('upgrade-grid').querySelectorAll('[data-upgrade]')) {
    el.addEventListener('click', () => buyUpgrade(el.dataset.upgrade));
  }
  const cur = SYSTEMS[S.current];
  $('dock-title').textContent = cur.dock ? `Dock Services — ${cur.name}` : 'Dock Services';
  $('dock-note').textContent = cur.dock
    ? `Dock ring at ${cur.name}: full refuel and repair at standard rates. Science data sells for 2 credits a point.`
    : `No dock ring at ${cur.name}; shuttle tankers still sell fuel and patches at standard rates. Science sells for 2 cr/pt.`;
  $('btn-refuel').disabled = S.credits < 20 || S.fuel >= maxFuel();
  $('btn-repair').disabled = S.credits < 40 || S.hull >= maxHull();
  $('btn-sell').disabled = S.science < 10;
  $('btn-sell').textContent = S.science >= 10 ? `Sell science data (${S.science} pts → ${S.science * 2} cr)` : 'Sell science data — need 10+ pts';
  drawShip();
}
function drawShip() {
  const cv = $('ship-canvas'); if (!cv) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  ctx.fillStyle = '#05081a'; ctx.fillRect(0, 0, W, H);
  for (const st of BG_STARS.slice(0, 50)) { ctx.globalAlpha = st.a; ctx.fillStyle = '#cdd9ff'; ctx.fillRect(st.x * W, st.y * H, 1.4, 1.4); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(W / 2, H / 2 + 6);
  ctx.fillStyle = '#dbe4fb'; ctx.strokeStyle = '#5ea8ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(86, 0); ctx.lineTo(34, -17); ctx.lineTo(-52, -17); ctx.lineTo(-78, 0); ctx.lineTo(-52, 17); ctx.lineTo(34, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-52, -17, 86, 7);
  ctx.fillStyle = '#26335c';
  ctx.beginPath(); ctx.moveTo(-30, -17); ctx.lineTo(-66, -46); ctx.lineTo(-40, -46); ctx.lineTo(-8, -17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, 17); ctx.lineTo(-66, 46); ctx.lineTo(-40, 46); ctx.lineTo(-8, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3fd9c0';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-38 + i * 17, 3, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#0b1122'; ctx.beginPath(); ctx.arc(52, -3, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(94,168,255,0.85)';
  ctx.beginPath(); ctx.moveTo(-78, -9); ctx.lineTo(-104, 0); ctx.lineTo(-78, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe1a0';
  ctx.fillText(`SS LEDGER · hull ${S.hull}/${maxHull()} · fuel ${S.fuel}/${maxFuel()}`, W / 2, H - 10);
}

/* ---------------- actions ---------------- */
function refresh() {
  renderResources(); renderSystemPanel(); renderContracts(); renderLog();
  if (S.view === 'codex') renderCodex();
  if (S.view === 'yard') renderYard();
}
function switchView(view) {
  S.view = view;
  for (const el of document.querySelectorAll('.tab')) el.classList.toggle('active', el.dataset.view === view);
  for (const el of document.querySelectorAll('.view')) el.classList.toggle('active', el.id === 'view-' + view);
  if (view === 'surface') {
    $('surface-title').innerHTML = `Rover Surface — ${SYSTEMS[S.surface ? S.surface.systemId : S.current].name} <span class="stage-sub">— drive with WASD or arrow keys.</span>`;
  }
  refresh();
}
function selectSystem(id) {
  S.selected = id; sfx.click();
  const p = plotFor(id);
  setStatus(id === S.current
    ? `In orbit at ${SYSTEMS[id].name}. Scan it, land the rover, or plot onward.`
    : `Course plotted to ${SYSTEMS[id].name}: ${p.dist.toFixed(1)} ly, ${p.netFuel} fuel, ${p.days} days${p.storm ? ', storm lane' : ''}.`);
  refresh();
}
function advanceDays(n) {
  S.day += n;
  checkEnd();
}
function checkEnd() {
  if (S.over) return;
  if (S.relics >= 60 || S.charted.size >= 36) {
    S.over = true; sfx.win();
    showOverlay('Ledger Complete — You Win',
      `<p>The Perihelion Ledger closes on <b>Day ${S.day}</b>: <b>${S.charted.size}/36 systems</b> charted, <b>${S.relics}/60 relics</b> recovered, ${S.sitesFound}/144 sites found.</p>
       <p>Final tally — credits <span class="gold">${S.credits}</span>, science ${S.science}, hull ${S.hull}/${maxHull()}, fuel ${S.fuel}. The six regions keep your name in their margins.</p>`, 'Sail Again');
  } else if (S.hull <= 0) {
    S.over = true; sfx.hurt();
    showOverlay('Hull Lost — Voyage Over',
      `<p>The SS Ledger broke apart on <b>Day ${S.day}</b> with ${S.relics}/60 relics aboard and ${S.charted.size}/36 systems charted.</p>
       <p>Storm lanes and fissures are patient. Shielding, plating and a repair budget keep the ledger open longer.</p>`, 'Try Again');
  } else if (S.day > 90) {
    S.over = true;
    showOverlay('Day 90 — The Ledger Closes',
      `<p>Ninety days spent: <b>${S.charted.size}/36 systems</b> charted and <b>${S.relics}/60 relics</b> recovered. The charter expires with the ink still wet.</p>
       <p>Shorter lanes, gravity assists and contract credits buy the days a full survey needs.</p>`, 'Try Again');
  }
}
function travel() {
  if (S.over || S.paused || S.surface || S.selected === S.current || S.shipAnim) return;
  const p = plotFor(S.selected);
  if (p.netFuel > S.fuel) { setStatus('Not enough fuel for that lane. Refuel at the yard.'); sfx.hurt(); return; }
  const from = S.current, to = S.selected;
  S.fuel -= p.netFuel;
  sfx.travel();
  setStatus(`Underway to ${SYSTEMS[to].name} — ${p.dist.toFixed(1)} ly, ${p.days} days.`);
  S.shipAnim = { from, to, start: performance.now(), dur: 900 };
  refresh();
  setTimeout(() => {
    S.shipAnim = null;
    S.current = to;
    const first = !S.charted.has(to);
    S.charted.add(to);
    if (p.storm) {
      S.hull -= p.stormDmg; sfx.hurt();
      log('rose', `Storm lane into <b>${SYSTEMS[to].name}</b> raked the hull for ${p.stormDmg}.`);
    }
    if (p.refund > 0) log('', `Gravity assist at ${SYSTEMS[from].giant ? SYSTEMS[from].name : SYSTEMS[to].name} refunded <b>${p.refund} fuel</b>.`);
    if (first) {
      log('teal', `Charted <b>${SYSTEMS[to].name}</b> (${REGIONS[SYSTEMS[to].region].name}) — ${S.charted.size}/36 systems. ${SYSTEMS[to].relicsTotal} relics rumoured here.`);
      setStatus(`Arrived and charted ${SYSTEMS[to].name}. Scan it or land the rover.`);
    } else {
      log('', `Arrived at <b>${SYSTEMS[to].name}</b>.`);
      setStatus(`In orbit at ${SYSTEMS[to].name}.`);
    }
    advanceDays(p.days);
    checkContracts(); refresh(); checkEnd();
  }, 950);
}
function scan() {
  if (S.over || S.paused || S.surface) return;
  const sys = SYSTEMS[S.current];
  const first = !S.scanned.has(S.current);
  S.scanned.add(S.current);
  const base = first ? 9 + sys.worlds.length * 2 + sys.relicsTotal * 2 : 2;
  const gain = Math.round(base * (1 + 0.6 * S.upgrades.scanner));
  S.science += gain; S.scienceEarned += gain;
  sfx.scan();
  const site = SITE_KINDS[(S.current * 3 + S.day) % SITE_KINDS.length];
  log('violet', `${first ? 'Deep scan' : 'Rescan'} of <b>${sys.name}</b>: +${gain} science. A ${site} answers the ping; ${sys.relicsTotal - (S.relicsTaken[sys.id] || 0)} relics still buried.`);
  setStatus(`Scan complete: +${gain} science. Sell data or keep it for the archive contract.`);
  advanceDays(1);
  checkContracts(); refresh(); checkEnd();
}
function land() {
  if (S.over || S.paused || S.surface) return;
  S.surface = makeSurface(S.current, false);
  S.landed.add(S.current);
  sfx.click();
  log('', `Rover down on <b>${SYSTEMS[S.current].name}</b>. Battery ${batteryMax()}, four sites on the grid.`);
  setStatus('Rover deployed. Drive with WASD or arrows; launch when done.');
  switchView('surface');
  checkContracts(); refresh();
}
function launch() {
  if (!S.surface) return;
  const haul = S.surface.haul.length ? S.surface.haul.join(', ') : 'an empty hold';
  log('gold', `Rover launched from <b>${SYSTEMS[S.surface.systemId].name}</b> with ${haul}.`);
  S.surface = null;
  sfx.travel();
  setStatus('Back in orbit. Plot the next lane from the star chart.');
  advanceDays(1);
  switchView('chart');
  checkContracts(); refresh(); checkEnd();
}
function driveRover(dx, dy) {
  if (!S.surface || S.paused || S.over) return;
  const surf = S.surface;
  if (surf.battery <= 0) { setStatus('Rover battery spent. Launch to orbit.'); sfx.hurt(); return; }
  const nx = clamp(surf.rover.x + dx, 0, SURF_W - 1);
  const ny = clamp(surf.rover.y + dy, 0, SURF_H - 1);
  if (nx === surf.rover.x && ny === surf.rover.y) return;
  const tile = surf.tiles.find((t) => t.x === nx && t.y === ny);
  if (tile.kind === 'rock') { setStatus('Rock outcrop blocks the rover.'); sfx.click(); return; }
  surf.rover.x = nx; surf.rover.y = ny;
  if (dx !== 0) surf.rover.dir = dx;
  surf.battery -= 1;
  beep(320 + (nx + ny) * 12, 0.05, 'triangle', 0.025);
  collectTile(tile);
  refresh();
  checkEnd();
}
function collectTile(tile) {
  const surf = S.surface, sys = SYSTEMS[surf.systemId];
  const salvage = 1 + 0.5 * S.upgrades.cargo;
  if (tile.kind === 'relic') {
    const name = RELIC_NAMES[(S.relics + surf.systemId) % RELIC_NAMES.length];
    S.relics += 1;
    S.relicsTaken[sys.id] = (S.relicsTaken[sys.id] || 0) + 1;
    surf.haul.push(name); surf.collected++;
    log('gold', `Recovered the <b>${name}</b> on ${sys.name}. Relics ${S.relics}/60.`);
    setStatus(`Relic recovered: ${name} (${S.relics}/60).`);
    sfx.pickup(); tile.kind = 'plain';
  } else if (tile.kind === 'site') {
    const cr = Math.round(22 * salvage), sci = Math.round(6 * (1 + 0.6 * S.upgrades.scanner));
    S.credits += cr; S.science += sci; S.scienceEarned += sci; S.sitesFound += 1;
    surf.haul.push('site survey'); surf.collected++;
    log('teal', `Surveyed a <b>${SITE_KINDS[(sys.id + S.sitesFound) % SITE_KINDS.length]}</b> on ${sys.name}: +${cr} credits, +${sci} science. Sites ${S.sitesFound}/144.`);
    setStatus(`Site surveyed: +${cr} cr, +${sci} science.`);
    sfx.coin(); tile.kind = 'plain';
  } else if (tile.kind === 'sample') {
    const sci = Math.round(8 * (1 + 0.6 * S.upgrades.scanner));
    S.science += sci; S.scienceEarned += sci; surf.collected++;
    log('violet', `Xenobotany sample bagged on ${sys.name}: +${sci} science.`);
    setStatus(`Sample collected: +${sci} science.`);
    sfx.pickup(); tile.kind = 'plain';
  } else if (tile.kind === 'crystal') {
    const cr = Math.round(30 * salvage);
    S.credits += cr; surf.haul.push('crystal cluster'); surf.collected++;
    log('', `Crystal cluster cut on ${sys.name}: +${cr} credits.`);
    setStatus(`Crystals sold forward: +${cr} credits.`);
    sfx.coin(); tile.kind = 'plain';
  } else if (tile.kind === 'fissure') {
    S.hull -= 6; surf.battery = Math.max(0, surf.battery - 3);
    log('rose', `Rover cracked a fissure on ${sys.name}: hull −6, battery −3.`);
    setStatus('Fissure! Hull −6, battery −3. Steer clear of the red cracks.');
    sfx.hurt(); tile.kind = 'plain';
  }
  checkContracts();
}
function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const tier = S.upgrades[id];
  if (tier >= 3 || S.credits < u.cost[tier]) return;
  S.credits -= u.cost[tier];
  S.upgrades[id] += 1;
  if (id === 'plating') S.hull = Math.min(maxHull(), S.hull + 25);
  log('teal', `Refit fitted: <b>${u.name}</b> tier ${S.upgrades[id]}. ${u.effect(S.upgrades[id])}.`);
  setStatus(`${u.name} tier ${S.upgrades[id]} fitted.`);
  sfx.coin(); refresh();
}
function dockService(kind) {
  if (kind === 'refuel' && S.credits >= 20 && S.fuel < maxFuel()) {
    S.credits -= 20; S.fuel = Math.min(maxFuel(), S.fuel + 20);
    log('', `Refuelled +20 at ${SYSTEMS[S.current].name}. Fuel ${S.fuel}/${maxFuel()}.`);
    setStatus('Fuel topped up.');
  } else if (kind === 'repair' && S.credits >= 40 && S.hull < maxHull()) {
    S.credits -= 40; S.hull = Math.min(maxHull(), S.hull + 20);
    log('', `Hull patched +20 at ${SYSTEMS[S.current].name}. Hull ${S.hull}/${maxHull()}.`);
    setStatus('Hull repaired.');
  } else if (kind === 'sell' && S.science >= 10) {
    const cr = S.science * 2;
    S.credits += cr;
    log('violet', `Sold survey data: +${cr} credits.`);
    setStatus(`Science data sold for ${cr} credits.`);
    S.science = 0;
  } else return;
  sfx.coin(); refresh();
}

/* ---------------- overlay: pause / help / end ---------------- */
let overlayMode = null;
function showOverlay(title, bodyHtml, primaryLabel) {
  $('overlay-title').textContent = title;
  $('overlay-body').innerHTML = bodyHtml;
  $('overlay-primary').textContent = primaryLabel;
  $('overlay').hidden = false;
}
function hideOverlay() { $('overlay').hidden = true; overlayMode = null; }
function togglePause(force) {
  if (S.over) return;
  S.paused = force !== undefined ? force : !S.paused;
  if (S.paused) {
    overlayMode = 'pause';
    showOverlay('Paused — Ledger Held',
      `<p>Day <b>${S.day}/90</b> · ${S.charted.size}/36 systems charted · ${S.relics}/60 relics recovered · ${S.sitesFound}/144 sites found.</p>
       <p>Fuel ${S.fuel}, hull ${S.hull}/${maxHull()}, credits ${S.credits}, science ${S.science}. The stars wait; the charter clock does not advance while paused.</p>`, 'Resume');
  } else hideOverlay();
}
function showHelp() {
  overlayMode = 'help'; S.paused = true;
  showOverlay('How to Play — Perihelion Ledger',
    `<p>Win by <b>charting all 36 systems</b> or <b>recovering 60 relics</b> before <b>Day 90</b>. Lose if the hull reaches 0 or the charter expires.</p>
     <ul>
       <li><b>Star Chart (1):</b> click a star to plot distance, fuel, days and hazards, then Travel. Gas giants refund fuel on a gravity assist; storm lanes damage the hull.</li>
       <li><b>Scan</b> the system you orbit for science (1 day). <b>Land Rover</b> to drive its surface.</li>
       <li><b>Rover Surface (2):</b> drive with <b>WASD / arrows</b>. Collect relics, survey 4 sites per system (144 total), bag samples and crystals, avoid red fissures. Battery is finite — launch before it dies.</li>
       <li><b>Atlas Codex (3):</b> all 36 systems at a glance; click a card to plot toward it.</li>
       <li><b>Refit Yard (4):</b> six upgrade lines, refuel, repair, and sell science data.</li>
       <li>Contracts pay credits automatically. Keys: <b>1–4</b> stations, <b>P</b> pause, <b>H</b> help, <b>M</b> sound.</li>
     </ul>`, 'Back to the Voyage');
}
function newVoyage() {
  const sound = S ? S.sound : true;
  S = freshState(); S.sound = sound;
  hideOverlay();
  log('teal', 'Ledger opened at <b>Driftmarket</b>. Thirty-six systems, sixty relics, ninety days.');
  log('', 'Click a star on the chart to plot your first lane. Scan and land before you leave.');
  setStatus('New voyage. Plot a course from the star chart.');
  switchView('chart');
  refresh();
}

/* ---------------- input ---------------- */
function bindInput() {
  for (const el of document.querySelectorAll('.tab')) {
    el.addEventListener('click', () => { sfx.click(); switchView(el.dataset.view); });
  }
  $('btn-travel').addEventListener('click', travel);
  $('btn-scan').addEventListener('click', scan);
  $('btn-land').addEventListener('click', land);
  $('btn-launch').addEventListener('click', launch);
  $('btn-restart').addEventListener('click', newVoyage);
  $('btn-refuel').addEventListener('click', () => dockService('refuel'));
  $('btn-repair').addEventListener('click', () => dockService('repair'));
  $('btn-sell').addEventListener('click', () => dockService('sell'));
  $('btn-pause').addEventListener('click', () => togglePause());
  $('btn-help').addEventListener('click', showHelp);
  $('btn-sound').addEventListener('click', toggleSound);
  $('overlay-primary').addEventListener('click', () => {
    if (S.over) newVoyage();
    else { S.paused = false; hideOverlay(); }
  });
  $('overlay-restart').addEventListener('click', newVoyage);
  $('chart-canvas').addEventListener('click', (ev) => {
    const cv = $('chart-canvas'), rect = cv.getBoundingClientRect();
    const mx = (ev.clientX - rect.left) / rect.width, my = (ev.clientY - rect.top) / rect.height;
    let best = null, bestD = 0.045;
    for (const s of SYSTEMS) {
      const d = Math.hypot(s.x - mx, (s.y - my) * (cv.height / cv.width));
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best) selectSystem(best.id);
  });
  document.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === '1') switchView('chart');
    else if (k === '2') switchView('surface');
    else if (k === '3') switchView('codex');
    else if (k === '4') switchView('yard');
    else if (k === 'p' || k === 'escape') { if (!S.over) togglePause(); }
    else if (k === 'h' || k === '?') showHelp();
    else if (k === 'm') toggleSound();
    else if (S.view === 'surface' && S.surface) {
      const moves = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
      if (moves[k]) { ev.preventDefault(); driveRover(moves[k][0], moves[k][1]); }
    }
  });
}
function toggleSound() {
  S.sound = !S.sound;
  $('btn-sound').textContent = S.sound ? 'Sound On' : 'Sound Off';
  if (S.sound) sfx.click();
}

/* ---------------- main loop & boot ---------------- */
function frame(now) {
  if (!S.paused) {
    if (S.view === 'chart') drawChart(now);
    else if (S.view === 'surface') drawSurface(now);
  }
  requestAnimationFrame(frame);
}
function boot() {
  const hash = (location.hash || '').replace('#', '');
  const demoViews = { chart: 'chart', surface: 'surface', codex: 'codex', yard: 'yard' };
  if (demoViews[hash]) {
    S = demoState(demoViews[hash]);
    if (hash === 'surface') {
      S.surface = makeSurface(S.current, true);
      S.surface.rover = { x: 6, y: 5, dir: 1 };
    }
    S.log = DEMO_LOG.map((e, i) => ({ day: 34 - i * 2, kind: e[0], html: e[1] }));
    bindInput();
    switchView(S.view);
    setStatus('Day 34 of the survey: 15/36 systems charted, 17/60 relics recovered. The ledger is open.');
  } else {
    S = freshState();
    bindInput();
    log('teal', 'Ledger opened at <b>Driftmarket</b>. Thirty-six systems, sixty relics, ninety days.');
    log('', 'Click a star on the chart to plot your first lane. Scan and land before you leave.');
    switchView('chart');
  }
  refresh();
  requestAnimationFrame(frame);
}
document.addEventListener('DOMContentLoaded', boot);
