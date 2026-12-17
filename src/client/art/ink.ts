// Hand-drawn SVG building blocks. Each returns markup for the inside of an <svg>; coordinates are plain numbers.
export const OL = '#2b2233';

export function f(n: number | string) {
  return (+n).toFixed(1);
}
function A(ex?: string) {
  return ex || '';
}
export function c(cx: number, cy: number, r: number, fill: string, ex?: string) {
  return '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '" fill="' + fill + '"' + A(ex) + '/>';
}
export function e(cx: number, cy: number, rx: number, ry: number, fill: string, ex?: string) {
  return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + fill + '"' + A(ex) + '/>';
}
export function r(x: number, y: number, w: number, h: number, rx: number, fill: string, ex?: string) {
  return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(rx) + '" fill="' + fill + '"' + A(ex) + '/>';
}
export function p(d: string, fill: string, ex?: string) {
  return '<path d="' + d + '" fill="' + fill + '"' + A(ex) + '/>';
}
export function ol(w?: number, col?: string) {
  return ' stroke="' + (col || OL) + '" stroke-width="' + (w || 2.4) + '" stroke-linejoin="round" stroke-linecap="round"';
}
export function line(x1: number, y1: number, x2: number, y2: number, col: string, w: number, ex?: string) {
  return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' + A(ex) + '/>';
}
export function g(x: number, y: number, s: number, inner: string, flip?: boolean) {
  return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + (flip ? -s : s) + ' ' + s + ')">' + inner + '</g>';
}
export function eye(x: number, y: number, r0: number) {
  return c(x, y, r0, OL) + c(x + r0 * 0.35, y - r0 * 0.4, r0 * 0.38, '#ffffff');
}
export function cheek(x: number, y: number, col?: string) {
  return e(x, y, 4.2, 2.6, col || '#ff9aa2', ' opacity="0.7"');
}
/** An outlined cluster of circles: every outline first, then every fill, so the outlines show only on the edge. */
export function blob(circles: [number, number, number][], fill: string, w?: number) {
  let o = '';
  circles.forEach((k) => { o += c(k[0], k[1], k[2], fill, ol((w || 2.4) * 2)); });
  circles.forEach((k) => { o += c(k[0], k[1], k[2], fill); });
  return o;
}

