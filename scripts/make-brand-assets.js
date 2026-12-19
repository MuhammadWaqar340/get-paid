// Generates the Get Paid brand SVGs (icon, adaptive layers, monochrome, splash)
// and renders them to PNG with the preinstalled Playwright Chromium.
// Usage: npm run brand  (needs Playwright with Chromium installed)
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const { chromium } = require('playwright');

const project = path.resolve(__dirname, '..');
const font = opentype.loadSync(
  path.join(project, 'node_modules/@expo-google-fonts/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf'),
);

const ONYX = '#141210';
const ONYX_DEEP = '#0B0A09';
const ONYX_LIFT = '#221E19';
const IVORY = '#F4EFE7';
const GOLD = '#D8BC8A';
const GOLD_DEEP = '#7A5C2B';
const S = 1024;

// The serif "G", outlined, centred optically on (cx, cy) with a cap height of `cap`.
function glyphG(cx, cy, cap) {
  const size = cap / (font.tables.os2.sCapHeight / font.unitsPerEm);
  const probe = font.getPath('G', 0, 0, size).getBoundingBox();
  const x = cx - (probe.x1 + probe.x2) / 2;
  const y = cy - (probe.y1 + probe.y2) / 2;
  return font.getPath('G', x, y, size).toPathData(2);
}

// The mark: a fine champagne ring (a coin, settled) around an ivory serif G,
// with a small gold diamond at the top of the ring as the single accent.
function mark({ cx = S / 2, cy = S / 2, r, letter, ring, accent = ring }) {
  const w = r * 0.032;
  const d = r * 0.075;
  const top = cy - r;
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ring}" stroke-width="${w}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.9}" fill="none" stroke="${ring}" stroke-width="${w * 0.45}" opacity="0.55"/>
    <path d="M ${cx} ${top - d} L ${cx + d} ${top} L ${cx} ${top + d} L ${cx - d} ${top} Z" fill="${accent}"/>
    <path d="${glyphG(cx, cy + r * 0.02, r * 0.98)}" fill="${letter}"/>`;
}

const background = `
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="${ONYX_LIFT}"/>
      <stop offset="0.55" stop-color="${ONYX}"/>
      <stop offset="1" stop-color="${ONYX_DEEP}"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>`;

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>\n`;

// Adaptive icons: Android shows the middle 66% (a 676 px circle on 1024), so the
// ring stays inside r = 300 including the diamond.
const files = {
  'icon': svg(background + mark({ r: 340, letter: IVORY, ring: GOLD })),
  'android-icon-background': svg(background),
  'android-icon-foreground': svg(mark({ r: 262, letter: IVORY, ring: GOLD })),
  'android-icon-monochrome': svg(mark({ r: 262, letter: '#FFFFFF', ring: '#FFFFFF' })),
  'splash-icon': svg(mark({ r: 440, letter: ONYX, ring: GOLD_DEEP })),
  'splash-icon-dark': svg(mark({ r: 440, letter: IVORY, ring: GOLD })),
};

(async () => {
  const srcDir = path.join(project, 'assets/brand');
  const outDir = path.join(project, 'assets/images');
  fs.mkdirSync(srcDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: 1 });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(srcDir, `${name}.svg`), content);
    await page.setContent(`<html><body style="margin:0;background:transparent">${content}</body></html>`);
    await page.locator('svg').screenshot({ path: path.join(outDir, `${name}.png`), omitBackground: true });
    console.log('wrote', name);
  }
  await browser.close();
})();
