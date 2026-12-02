// Vector redraw of the AMATYA logo: emblem + wordmark, all text converted to paths.
const fontkit = require("fontkit");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const OUT = process.argv[2] || path.join(__dirname, "logo_out");
fs.mkdirSync(OUT, { recursive: true });

const F = "C:/Windows/Fonts/";
const cambriaB = fontkit.openSync(F + "cambriab.ttf");
const calibri = fontkit.openSync(F + "calibri.ttf");
const nirmalaC = fontkit.openSync(F + "Nirmala.ttc");
const nirmalaB = nirmalaC.fonts.find((f) => /Bold/i.test(f.postscriptName) && !/Semi/i.test(f.postscriptName)) || nirmalaC.fonts[0];

// Shape a string and return SVG <g> plus advance width (in px at `size`).
function text(font, str, x, y, size, opts = {}) {
  const run = font.layout(str);
  const k = size / font.unitsPerEm;
  const track = (opts.track || 0) * size;
  let cx = 0, parts = "";
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i];
    const d = g.path.toSVG();
    if (d) parts += `<path transform="translate(${(cx + p.xOffset * k).toFixed(2)} ${(-p.yOffset * k).toFixed(2)}) scale(${k} ${-k})" d="${d}"/>`;
    cx += p.xAdvance * k + (i < run.glyphs.length - 1 ? track : 0);
  });
  let ox = x;
  if (opts.anchor === "middle") ox = x - cx / 2;
  return { svg: `<g transform="translate(${ox.toFixed(2)} ${y})" fill="${opts.fill}">${parts}</g>`, width: cx };
}

// Bounding box of glyph run, to centre the A precisely
function glyphBox(font, ch, size) {
  const g = font.layout(ch).glyphs[0];
  const k = size / font.unitsPerEm, b = g.bbox;
  return { w: (b.maxX - b.minX) * k, h: (b.maxY - b.minY) * k, minX: b.minX * k, maxY: b.maxY * k };
}

function emblem(c) {
  // c: { main, accent, knock }  (knock = colour of the gap outlines; "none" for transparent)
  const A = glyphBox(cambriaB, "A", 330);
  const ax = 286 - A.w / 2 - A.minX, ay = 92 + A.maxY; // A top at y=92
  const aGlyph = text(cambriaB, "A", ax, ay, 330, { fill: c.main });
  const dev = text(nirmalaB, "अ", 0, 0, 190, { fill: c.accent });
  return `
  <defs>
    <mask id="cres" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <circle cx="248" cy="268" r="214" fill="#fff"/>
      <circle cx="280" cy="236" r="190" fill="#000"/>
    </mask>
    <mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <rect width="512" height="512" fill="#fff"/>
      <g transform="translate(50 312)">${dev.svg.replace(/fill="[^"]*"/, 'fill="#000" stroke="#000" stroke-width="14" stroke-linejoin="round"')}</g>
      <path d="M138 300 C 220 380, 352 372, 424 262" fill="none" stroke="#000" stroke-width="40" stroke-linecap="round"/>
    </mask>
    <mask id="fingers" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <rect width="512" height="512" fill="#fff"/>
      <path d="M 466 244 C 462 280, 452 318, 440 350 M 446 262 C 440 290, 432 318, 424 340" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/>
    </mask>
  </defs>
  <!-- cradle (crescent) -->
  <rect width="512" height="512" fill="${c.main}" mask="url(#cres)"/>
  <!-- protective shield line -->
  <path d="M300 74 L 436 98 Q 452 101 452 117 L 452 206" fill="none" stroke="${c.main}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- the A, with gaps cut where the swoosh and अ cross it -->
  <g mask="url(#gap)">${aGlyph.svg}</g>
  <!-- swoosh -->
  <path d="M138 300 C 220 380, 352 372, 424 262" fill="none" stroke="${c.accent}" stroke-width="20" stroke-linecap="round"/>
  <!-- अ -->
  <g transform="translate(50 312)">${dev.svg}</g>
  <!-- cupped hand rising from the cradle -->
  <g mask="url(#fingers)"><path fill="${c.main}" d="M 236 490 C 330 494, 408 458, 440 398 C 458 362, 476 318, 484 278 C 490 246, 466 232, 452 250 C 438 272, 428 302, 420 330 C 412 310, 398 290, 382 284 C 364 278, 352 294, 362 312 C 374 338, 390 362, 382 392 C 350 440, 298 462, 236 466 Z"/></g>`;
}

function emblemSVG(c, size = 512) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}">${emblem(c)}</svg>`;
}

function lockupSVG(c) {
  const W = 1200, H = 1280;
  const word = text(cambriaB, "AMATYA", W / 2, 900, 190, { fill: c.word, anchor: "middle", track: 0.08 });
  const hin = text(nirmalaB, "अमात्य", W / 2, 1075, 130, { fill: c.word, anchor: "middle" });
  const tag = text(calibri, "Quiet Strength for Busy Lives", W / 2, 1210, 74, { fill: c.tag, anchor: "middle", track: 0.02 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    ${c.bg ? `<rect width="${W}" height="${H}" fill="${c.bg}"/>` : ""}
    <g transform="translate(${(W - 680) / 2} 0) scale(${680 / 512})">${emblem(c)}</g>
    ${word.svg}${hin.svg}${tag.svg}</svg>`;
}

const NAVY = "#1E4D7B", GOLD = "#E3A93B", IVORY = "#FAF5E8", MID = "#0B1530";
const variants = {
  emblem_navy: emblemSVG({ main: NAVY, accent: GOLD }),
  emblem_ivory: emblemSVG({ main: IVORY, accent: GOLD }),
  emblem_gold: emblemSVG({ main: GOLD, accent: IVORY }),
  emblem_on_gold: emblemSVG({ main: MID, accent: "#FFFFFF" }),
  emblem_mono_navy: emblemSVG({ main: NAVY, accent: NAVY }),
  lockup_navy: lockupSVG({ main: NAVY, accent: GOLD, word: MID, tag: NAVY }),
  lockup_ivory: lockupSVG({ main: IVORY, accent: GOLD, word: IVORY, tag: GOLD }),
  lockup_on_midnight: lockupSVG({ main: IVORY, accent: GOLD, word: IVORY, tag: GOLD, bg: MID }),
  lockup_on_white: lockupSVG({ main: NAVY, accent: GOLD, word: MID, tag: NAVY, bg: "#FFFFFF" }),
};

(async () => {
  for (const [n, svg] of Object.entries(variants)) {
    fs.writeFileSync(path.join(OUT, `AMATYA_${n}.svg`), svg);
    await sharp(Buffer.from(svg), { density: 300 }).resize({ width: 2000 }).png().toFile(path.join(OUT, `AMATYA_${n}.png`));
  }
  console.log("nirmala face:", nirmalaB.postscriptName);
  console.log(fs.readdirSync(OUT).join("\n"));
})();
