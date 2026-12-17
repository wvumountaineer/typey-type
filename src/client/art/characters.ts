// The 14 characters, hand-drawn SVG with a #2b2233 outline. Each returns markup in its own units with the origin
// at the feet unless its comment says otherwise. No show, outside picture or tool made them.
import { OL, blob, c, cheek, e, eye, f, line, ol, p, r } from './ink';

// ---- Sky Spotter: weather sprites, each an animal made of weather ----
export function nimbet() { // a lamb whose fleece is a dawn-pink cloud, with curled horns and lavender hooves
  let o = '';
  ([[-22, 0], [-9, 0], [11, 0], [24, 0]] as const).forEach((l) => { o += r(l[0] - 4.5, -24, 9, 22, 4, '#fff1df', ol(2.2)) + r(l[0] - 4.5, -7, 9, 7, 3, '#9b8ac9', ol(2.2)); });
  o += blob([[-30, -40, 14], [-16, -52, 16], [2, -56, 17], [19, -50, 15], [28, -36, 13], [-24, -27, 13], [-4, -27, 15], [14, -27, 14], [-44, -44, 7]], '#ffd3cc');
  ([[-20, -44], [-2, -40], [14, -38], [-8, -30], [6, -52]] as const).forEach((k) => { o += p('M' + (k[0] - 4) + ' ' + k[1] + ' q4 -6 8 0', 'none', ol(1.6, '#e59a92')); });
  o += e(30, -62, 10, 4.6, '#fff1df', ol(2.2) + ' transform="rotate(-25 30 -62)"') + e(30, -62, 6, 2.2, '#ffb8c0', ' transform="rotate(-25 30 -62)"');
  o += e(42, -50, 13, 14.5, '#fff3e3', ol(2.4));
  o += blob([[36, -64, 7], [44, -65, 6.5]], '#ffd3cc', 1.1);
  o += p('M30 -60 a7 7 0 1 1 7 7 a3.5 3.5 0 1 1 -3.5 -3.5', 'none', ol(3.6, '#c98f4a')) + p('M30 -60 a7 7 0 1 1 7 7 a3.5 3.5 0 1 1 -3.5 -3.5', 'none', ol(2, '#efc27a'));
  o += eye(46, -52, 2.8) + cheek(50, -44) + p('M44 -41 q3 2.5 6 0', 'none', ol(1.6));
  return o;
}
export function sunpip() { // a round gold chick whose tail fans out like sunrise rays
  let o = '';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.62 + i * 0.13), x1 = -10 + Math.cos(a) * 8, y1 = -30 + Math.sin(a) * 8, x2 = -10 + Math.cos(a) * 30, y2 = -30 + Math.sin(a) * 30;
    const nx = -Math.sin(a) * 5, ny = Math.cos(a) * 5;
    o += p('M' + f(x1 + nx) + ' ' + f(y1 + ny) + ' L' + f(x2) + ' ' + f(y2) + ' L' + f(x1 - nx) + ' ' + f(y1 - ny) + ' Z', i % 2 ? '#ffb020' : '#ff7f50', ol(2));
  }
  o += p('M-6 -12 v10 m0 0 l-5 2 m5 -2 l4 2 M8 -12 v10 m0 0 l-5 2 m5 -2 l4 2', 'none', ol(2.6, '#e8742a'));
  o += '<defs><linearGradient id="sp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe15a"/><stop offset="1" stop-color="#ffc23a"/></linearGradient></defs>';
  o += e(2, -30, 21, 20, 'url(#sp-g)', ol(2.4));
  o += e(5, -24, 12, 10, '#fff3bf');
  o += p('M-6 -32 q-6 8 2 14 q8 -2 9 -10 z', '#ffcf2e', ol(2));
  o += p('M2 -50 q-2 -10 6 -12 q-4 6 2 10', '#ff9f1c', ol(2));
  o += eye(11, -37, 2.6) + cheek(15, -30) + p('M20 -35 l9 3 l-9 3 z', '#ff8a2a', ol(1.8));
  return o;
}
export function splosh() { // a small frog made of rainwater, with a ripple at its feet
  let o = '';
  o += e(0, -1, 32, 4.5, 'none', ol(1.6, '#3aa7a0') + ' opacity="0.6"') + e(0, -1, 20, 2.6, 'none', ol(1.2, '#3aa7a0') + ' opacity="0.45"');
  o += e(-22, -8, 11, 7, '#8ee0d6', ol(2.2, '#24726d')) + e(22, -8, 11, 7, '#8ee0d6', ol(2.2, '#24726d'));
  o += e(0, -20, 25, 19, '#8ee0d6', ol(2.4, '#24726d'));
  o += c(-12, -38, 9, '#8ee0d6', ol(2.4, '#24726d')) + c(12, -38, 9, '#8ee0d6', ol(2.4, '#24726d')) + e(0, -30, 18, 8, '#8ee0d6');
  o += c(-12, -38, 5.4, '#ffffff') + c(12, -38, 5.4, '#ffffff') + eye(-11, -38, 3) + eye(13, -38, 3);
  o += p('M-10 -24 q10 8 20 0', 'none', ol(2, '#24726d')) + cheek(-16, -26, '#6fc3ff') + cheek(16, -26, '#6fc3ff');
  o += p('M-14 -18 q-4 -6 0 -10 q4 4 0 10 z', '#ffffff', ' opacity="0.55"') + e(10, -12, 6, 3, '#ffffff', ' opacity="0.35"');
  o += e(-8, -2, 6, 3, '#8ee0d6', ol(2, '#24726d')) + e(8, -2, 6, 3, '#8ee0d6', ol(2, '#24726d'));
  return o;
}

// ---- Rooftop Swing ----
export function hooksley(reach?: number) { // a blond gibbon courier with a dark face ringed in white, a teal satchel and a mustard scarf; origin at the gripping hand
  const rx = reach ?? 1;
  let o = '';
  o += p('M-6 26 C -8 14 -4 4 0 0', 'none', ol(9.5)) + p('M-6 26 C -8 14 -4 4 0 0', 'none', ' stroke="#e6c88e" stroke-width="6" stroke-linecap="round"');
  o += c(0, 0, 4.5, '#5c3d2e', ol(1.6));
  o += p('M-16 62 q-6 10 -14 12 M-4 62 q4 10 12 10', 'none', ol(9.5)) + p('M-16 62 q-6 10 -14 12 M-4 62 q4 10 12 10', 'none', ' stroke="#e6c88e" stroke-width="6" stroke-linecap="round"');
  o += e(-10, 46, 14, 19, '#e6c88e', ol(2.4)) + e(-7, 48, 7, 11, '#f3e2bd');
  o += p('M-2 34 C 14 ' + f(34 - 6 * rx) + ' 26 ' + f(30 - 12 * rx) + ' ' + f(34 * rx + 4) + ' ' + f(26 - 10 * rx), 'none', ol(9.5)) + p('M-2 34 C 14 ' + f(34 - 6 * rx) + ' 26 ' + f(30 - 12 * rx) + ' ' + f(34 * rx + 4) + ' ' + f(26 - 10 * rx), 'none', ' stroke="#e6c88e" stroke-width="6" stroke-linecap="round"');
  o += line(-2, 30, -22, 52, '#1f6b67', 3) + r(-34, 46, 18, 15, 3, '#2f8f8a', ol(2.2)) + r(-34, 46, 18, 5, 2, '#277a76') + r(-27.5, 49, 5, 4, 1, '#e6b54a');
  o += c(-14, 18, 14, '#e6c88e', ol(2.4));
  o += c(-12, 21, 9.5, '#fff6e6') + e(-12, 21.5, 7.4, 7.6, '#5c3d2e');
  o += c(-15, 19.5, 1.7, '#ffffff') + c(-9, 19.5, 1.7, '#ffffff') + c(-15, 19.5, 1, OL) + c(-9, 19.5, 1, OL) + p('M-14.5 25 q2.5 2 5 0', 'none', ol(1.3, '#fff6e6'));
  o += p('M-26 30 q14 6 26 -2 q-2 6 -6 8 q-10 4 -20 -2 z', '#e9b23a', ol(2)) + p('M-22 33 q-10 8 -14 18 q6 -2 10 -6', '#e9b23a', ol(2));
  return o;
}

// ---- Jump Run ----
export function hopley() { // a rust-red kangaroo courier with a navy seed satchel; no hat
  let o = '';
  o += p('M-12 -14 Q -40 -10 -52 2 Q -36 -2 -10 -6 Z', '#c8643a', ol(2.4));
  o += e(8, -4, 20, 5.5, '#a84f2c', ol(2.4));
  o += e(-4, -24, 18, 17, '#c8643a', ol(2.4));
  o += e(4, -50, 15, 24, '#c8643a', ol(2.4) + ' transform="rotate(-8 4 -50)"') + e(9, -45, 8.5, 15, '#f6dcc0', ' transform="rotate(-8 9 -45)"');
  o += p('M14 -54 q10 4 10 14', 'none', ol(7)) + p('M14 -54 q10 4 10 14', 'none', ' stroke="#c8643a" stroke-width="4" stroke-linecap="round"');
  o += line(18, -66, -10, -36, '#22355e', 3) + r(-20, -42, 17, 14, 3, '#2f4a7a', ol(2.2)) + e(-11.5, -35, 3, 4, '#e6b54a', ol(1.2));
  o += e(5, -96, 4.5, 12, '#c8643a', ol(2.2) + ' transform="rotate(-14 5 -96)"') + e(5, -95, 2, 8, '#f2a98a', ' transform="rotate(-14 5 -95)"');
  o += e(16, -97, 4.5, 12, '#c8643a', ol(2.2) + ' transform="rotate(12 16 -97)"') + e(16, -96, 2, 8, '#f2a98a', ' transform="rotate(12 16 -96)"');
  o += e(14, -78, 13, 12, '#c8643a', ol(2.4)) + e(26, -74, 10, 7, '#d9784c', ol(2.2)) + e(34, -75.5, 3, 2.4, OL);
  o += eye(17, -81, 2.4) + cheek(22, -71);
  return o;
}

// ---- Tunnel Train ----
export function beetleBody(x: number, y: number, s: number) {
  return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + s + ')">' + c(0, 2, 16, '#ffd35a', ' opacity="0.35"') + e(0, -2, 6, 7, '#3a2a10', ol(1.4)) + e(0, 3, 5, 4.5, '#ffe98a') + line(-2, -8, -5, -13, '#3a2a10', 1.4) + line(2, -8, 5, -13, '#3a2a10', 1.4) + '</g>';
}
export function nubbin() { // a blue-grey mole in a green beanie, lit by a lantern beetle riding on top; peach nose, no hard hat
  let o = '';
  o += e(-11, -3, 10, 4.5, '#eab48e', ol(2.2)) + e(11, -3, 10, 4.5, '#eab48e', ol(2.2));
  o += e(0, -30, 25, 27, '#4c5670', ol(2.4)) + e(6, -24, 14, 15, '#68738f');
  o += p('M20 -32 l14 -6 l-2 7 l6 0 l-4 6 l5 3 l-15 3 z', '#eab48e', ol(2.2));
  o += e(24, -44, 11, 8, '#68738f', ol(2.2)) + e(34, -45, 5.5, 4.5, '#e8a27a', ol(2));
  o += p('M13 -48 q3 -3 6 0', 'none', ol(2)) + cheek(18, -38, '#f4b6a0');
  o += line(30, -40, 44, -36, '#2b2233', 1, ' opacity="0.6"') + line(30, -42, 44, -44, '#2b2233', 1, ' opacity="0.6"');
  o += p('M-22 -46 Q -20 -70 0 -70 Q 18 -70 20 -50 Z', '#4f9a5a', ol(2.4)) + r(-24, -50, 46, 7, 3.5, '#3f8048', ol(2.2));
  ([-14, -6, 2, 10] as const).forEach((x) => { o += line(x, -66, x + 1, -52, '#3f8048', 1.6); });
  o += beetleBody(-2, -76, 1);
  return o;
}

// ---- Backyard Balloons ----
export function badgerHead() {
  let o = '';
  o += c(-13, -15, 5, '#3a3a3a', ol(2)) + c(13, -15, 5, '#3a3a3a', ol(2));
  o += e(0, 0, 18, 15.5, '#f5f2ea', ol(2.4));
  o += p('M-8 -14 Q -7 -4 -4 6 L -8 7 Q -13 -3 -12 -13 Z M8 -14 Q 7 -4 4 6 L 8 7 Q 13 -3 12 -13 Z', '#2e2e2e');
  o += c(-7, -2, 1.8, '#ffffff') + c(7, -2, 1.8, '#ffffff') + e(0, 9, 4, 3, '#2e2e2e') + p('M-3 13 q3 2 6 0', 'none', ol(1.4));
  return o;
}
export function sorrel() { // the parent badger, in a green gardening apron
  let o = '';
  o += e(-9, -3, 8, 4, '#2e2e2e', ol(2)) + e(9, -3, 8, 4, '#2e2e2e', ol(2));
  o += e(0, -34, 22, 30, '#a39a8c', ol(2.4));
  o += p('M-14 -46 h28 v30 q-14 8 -28 0 z', '#5b8f4a', ol(2.2)) + r(-6, -36, 12, 9, 2, '#4a7a3c', ol(1.6)) + line(-14, -46, -18, -60, '#4a7a3c', 2.4) + line(14, -46, 18, -60, '#4a7a3c', 2.4);
  o += p('M-20 -44 q-10 10 -6 22', 'none', ol(8)) + p('M-20 -44 q-10 10 -6 22', 'none', ' stroke="#4a4540" stroke-width="5" stroke-linecap="round"');
  o += p('M20 -44 q10 10 6 22', 'none', ol(8)) + p('M20 -44 q10 10 6 22', 'none', ' stroke="#4a4540" stroke-width="5" stroke-linecap="round"');
  o += '<g transform="translate(0 -74)">' + badgerHead() + '</g>';
  return o;
}
export function teasel(up?: boolean) { // the young badger, in a mustard T-shirt, reaching up
  let o = '';
  o += e(-7, -2.5, 6.5, 3.5, '#2e2e2e', ol(2)) + e(7, -2.5, 6.5, 3.5, '#2e2e2e', ol(2));
  if (up) o += p('M-12 -34 l-10 -22 M12 -34 l10 -22', 'none', ol(8)) + p('M-12 -34 l-10 -22 M12 -34 l10 -22', 'none', ' stroke="#4a4540" stroke-width="5" stroke-linecap="round"');
  o += e(0, -24, 16, 21, '#a39a8c', ol(2.4));
  o += p('M-15 -34 q15 -10 30 0 l0 14 q-15 6 -30 0 z', '#e8b23a', ol(2.2));
  o += '<g transform="translate(0 -54) scale(0.82)">' + badgerHead() + '</g>';
  return o;
}

// ---- Snack Shack ----
export function ladle(withLadle?: boolean) { // a brown sea otter cook in a white toque and teal apron; no glasses
  let o = '';
  o += e(0, -34, 19, 30, '#8a5a3a', ol(2.4)) + e(0, -30, 12, 22, '#efd9bf');
  o += p('M-13 -44 h26 v34 q-13 6 -26 0 z', '#2a8c8c', ol(2.2)) + c(0, -30, 3, '#f2efe6', ol(1.2));
  o += c(-15, -84, 5.5, '#7a4e30', ol(2)) + c(15, -84, 5.5, '#7a4e30', ol(2));
  o += c(0, -72, 17, '#8a5a3a', ol(2.4)) + e(0, -66, 12, 9, '#efd9bf');
  o += eye(-6, -75, 2.4) + eye(6, -75, 2.4) + e(0, -68, 4, 2.8, OL) + p('M-3 -63 q3 2.5 6 0', 'none', ol(1.4));
  o += '<path d="M-5 -66 l-14 -2 M-5 -64 l-14 3 M5 -66 l14 -2 M5 -64 l14 3" stroke="#5a3a22" stroke-width="1"/>';
  o += r(-15, -94, 30, 8, 3, '#f7f5ee', ol(2.2));
  o += blob([[-10, -100, 8], [0, -105, 9.5], [10, -100, 8]], '#f7f5ee', 1.1);
  if (withLadle) o += line(18, -52, 34, -80, '#9aa3ad', 3.4) + e(36, -84, 7, 4.5, '#9aa3ad', ol(2));
  o += p('M16 -50 q8 -4 10 -12', 'none', ol(8)) + p('M16 -50 q8 -4 10 -12', 'none', ' stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"');
  return o;
}
export function fish(col: string, flip?: boolean) {
  const d = flip ? -1 : 1;
  let o = '';
  o += p('M' + f(-20 * d) + ' 0 l ' + f(-14 * d) + ' -10 l 0 20 Z', col, ol(2));
  o += e(0, 0, 22, 14, col, ol(2.2)) + p('M' + f(-2 * d) + ' -13 q ' + f(6 * d) + ' -8 ' + f(12 * d) + ' 0', col, ol(1.8));
  o += c(11 * d, -3, 4.2, '#ffffff', ol(1.4)) + c(12 * d, -3, 2, OL) + p('M' + f(16 * d) + ' 5 q ' + f(2 * d) + ' 2 ' + f(4 * d) + ' 0', 'none', ol(1.4));
  return o;
}

// ---- Toy Dash ----
export function woolsey() { // a hand-knitted mint giraffe with cream spots, button eyes and coral yarn horns
  const st = ol(2.2);
  const knit = (x: number, y: number) =>
    p('M' + (x - 3) + ' ' + y + ' l3 4 l3 -4', 'none', ' stroke="#6fbf94" stroke-width="1.3" stroke-linecap="round"');
  let o = '';
  ([[-16, -2], [-6, -2], [10, -2], [20, -2]] as const).forEach((l) => { o += r(l[0] - 3.5, -26, 7, 24, 3, '#9ed9b8', st) + r(l[0] - 3.5, -6, 7, 5, 2, '#5aa37c'); });
  o += p('M-26 -38 q-10 4 -8 14', 'none', ol(2, '#5aa37c')) + c(-34, -22, 3.5, '#f07a6a', ol(1.4));
  o += e(2, -36, 26, 15, '#9ed9b8', st);
  o += p('M14 -44 L 20 -94 L 32 -94 L 28 -40 Z', '#9ed9b8', st);
  ([[-10, -38, 6], [6, -32, 5], [-4, -44, 4], [22, -62, 4], [26, -80, 3.5], [16, -36, 4]] as const).forEach((k) => { o += e(k[0], k[1], k[2], k[2] * 0.8, '#f4efe0', ol(1.2, '#6fbf94')); });
  for (let y = -86; y < -44; y += 9) o += knit(25, y);
  ([[-14, -30], [-2, -26], [10, -28], [-8, -36]] as const).forEach((k) => { o += knit(k[0], k[1]); });
  o += line(22, -98, 20, -110, '#5aa37c', 2.4) + line(30, -98, 32, -110, '#5aa37c', 2.4) + c(20, -112, 4, '#f07a6a', ol(1.6)) + c(32, -112, 4, '#f07a6a', ol(1.6));
  o += e(34, -98, 15, 9, '#9ed9b8', st) + e(44, -95, 6, 5, '#b9e6cc');
  o += c(34, -101, 3.2, '#2b2233') + line(32.4, -102.6, 35.6, -99.4, '#9ed9b8', 1) + line(35.6, -102.6, 32.4, -99.4, '#9ed9b8', 1);
  o += p('M40 -92 q3 2 6 0', 'none', ol(1.4)) + e(18, -100, 5, 2.6, '#9ed9b8', st + ' transform="rotate(-30 18 -100)"');
  return o;
}
export function clatter() { // a wooden pull duck on wheels, with a painted blue wing
  let o = '';
  o += p('M-26 -6 q-22 4 -34 18', 'none', ol(1.6, '#b9a27c'));
  o += r(-24, -12, 46, 6, 3, '#a8743f', ol(2));
  o += c(-14, -4, 8, '#8a5a34', ol(2.2)) + c(-14, -4, 2.6, '#e0c08a') + c(14, -4, 8, '#8a5a34', ol(2.2)) + c(14, -4, 2.6, '#e0c08a');
  o += p('M-26 -24 Q -28 -42 -6 -40 L 10 -40 Q 22 -40 24 -26 Q 22 -12 0 -12 L -20 -12 Q -30 -14 -26 -24 Z', '#e2a868', ol(2.4));
  o += p('M-14 -34 q12 -4 20 4 q-8 8 -20 2 z', '#3f7fbf', ol(1.8)) + p('M-10 -31 q6 -1 10 2', 'none', ' stroke="#ffffff" stroke-width="1.2" opacity="0.7"');
  o += p('M-22 -20 q20 3 40 -2 M-18 -16 q16 2 34 -1', 'none', ' stroke="#c98a4a" stroke-width="1.1" opacity="0.8"');
  o += c(18, -50, 12, '#e2a868', ol(2.4)) + p('M28 -50 l12 2 l-12 5 z', '#e8553a', ol(1.8)) + eye(21, -53, 2.6) + c(26, -46, 2.6, '#f0a07a', ' opacity="0.7"');
  return o;
}
export function sockling() { // a mustard sock with navy stripes, coral felt wings and spikes, button eyes
  let o = '';
  o += p('M-10 -62 C -24 -76 -40 -70 -42 -58 C -36 -60 -34 -54 -38 -50 C -32 -52 -28 -46 -30 -42 C -22 -46 -16 -50 -10 -48 Z', '#f07a6a', ol(2.2)) + p('M-14 -58 l-20 -2 M-14 -54 l-16 4', 'none', ol(1.4, '#c85a4a'));
  o += p('M-10 -66 l-6 -6 l0 8 M-10 -54 l-7 -5 l0 8 M-10 -42 l-7 -5 l0 8', '#f07a6a', ol(1.8));
  o += p('M-10 -78 L 10 -78 L 10 -26 Q 10 -12 26 -12 L 30 -12 Q 38 -12 38 -4 Q 38 2 30 2 L -4 2 Q -10 2 -10 -6 Z', '#f2c14e', ol(2.4));
  o += r(-10, -66, 20, 6, 0, '#2d3e6e') + r(-10, -52, 20, 6, 0, '#2d3e6e') + r(-10, -38, 20, 6, 0, '#2d3e6e');
  o += p('M26 -12 Q 38 -12 38 -4 Q 38 2 30 2 L 24 2 Q 28 -4 26 -12 Z', '#f07a6a') + p('M-10 -14 Q -10 2 -2 2 L 6 2 Q -4 -2 -2 -14 Z', '#f07a6a');
  o += r(-10, -80, 20, 7, 2, '#e0ac3a', ol(2));
  o += c(-3, -70, 4.6, '#ffffff', ol(1.6)) + c(5, -70, 4.6, '#ffffff', ol(1.6)) + c(-2.4, -70, 2.2, OL) + c(5.6, -70, 2.2, OL);
  o += p('M-4 -62 q4 3 8 0', 'none', ol(1.6));
  return o;
}

// ---- City Detective ----
export function ottley(withGlass?: boolean) { // a barn owl detective: white heart face, buff wings, plum flat cap and a brass magnifier
  let o = '';
  o += p('M-8 -2 l-4 4 m4 -4 l0 5 m0 -5 l4 4 M8 -2 l-4 4 m4 -4 l0 5 m0 -5 l4 4', 'none', ol(2.2, '#c98a5a'));
  o += e(0, -38, 23, 34, '#d9a95a', ol(2.4)) + e(0, -30, 15, 22, '#fff7ea');
  ([[-5, -36], [4, -28], [-3, -22], [6, -40], [0, -16]] as const).forEach((k) => { o += c(k[0], k[1], 1.2, '#c98a5a'); });
  o += p('M-22 -48 q-6 22 4 38 q6 -16 6 -34 z', '#c8964a', ol(2)) + p('M22 -48 q6 22 -4 38 q-6 -16 -6 -34 z', '#c8964a', ol(2));
  o += p('M0 -54 C -10 -72 -26 -64 -20 -50 C -16 -40 -6 -38 0 -34 C 6 -38 16 -40 20 -50 C 26 -64 10 -72 0 -54 Z', '#fff7ea', ol(2.2));
  o += e(-8, -52, 3.2, 3.6, OL) + c(-7, -53.5, 1.1, '#ffffff') + e(8, -52, 3.2, 3.6, OL) + c(9, -53.5, 1.1, '#ffffff');
  o += p('M-2 -46 l2 5 l2 -5 z', '#e6c9a0', ol(1.4));
  o += p('M-22 -64 Q -20 -80 0 -80 Q 20 -80 24 -66 Q 10 -70 -22 -64 Z', '#6b3a5a', ol(2.2)) + p('M-24 -64 Q 4 -72 30 -62 Q 28 -58 22 -60 Q 0 -64 -22 -60 Z', '#55304a', ol(2)) + c(0, -80, 2.6, '#55304a', ol(1.4));
  if (withGlass) o += line(18, -26, 30, -12, '#5a4630', 3.4) + c(35, -6, 8.5, '#cfe8f2', ol(3, '#c9a24a') + ' fill-opacity="0.7"') + p('M31 -9 q2 -3 5 -3', 'none', ' stroke="#ffffff" stroke-width="1.4"');
  return o;
}
export function inkly(flap?: number) { // an indigo hummingbird reporter with a gold throat and a notepad
  const a = flap ?? 0.5;
  let o = '';
  o += e(-6, -10, 14, 5, '#c9c2f2', ' opacity="0.75" transform="rotate(' + f(-40 + a * 40) + ' -2 -4)"');
  o += p('M-14 2 l-12 6 l2 -8 l-6 -4 z', '#3f3399', ol(1.8));
  o += e(0, 0, 13, 8, '#5b4bc4', ol(2.2) + ' transform="rotate(-12 0 0)"') + e(4, 3, 6, 4, '#f2b134');
  o += c(11, -6, 7, '#5b4bc4', ol(2.2)) + line(17, -7, 36, -10, OL, 2) + eye(13, -8, 1.7);
  o += e(-2, -6, 11, 4.4, '#d9d3fa', ol(1.4) + ' opacity="0.9" transform="rotate(' + f(-30 + a * 30) + ' 2 -4)"');
  o += r(-6, 8, 13, 16, 1.5, '#ffffff', ol(1.6)) + line(-3.5, 13, 4.5, 13, '#8a8a8a', 1) + line(-3.5, 17, 4.5, 17, '#8a8a8a', 1) + line(-3.5, 21, 2, 21, '#8a8a8a', 1);
  return o;
}