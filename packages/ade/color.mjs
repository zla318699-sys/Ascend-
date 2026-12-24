/** Small, dependency-free colour maths: sRGB, OKLCH and WCAG contrast. */
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export const parseHex = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
export const toHex = (rgb) =>
  '#' + rgb.map((c) => Math.round(clamp01(c) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export const luminance = (hex) => {
  const [r, g, b] = parseHex(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export const hexToOklch = (hex) => {
  const [r, g, b] = parseHex(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
};

const oklchToRgb = ({ l, c, h }) => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
};

/** Convert OKLCH to hex, giving up chroma (never lightness or hue) to stay in gamut. */
export const oklch = (l, c, h) => {
  let chroma = c;
  for (let i = 0; i < 40; i += 1) {
    const rgb = oklchToRgb({ l, c: chroma, h });
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) return toHex(rgb.map((v) => toGamma(clamp01(v))));
    chroma *= 0.92;
  }
  return toHex(oklchToRgb({ l, c: 0, h }).map((v) => toGamma(clamp01(v))));
};

export const shift = (hex, { l = 0, c = 1, h = 0 } = {}) => {
  const k = hexToOklch(hex);
  return oklch(clamp01(k.l + l), k.c * c, k.h + h);
};
export const atLightness = (hex, l, chroma = 1) => {
  const k = hexToOklch(hex);
  return oklch(l, k.c * chroma, k.h);
};
export const mix = (a, b, t) => {
  const [x, y] = [parseHex(a).map(toLinear), parseHex(b).map(toLinear)];
  return toHex(x.map((v, i) => toGamma(v * (1 - t) + y[i] * t)));
};
export const alpha = (hex, a) => {
  const [r, g, b] = parseHex(hex).map((v) => Math.round(v * 255));
  return `rgb(${r} ${g} ${b} / ${a})`;
};

/** Move lightness away from every background until each contrast target is met. */
export const ensure = (hex, backgrounds, target) => {
  const list = [].concat(backgrounds);
  const ok = (candidate) => list.every((bg) => contrast(candidate, bg) >= target);
  if (ok(hex)) return hex;
  const k = hexToOklch(hex);
  const mean = list.reduce((sum, bg) => sum + luminance(bg), 0) / list.length;
  const direction = mean > 0.18 ? -1 : 1;
  for (let step = 1; step <= 200; step += 1) {
    const l = k.l + direction * step * 0.005;
    if (l < 0 || l > 1) break;
    const candidate = oklch(l, k.c, k.h);
    if (ok(candidate)) return candidate;
  }
  throw new Error(`No accessible lightness for ${hex} on ${list.join(', ')} at ${target}:1`);
};

/** One colour laid over another, the way a browser composites: on the encoded values. */
export const over = (top, a, bottom) => {
  const [x, y] = [parseHex(top), parseHex(bottom)];
  return toHex(x.map((v, i) => v * a + y[i] * (1 - a)));
};
