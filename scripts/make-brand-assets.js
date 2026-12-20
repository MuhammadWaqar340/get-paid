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

const COCOA = '#3B2418';
const COCOA_DEEP = '#24150D';
const COCOA_LIFT = '#4E3121';
const CREAM = '#F2EBDA';
const PERIWINKLE = '#BEC5FF';
const PERIWINKLE_DEEP = '#4B56A6';
const S = 1024;

// The serif "G", outlined, centred optically on (cx, cy) with a cap height of `cap`.
function glyphG(cx, cy, cap) {
  const size = cap / (font.tables.os2.sCapHeight / font.unitsPerEm);
  const probe = font.getPath('G', 0, 0, size).getBoundingBox();
  const x = cx - (probe.x1 + probe.x2) / 2;
  const y = cy - (probe.y1 + probe.y2) / 2;
  return font.getPath('G', x, y, size).toPathData(2);
}

// The mark: a fine periwinkle ring (a coin, settled) around a cream serif G,
// with a small periwinkle diamond at the top of the ring as the single accent.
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
      <stop offset="0" stop-color="${COCOA_LIFT}"/>
      <stop offset="0.55" stop-color="${COCOA}"/>
      <stop offset="1" stop-color="${COCOA_DEEP}"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>`;

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>\n`;

// Adaptive icons: Android shows the middle 66% (a 676 px circle on 1024), so the
// ring stays inside r = 300 including the diamond.
const files = {
  'icon': svg(background + mark({ r: 340, letter: CREAM, ring: PERIWINKLE })),
  'android-icon-background': svg(background),
  'android-icon-foreground': svg(mark({ r: 262, letter: CREAM, ring: PERIWINKLE })),
  'android-icon-monochrome': svg(mark({ r: 262, letter: '#FFFFFF', ring: '#FFFFFF' })),
  'splash-icon': svg(mark({ r: 440, letter: COCOA, ring: PERIWINKLE_DEEP })),
  'splash-icon-dark': svg(mark({ r: 440, letter: CREAM, ring: PERIWINKLE })),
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
