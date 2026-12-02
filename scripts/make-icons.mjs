// Generates the app icons and iPhone splash screens from SVG.
// Run with: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = '#09090B';
const ACCENT = '#B6F23A';

// A dumbbell drawn on a 512 grid. `scale` shrinks it for maskable/splash safe zones.
function mark(scale = 1, cx = 256, cy = 256) {
  const s = scale;
  const t = (x, y) => `${cx + (x - 256) * s},${cy + (y - 256) * s}`;
  const rect = (x, y, w, h, r) =>
    `<rect x="${cx + (x - 256) * s}" y="${cy + (y - 256) * s}" width="${w * s}" height="${h * s}" rx="${r * s}" fill="${ACCENT}"/>`;
  void t;
  return [
    rect(120, 240, 272, 32, 10), // bar
    rect(96, 168, 44, 176, 14), // inner plates
    rect(372, 168, 44, 176, 14),
    rect(58, 200, 34, 112, 12), // outer plates
    rect(420, 200, 34, 112, 12),
  ].join('');
}

const svg = (w, h, body, rounded = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
  `<rect width="${w}" height="${h}" rx="${rounded ? w * 0.22 : 0}" fill="${BG}"/>${body}</svg>`;

const png = (str, width) => new Resvg(str, { fitTo: { mode: 'width', value: width } }).render().asPng();

mkdirSync('public/icons', { recursive: true });
mkdirSync('public/splash', { recursive: true });

const full = svg(512, 512, mark(0.9));
writeFileSync('public/icons/icon-192.png', png(full, 192));
writeFileSync('public/icons/icon-512.png', png(full, 512));
writeFileSync('public/icons/apple-touch-icon-180.png', png(full, 180));
writeFileSync('public/icons/maskable-512.png', png(svg(512, 512, mark(0.62)), 512));
writeFileSync('public/favicon.svg', svg(512, 512, mark(0.9), true));

// iPhone portrait splash screens: [css width, css height, pixel ratio]
const devices = [
  [440, 956, 3], [402, 874, 3], [420, 912, 3], [430, 932, 3], [393, 852, 3],
  [428, 926, 3], [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
];
const links = [];
for (const [w, h, r] of devices) {
  const W = w * r, H = h * r;
  const body = `<g>${mark((W * 0.36) / 512, W / 2, H / 2)}</g>`;
  const name = `splash-${W}x${H}.png`;
  writeFileSync(`public/splash/${name}`, png(svg(W, H, body), W));
  links.push(
    `    <link rel="apple-touch-startup-image" href="splash/${name}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" />`,
  );
}
writeFileSync('scripts/splash-links.html', links.join('\n') + '\n');
console.log('icons + splash written');
