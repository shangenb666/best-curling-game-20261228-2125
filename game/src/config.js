// Sheet geometry and match rules for "The Broom Decides Who Sleeps in the House".
// The sheet is drawn top-down, hack on the left, house on the right, in a
// 1280x720 logical canvas that CSS scales to the window.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 56, y: 118, w: 1168, h: 486 };
export const HACK = { x: 168, y: SHEET.y + SHEET.h / 2 };
export const HOUSE = { x: 1032, y: SHEET.y + SHEET.h / 2, r: 152 };
export const RINGS = [
  { r: 152, fill: '#2e6fd8' },   // 12-foot
  { r: 102, fill: '#f4f8fc' },   // 8-foot
  { r: 56, fill: '#d83a34' },    // 4-foot
  { r: 20, fill: '#f4f8fc' },    // button
];
export const LINES = {
  hog: 372,          // a stone that stops short of here is removed
  tee: HOUSE.x,      // through the button
  back: HOUSE.x + HOUSE.r + 26,
  centerY: HOUSE.y,
};
export const STONE_R = 17;
export const TEAMS = [
  { id: 0, name: 'RED', handle: '#d83a34', dark: '#8f1d18', light: '#ff8a80' },
  { id: 1, name: 'YELLOW', handle: '#f2b705', dark: '#9a7300', light: '#ffe082' },
];
export const MATCH = { ends: 4, stonesPerEnd: 6 };
export const PHYSICS = {
  friction: 96,        // px/s^2 of ice drag on an unswept stone
  sweptFriction: 52,   // sweeping polishes the pebble: the stone runs farther
  // Draw weight check: sqrt(2 * 96 * 864) = 407 px/s stops on the button.
  curlAccel: 17,       // lateral px/s^2 at full handle, grows as speed falls
  sweptCurl: 0.42,     // sweeping also holds the line straighter
  restitution: 0.94,   // granite on granite is nearly elastic
  stopSpeed: 4,
  minPower: 185,       // delivery speed range, px/s (softest throw dies before the hog line)
  maxPower: 640,
};
export const AIM = { maxAngle: 0.16, angleStep: 0.0016, chargeRate: 0.85 };
