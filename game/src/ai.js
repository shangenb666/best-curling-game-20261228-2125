// The Yellow skip: reads the house, picks a shot (draw, guard, freeze or
// take-out), and delivers it with human-sized error. It plans around the
// hammer: with last stone it plays for two, without it, for a steal or blank.
import { HACK, HOUSE, PHYSICS } from './config.js';
import { distToButton } from './physics.js';

let seed = 20261229;
export function setSeed(n) { seed = n >>> 0; }
function rand() { // mulberry32, so screenshot scenes are reproducible
  seed = (seed + 0x6D2B79F5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function gauss() { return (rand() + rand() + rand() - 1.5) / 1.5; } // -1..1, centred

// Speed that stops a stone after travelling `dist` px on unswept ice.
export function weightFor(dist) {
  return Math.sqrt(Math.max(0, 2 * PHYSICS.friction * dist));
}

export function planShot(stones, team, stonesLeft, hasHammer) {
  const live = stones.filter(s => !s.out);
  const mine = live.filter(s => s.team === team);
  const theirs = live.filter(s => s.team !== team)
    .sort((a, b) => distToButton(a) - distToButton(b));
  const myBest = mine.length ? Math.min(...mine.map(distToButton)) : Infinity;
  const theirBest = theirs.length && distToButton(theirs[0]) < HOUSE.r + 8
    ? theirs[0] : null;
  let kind = 'draw', tx = HOUSE.x, ty = HOUSE.y + (rand() - 0.5) * 40, extra = 0;

  if (theirBest && distToButton(theirs[0]) < myBest) {
    if (stonesLeft <= 2 || distToButton(theirs[0]) < 70) {
      kind = 'takeout'; tx = theirs[0].x; ty = theirs[0].y; extra = 270;
    } else {
      kind = 'freeze'; tx = theirs[0].x - 40; ty = theirs[0].y;
    }
  } else if (mine.length && myBest < 80 && stonesLeft > 2) {
    kind = 'guard'; tx = HOUSE.x - 300; ty = HOUSE.y + (rand() - 0.5) * 90;
  } else if (hasHammer && stonesLeft === 1 && myBest === Infinity) {
    kind = 'draw'; tx = HOUSE.x - 12; ty = HOUSE.y;
  }
  const dx = tx - HACK.x, dy = ty - HACK.y;
  // Screen y grows downward: positive handle curls the stone down-screen.
  const spin = dy > 6 ? 0.7 : dy < -6 ? -0.7 : (rand() < 0.5 ? -0.6 : 0.6);
  // Aim off-line against the curl the handle will add, then add skip error.
  const angle = Math.atan2(dy, dx) - spin * 0.03 + gauss() * 0.006;
  const power = Math.min(PHYSICS.maxPower,
    weightFor(Math.hypot(dx, dy) + extra) * (1 + gauss() * 0.022));
  return { kind, angle, power, spin };
}

export const SHOT_NAMES = {
  draw: 'draw to the button', guard: 'guard out front',
  freeze: 'freeze on the shot stone', takeout: 'take-out weight',
};
