// Generates the Get Paid brand SVGs (app icon, adaptive layers, monochrome,
// notification icon, splash marks) and renders them to PNG with the
// preinstalled Playwright Chromium.
// Usage: npm run brand  (needs Playwright with Chromium installed)
//
// The mark is "The Hourglass": sand runs out and lands as a coin with a tick,
// so the wait ends and the money is in. Paths are drawn on a 100-unit grid.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const project = path.resolve(__dirname, '..');

const COCOA = '#3B2418';
const CREAM = '#F2EBDA';
const PERIWINKLE = '#BEC5FF';
const PERIWINKLE_DEEP = '#4B56A6';

// light = brown frame, deep periwinkle sand and coin, cream tick (for cream grounds)
// dark  = cream frame, periwinkle sand and coin, brown tick (for brown grounds)
const LIGHT = { frame: COCOA, sand: PERIWINKLE_DEEP, tick: CREAM };
const DARK = { frame: CREAM, sand: PERIWINKLE, tick: COCOA };

function mark({ frame, sand, tick }) {
  return `
    <path d="M24 12.5 H76 a3 3 0 0 1 0 6 H24 a3 3 0 0 1 0 -6 Z" fill="${frame}"/>
    <path d="M24 81.5 H76 a3 3 0 0 1 0 6 H24 a3 3 0 0 1 0 -6 Z" fill="${frame}"/>
    <path d="M32.5 18.5 C32.5 34.5 42.5 42.5 47.4 50 C42.5 57.5 32.5 65.5 32.5 81.5" fill="none" stroke="${frame}" stroke-width="3" stroke-linecap="round"/>
    <path d="M67.5 18.5 C67.5 34.5 57.5 42.5 52.6 50 C57.5 57.5 67.5 65.5 67.5 81.5" fill="none" stroke="${frame}" stroke-width="3" stroke-linecap="round"/>
    <path d="M39.6 30.5 H60.4 C58.6 37.4 54.2 42.2 50 46.2 C45.8 42.2 41.4 37.4 39.6 30.5 Z" fill="${sand}"/>
    <path d="M50 47.5 V59.5" stroke="${sand}" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="50" cy="70.2" r="10" fill="${sand}"/>
    <path d="M45.4 70.6 L48.6 73.8 L54.8 67" fill="none" stroke="${tick}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// One colour, with the tick cut out of the coin (Android 13 themed icon, notification icon).
function solidMark(fill) {
  return `
    <path d="M24 12.5 H76 a3 3 0 0 1 0 6 H24 a3 3 0 0 1 0 -6 Z" fill="${fill}"/>
    <path d="M24 81.5 H76 a3 3 0 0 1 0 6 H24 a3 3 0 0 1 0 -6 Z" fill="${fill}"/>
    <path d="M32.5 18.5 C32.5 34.5 42.5 42.5 47.4 50 C42.5 57.5 32.5 65.5 32.5 81.5" fill="none" stroke="${fill}" stroke-width="3" stroke-linecap="round"/>
    <path d="M67.5 18.5 C67.5 34.5 57.5 42.5 52.6 50 C57.5 57.5 67.5 65.5 67.5 81.5" fill="none" stroke="${fill}" stroke-width="3" stroke-linecap="round"/>
    <path d="M39.6 30.5 H60.4 C58.6 37.4 54.2 42.2 50 46.2 C45.8 42.2 41.4 37.4 39.6 30.5 Z" fill="${fill}"/>
    <path d="M50 47.5 V59.5" stroke="${fill}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M60 70.2 A10 10 0 1 0 40 70.2 A10 10 0 1 0 60 70.2 Z M44.099 70.925 L48.638 75.465 L56.115 67.265 L54.415 65.715 L48.562 72.135 L45.725 69.299 Z" fill="${fill}" fill-rule="evenodd"/>`;
}

const svg = (view, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" width="${view}" height="${view}">` +
  (bg ? `<rect width="${view}" height="${view}" fill="${bg}"/>` : '') +
  body +
  `</svg>\n`;
const place = (tx, s, body) => `<g transform="translate(${tx},${tx}) scale(${s})">${body}</g>`;

// Full icon: mark at 80% on a 100 grid. Adaptive layers: 108 canvas, mark inside
// the 66-unit safe zone. Splash: mark nearly fills a transparent 108 canvas.
const files = {
  icon: { px: 1024, svg: svg(100, place(10, 0.8, mark(DARK)), COCOA) },
  'icon-light': { px: 1024, svg: svg(100, place(10, 0.8, mark(LIGHT)), CREAM) },
  'play-store-icon': { px: 512, svg: svg(100, place(10, 0.8, mark(DARK)), COCOA) },
  'android-icon-background': { px: 1024, svg: svg(108, '', COCOA) },
  'android-icon-foreground': { px: 1024, svg: svg(108, place(19.44, 0.6912, mark(DARK))) },
  'android-icon-monochrome': { px: 1024, svg: svg(108, place(19.44, 0.6912, solidMark('#000000'))) },
  // Status-bar icon: white on transparent, as Android requires.
  'notification-icon': { px: 96, svg: svg(100, place(2, 0.96, solidMark('#FFFFFF'))) },
  'splash-icon': { px: 1024, svg: svg(108, place(5.4, 0.972, mark(LIGHT))) },
  'splash-icon-dark': { px: 1024, svg: svg(108, place(5.4, 0.972, mark(DARK))) },
};

(async () => {
  const srcDir = path.join(project, 'assets/brand');
  const outDir = path.join(project, 'assets/images');
  fs.mkdirSync(srcDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  for (const [name, { px, svg: content }] of Object.entries(files)) {
    fs.writeFileSync(path.join(srcDir, `${name}.svg`), content);
    const sized = content.replace(/width="\d+" height="\d+"/, `width="${px}" height="${px}"`);
    await page.setContent(`<html><body style="margin:0;background:transparent">${sized}</body></html>`);
    await page.locator('svg').screenshot({ path: path.join(outDir, `${name}.png`), omitBackground: true });
    console.log('wrote', name, px);
  }
  await browser.close();
})();
