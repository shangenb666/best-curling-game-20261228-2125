// Match flow: alternate deliveries, you (RED) against the Yellow skip,
// four ends of six stones each. The team that does not score keeps or gains
// the hammer (last stone); a blank end keeps the hammer where it is.
import { AIM, HACK, HOUSE, MATCH, PHYSICS, TEAMS, VIEW } from './config.js';
import { anyMoving, applyHogRule, deliver, makeStone, scoreEnd, speedOf, stepStones } from './physics.js';
import { SHOT_NAMES, planShot, setSeed } from './ai.js';
import { draw } from './render.js';
import { chime, click, ensureAudio, setRumble, swish } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const g = {
  stones: [], trail: [], counting: null, delivered: null,
  end: 1, score: [0, 0], endScores: [], hammer: 1, turn: 0,
  left: [MATCH.stonesPerEnd, MATCH.stonesPerEnd],
  phase: 'aim', aimAngle: 0, aimPower: 408, spin: -0.7,
  charging: false, chargeDir: 1, sweeping: false,
  message: '', banner: null, aiTimer: 0, touched: false, frozen: false,
};
const keys = new Set();
let mouseDown = false, swishAt = 0;

function say(text) { g.message = text; status.textContent = text; }

function startEnd() {
  g.stones = []; g.trail = []; g.counting = null; g.delivered = null;
  g.left = [MATCH.stonesPerEnd, MATCH.stonesPerEnd];
  g.turn = 1 - g.hammer; // hammer throws last, so the other team leads off
  g.banner = null;
  beginTurn();
}

function beginTurn() {
  g.delivered = null; g.touched = false; g.sweeping = false;
  g.aimAngle = 0; g.aimPower = 408; g.spin = -0.7; g.charging = false;
  if (g.turn === 0) {
    g.phase = 'aim';
    say(`End ${g.end}: your stone, RED. Aim, set the handle, hold to charge.`);
  } else {
    const plan = planShot(g.stones, 1, g.left[1], g.hammer === 1);
    g.aimAngle = plan.angle; g.aimPower = plan.power; g.spin = plan.spin;
    g.phase = 'aiAim'; g.aiTimer = 1.5;
    say(`Yellow skip calls: ${SHOT_NAMES[plan.kind]}.`);
  }
}

function throwStone() {
  const stone = makeStone(g.turn, HACK.x, HACK.y);
  g.stones.push(stone);
  g.left[g.turn]--;
  g.delivered = stone; g.touched = false;
  deliver(stone, g.aimAngle, g.aimPower, g.spin);
  g.phase = 'sliding'; g.charging = false;
  say(g.turn === 0
    ? 'Away! Hold SPACE or the mouse to sweep — farther, straighter.'
    : 'Yellow stone away. Watch the curl bite as it slows.');
}

function settle() {
  setRumble(0);
  applyHogRule(g.delivered, g.touched);
  const result = scoreEnd(g.stones);
  g.counting = result.counting;
  if (g.left[0] === 0 && g.left[1] === 0) return finishEnd(result);
  g.turn = 1 - g.turn;
  beginTurn();
}

function finishEnd(result) {
  const per = [0, 0];
  if (result.team >= 0) {
    per[result.team] = result.points;
    g.score[result.team] += result.points;
    g.hammer = 1 - result.team; // scorer gives the hammer away
  } // blank end: hammer stays
  g.endScores.push(per);
  chime(result.points);
  const title = result.team < 0 ? `END ${g.end}: BLANK`
    : `END ${g.end}: ${TEAMS[result.team].name} SCORES ${result.points}`;
  if (g.end >= MATCH.ends) {
    g.phase = 'over';
    const winner = g.score[0] === g.score[1] ? 'A DRAW — shake hands'
      : `${TEAMS[g.score[0] > g.score[1] ? 0 : 1].name} WINS ${Math.max(...g.score)}–${Math.min(...g.score)}`;
    g.banner = { title: winner, sub: `Final: RED ${g.score[0]} — ${g.score[1]} YELLOW over ${MATCH.ends} ends`, hint: 'Press R or click to play another match' };
    say(winner);
    return;
  }
  g.phase = 'endBanner';
  g.banner = {
    title,
    sub: `Score RED ${g.score[0]} — ${g.score[1]} YELLOW · hammer to ${TEAMS[g.hammer].name}`,
    hint: 'Click or press SPACE for the next end',
  };
  say(title);
}

function newMatch() {
  g.end = 1; g.score = [0, 0]; g.endScores = []; g.hammer = 1;
  startEnd();
}

// ---- input: keyboard and mouse both play ----
function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * VIEW.w / r.width, y: (ev.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener('pointermove', ev => {
  if (g.phase !== 'aim' && g.phase !== 'charge') return;
  const p = toLogical(ev);
  const angle = Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x));
  g.aimAngle = Math.max(-AIM.maxAngle, Math.min(AIM.maxAngle, angle));
});
canvas.addEventListener('pointerdown', ev => {
  ensureAudio(); mouseDown = true; canvas.setPointerCapture(ev.pointerId);
  pressAction();
});
window.addEventListener('pointerup', () => { mouseDown = false; releaseAction(); });
window.addEventListener('keydown', ev => {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.code)) ev.preventDefault();
  if (ev.repeat) return;
  ensureAudio(); keys.add(ev.code);
  if (ev.code === 'Space') pressAction();
  if (ev.code === 'KeyR' && g.phase === 'over') newMatch();
});
window.addEventListener('keyup', ev => {
  keys.delete(ev.code);
  if (ev.code === 'Space') releaseAction();
});

function pressAction() {
  if (g.phase === 'aim') { g.phase = 'charge'; g.charging = true; g.chargeDir = 1; g.aimPower = PHYSICS.minPower; }
  else if (g.phase === 'endBanner') { g.end++; startEnd(); }
  else if (g.phase === 'over') newMatch();
}
function releaseAction() {
  if (g.phase === 'charge' && g.charging) throwStone();
}

function update(dt, time) {
  if (g.frozen) return;
  if (g.phase === 'aim' || g.phase === 'charge') {
    if (keys.has('ArrowLeft') || keys.has('KeyA')) g.aimAngle -= AIM.angleStep * dt * 60;
    if (keys.has('ArrowRight') || keys.has('KeyD')) g.aimAngle += AIM.angleStep * dt * 60;
    g.aimAngle = Math.max(-AIM.maxAngle, Math.min(AIM.maxAngle, g.aimAngle));
    if (keys.has('KeyQ')) g.spin = Math.max(-1, g.spin - dt * 1.6);
    if (keys.has('KeyE')) g.spin = Math.min(1, g.spin + dt * 1.6);
    if (g.phase === 'charge') {
      g.aimPower += g.chargeDir * AIM.chargeRate * (PHYSICS.maxPower - PHYSICS.minPower) * dt;
      if (g.aimPower >= PHYSICS.maxPower) { g.aimPower = PHYSICS.maxPower; g.chargeDir = -1; }
      if (g.aimPower <= PHYSICS.minPower) { g.aimPower = PHYSICS.minPower; g.chargeDir = 1; }
    }
  } else if (g.phase === 'aiAim') {
    g.aiTimer -= dt;
    if (g.aiTimer <= 0) throwStone();
  } else if (g.phase === 'sliding') {
    g.sweeping = (mouseDown || keys.has('Space')) && g.turn === 0 && speedOf(g.delivered) > 30;
    const before = { x: g.delivered.x, y: g.delivered.y };
    stepStones(g.stones, g.delivered, g.sweeping, dt, strength => {
      g.touched = true; click(strength);
    });
    if (g.sweeping && !g.delivered.out) {
      g.trail.push({ x1: before.x + 30, y1: before.y, x2: g.delivered.x + 30, y2: g.delivered.y, a: 1 });
      if (g.trail.length > 420) g.trail.splice(0, g.trail.length - 420);
      if (time - swishAt > 0.22) { swish(); swishAt = time; }
    }
    setRumble(Math.min(1, speedOf(g.delivered) / 520));
    if (!anyMoving(g.stones)) settle();
  }
  for (const t of g.trail) t.a = Math.max(0.25, t.a - dt * 0.02);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  draw(ctx, g, now / 1000);
  requestAnimationFrame(frame);
}

// ---- screenshot scenes (?shot=1..4): real game states, frozen for the camera ----
function place(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; g.stones.push(s); return s;
}
function brushTrailTo(x, y, bend = 26) {
  for (let i = 0; i < 46; i++) {
    const t = i / 46, t2 = (i + 1) / 46;
    const px = HACK.x + 40 + (x - HACK.x - 40) * t;
    const py = HACK.y + (y - HACK.y) * t + Math.sin(t * Math.PI) * bend;
    const qx = HACK.x + 40 + (x - HACK.x - 40) * t2;
    const qy = HACK.y + (y - HACK.y) * t2 + Math.sin(t2 * Math.PI) * bend;
    g.trail.push({ x1: px, y1: py, x2: qx, y2: qy, a: 0.45 + t * 0.55 });
  }
}
function shotScene(n) {
  setSeed(7);
  g.frozen = true;
  g.end = 3; g.score = [4, 3]; g.endScores = [[2, 0], [0, 3], [2, 0]];
  g.hammer = 1; g.left = [2, 2];
  if (n === 1) { // cover: your stone sliding in, sweepers working, house full
    place(1, HOUSE.x - 18, HOUSE.y - 34); place(0, HOUSE.x + 44, HOUSE.y + 30);
    place(1, HOUSE.x + 96, HOUSE.y - 62); place(0, HOUSE.x - 210, HOUSE.y - 8);
    place(1, HOUSE.x - 330, HOUSE.y + 66); place(0, HOUSE.x + 8, HOUSE.y + 96);
    const s = place(0, 690, HOUSE.y + 38); s.vx = 300; s.vy = -26; s.moving = true; s.spin = -0.7;
    g.delivered = s; g.turn = 0; g.phase = 'sliding'; g.sweeping = true;
    brushTrailTo(720, HOUSE.y + 34);
    g.counting = scoreEnd(g.stones).counting;
    say('Away! Sweeping hard — the stone runs farther and holds its line.');
  } else if (n === 2) { // aiming the draw around a guard, power charged
    place(1, HOUSE.x - 6, HOUSE.y + 10); place(0, HOUSE.x + 70, HOUSE.y - 48);
    place(1, HOUSE.x - 268, HOUSE.y - 4); place(0, HOUSE.x - 120, HOUSE.y + 88);
    place(1, HOUSE.x + 40, HOUSE.y + 104);
    g.turn = 0; g.phase = 'charge'; g.aimAngle = 0.048; g.aimPower = 412; g.spin = -0.8;
    brushTrailTo(HOUSE.x - 240, HOUSE.y + 60, 18);
    g.counting = scoreEnd(g.stones).counting;
    say('End 3: your stone, RED. Curl around the guard, draw to the button.');
  } else if (n === 3) { // take-out just landed, stones scattering
    place(0, HOUSE.x + 120, HOUSE.y - 88); place(1, HOUSE.x + 150, HOUSE.y + 40);
    place(0, HOUSE.x - 30, HOUSE.y + 58); place(1, HOUSE.x - 190, HOUSE.y - 70);
    const s = place(0, HOUSE.x - 46, HOUSE.y - 22); s.vx = 210; s.vy = 40; s.moving = true;
    g.delivered = s; g.turn = 0; g.phase = 'sliding'; g.sweeping = true;
    g.left = [1, 2];
    brushTrailTo(HOUSE.x - 16, HOUSE.y - 20, 30);
    say('Take-out! Yellow shot stone is gone — RED sits shot now.');
  } else { // end scored, banner over the finished house
    place(0, HOUSE.x - 14, HOUSE.y - 20); place(0, HOUSE.x + 52, HOUSE.y + 42);
    place(1, HOUSE.x + 104, HOUSE.y - 54); place(0, HOUSE.x - 190, HOUSE.y + 16);
    place(1, HOUSE.x - 300, HOUSE.y - 58); place(1, HOUSE.x + 16, HOUSE.y + 118);
    g.phase = 'endBanner'; g.left = [0, 0]; g.hammer = 1;
    g.counting = scoreEnd(g.stones).counting;
    brushTrailTo(HOUSE.x - 30, HOUSE.y - 8, 22);
    g.banner = {
      title: 'END 3: RED SCORES 2',
      sub: 'Score RED 4 — 3 YELLOW · hammer to YELLOW',
      hint: 'Gold rings mark the counting stones · click for end 4',
    };
    say('END 3: RED SCORES 2');
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotScene(Math.max(1, Math.min(4, Number(shot) || 1)));
else newMatch();
requestAnimationFrame(frame);
