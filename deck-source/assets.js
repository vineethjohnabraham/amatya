// Generates background art, illustrations and processed logo for the AMATYA deck.
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "assets");
fs.mkdirSync(OUT, { recursive: true });

const GOLD = "#E3A93B";
const GOLD2 = "#F4D28A";

// Seeded RNG so renders are stable
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function mandala(cx, cy, r, op) {
  let s = `<g opacity="${op}" fill="none" stroke="${GOLD}">`;
  const rings = [1, 0.86, 0.72, 0.58, 0.44, 0.3, 0.16];
  rings.forEach((k, i) => (s += `<circle cx="${cx}" cy="${cy}" r="${r * k}" stroke-width="${i % 2 ? 1 : 2}"/>`));
  // petals layers
  const layers = [
    { n: 32, rr: 0.93, rx: 0.07, ry: 0.025 },
    { n: 24, rr: 0.79, rx: 0.075, ry: 0.03 },
    { n: 16, rr: 0.65, rx: 0.08, ry: 0.035 },
    { n: 12, rr: 0.51, rx: 0.075, ry: 0.035 },
    { n: 8, rr: 0.37, rx: 0.07, ry: 0.035 },
  ];
  layers.forEach((L) => {
    for (let i = 0; i < L.n; i++) {
      const a = (360 / L.n) * i;
      s += `<ellipse cx="${cx + r * L.rr}" cy="${cy}" rx="${r * L.rx}" ry="${r * L.ry}" transform="rotate(${a} ${cx} ${cy})" stroke-width="1.5"/>`;
    }
  });
  for (let i = 0; i < 64; i++) {
    const a = (Math.PI * 2 * i) / 64;
    s += `<line x1="${cx + Math.cos(a) * r * 0.16}" y1="${cy + Math.sin(a) * r * 0.16}" x2="${cx + Math.cos(a) * r * 0.3}" y2="${cy + Math.sin(a) * r * 0.3}" stroke-width="0.8"/>`;
  }
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * 2 * i) / 48;
    s += `<circle cx="${cx + Math.cos(a) * r * 1.06}" cy="${cy + Math.sin(a) * r * 1.06}" r="${r * 0.008}" fill="${GOLD}"/>`;
  }
  return s + "</g>";
}

function stars(n, w, h, op) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, rr = rnd() * 2 + 0.6;
    s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${GOLD2}" opacity="${(rnd() * op).toFixed(2)}"/>`;
  }
  return s;
}

const W = 1920, H = 1080;
const defs = `<defs>
 <radialGradient id="g" cx="70%" cy="40%" r="90%">
  <stop offset="0" stop-color="#1C2E5E"/><stop offset="0.55" stop-color="#0E1A3A"/><stop offset="1" stop-color="#060B1C"/>
 </radialGradient>
 <radialGradient id="glow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="${GOLD}" stop-opacity="0.35"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="gl" cx="20%" cy="0%" r="120%">
  <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3EEE3"/>
 </radialGradient>
</defs>`;

const svgs = {
  // Hero: big mandala on right with glow
  bg_hero: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${defs}
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <circle cx="1450" cy="540" r="620" fill="url(#glow)"/>
    ${stars(220, W, H, 0.8)}
    ${mandala(1450, 540, 520, 0.55)}
  </svg>`,
  // Content dark: faint mandala bottom-right corner
  bg_dark: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${defs}
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    ${stars(90, W, H, 0.45)}
    ${mandala(1880, 1060, 420, 0.13)}
  </svg>`,
  // Section / story: mandala left
  bg_story: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${defs}
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <circle cx="300" cy="540" r="560" fill="url(#glow)"/>
    ${stars(160, W, H, 0.7)}
    ${mandala(300, 540, 470, 0.4)}
  </svg>`,
  // Light content: ivory with faint gold mandala top-right
  bg_light: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${defs}
    <rect width="${W}" height="${H}" fill="url(#gl)"/>
    ${mandala(1900, 0, 380, 0.16)}
  </svg>`,
};

// Palm-leaf manuscript illustration (Arthashastra was preserved on palm leaves)
function manuscript() {
  const w = 1400, h = 900;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
   <linearGradient id="leaf" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E9C98A"/><stop offset="0.5" stop-color="#D6AE66"/><stop offset="1" stop-color="#B98B45"/></linearGradient>
   <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#8A4B22"/><stop offset="1" stop-color="#5A2E12"/></linearGradient>
   <filter id="sh" x="-10%" y="-10%" width="130%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity="0.55"/></filter>
  </defs>`;
  const leaves = [
    { y: 560, rot: -3 }, { y: 470, rot: 2 }, { y: 380, rot: -1.5 }, { y: 290, rot: 3.5 },
  ];
  // bottom wooden cover
  s += `<g filter="url(#sh)"><rect x="110" y="660" width="1180" height="70" rx="35" fill="url(#wood)" transform="rotate(-2 700 695)"/></g>`;
  leaves.forEach((L, i) => {
    let g = `<g filter="url(#sh)" transform="rotate(${L.rot} 700 ${L.y + 50})">`;
    g += `<rect x="90" y="${L.y}" width="1220" height="110" rx="55" fill="url(#leaf)" stroke="#9A6F33" stroke-width="2"/>`;
    // script lines (stylised writing)
    for (let line = 0; line < 4; line++) {
      const yy = L.y + 24 + line * 21;
      let d = `M 170 ${yy}`;
      for (let x = 170; x < 1230; x += 14) {
        if (x > 470 && x < 530) { d += ` M ${x + 14} ${yy}`; continue; }
        if (x > 870 && x < 930) { d += ` M ${x + 14} ${yy}`; continue; }
        d += ` L ${x + 7} ${yy + (rnd() * 8 - 4)} L ${x + 14} ${yy}`;
      }
      g += `<path d="${d}" stroke="#4A2A10" stroke-width="2.2" fill="none" opacity="0.75"/>`;
      g += `<line x1="165" y1="${yy - 6}" x2="1235" y2="${yy - 6}" stroke="#4A2A10" stroke-width="1.6" opacity="0.6"/>`;
    }
    // string holes
    g += `<circle cx="500" cy="${L.y + 55}" r="11" fill="#2A1608"/><circle cx="900" cy="${L.y + 55}" r="11" fill="#2A1608"/>`;
    g += "</g>";
    s += g;
  });
  // top wooden cover with gold inlay
  s += `<g filter="url(#sh)" transform="rotate(1 700 230)"><rect x="70" y="190" width="1260" height="80" rx="40" fill="url(#wood)"/>
    <rect x="120" y="212" width="1160" height="36" rx="18" fill="none" stroke="${GOLD}" stroke-width="3"/>
    ${[300, 500, 700, 900, 1100].map((x) => `<circle cx="${x}" cy="230" r="9" fill="${GOLD}"/>`).join("")}
  </g>`;
  // binding cord
  s += `<path d="M 500 150 C 470 260, 530 420, 495 700 M 900 150 C 930 260, 880 420, 905 700" stroke="#C0392B" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M 500 150 C 520 90, 600 80, 640 120 M 900 150 C 880 90, 800 80, 760 120" stroke="#C0392B" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="640" cy="122" r="14" fill="${GOLD}"/><circle cx="760" cy="122" r="14" fill="${GOLD}"/>`;
  return s + "</svg>";
}

// Diya (oil lamp) — symbol of quiet strength
function diya() {
  const w = 800, h = 800;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
   <radialGradient id="fl" cx="50%" cy="65%" r="60%"><stop offset="0" stop-color="#FFF6C8"/><stop offset="0.45" stop-color="#FFC24A"/><stop offset="1" stop-color="#E86A1A"/></radialGradient>
   <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFC24A" stop-opacity="0.55"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient>
   <linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9822B"/><stop offset="1" stop-color="#8A3B12"/></linearGradient>
  </defs>
  <circle cx="400" cy="330" r="330" fill="url(#halo)"/>
  <path d="M400 130 C 450 230, 470 300, 400 400 C 330 300, 350 230, 400 130 Z" fill="url(#fl)"/>
  <path d="M400 250 C 420 300, 425 330, 400 385 C 375 330, 380 300, 400 250 Z" fill="#FFFBEA"/>
  <path d="M140 430 Q 400 380 660 430 Q 640 600 400 620 Q 160 600 140 430 Z" fill="url(#cl)"/>
  <path d="M140 430 Q 400 380 660 430 Q 400 470 140 430 Z" fill="#F0A64A"/>
  <path d="M190 500 Q 400 540 610 500" stroke="${GOLD2}" stroke-width="6" fill="none"/>
  ${[250, 320, 400, 480, 550].map((x) => `<circle cx="${x}" cy="${x === 400 ? 560 : 548}" r="9" fill="${GOLD2}"/>`).join("")}
  <ellipse cx="400" cy="650" rx="160" ry="22" fill="#000" opacity="0.35"/>
  </svg>`;
}

(async () => {
  for (const [name, svg] of Object.entries(svgs)) {
    await sharp(Buffer.from(svg)).png().toFile(path.join(OUT, name + ".png"));
  }
  await sharp(Buffer.from(manuscript())).png().toFile(path.join(OUT, "manuscript.png"));
  await sharp(Buffer.from(diya())).png().toFile(path.join(OUT, "diya.png"));

  // Logo: knock out the cream background -> transparent; make navy + ivory variants.
  const src = process.argv[2];
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // estimate background from corners
  const px = (x, y) => { const i = (y * info.width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const bg = px(5, 5);
  const bgL = (bg[0] + bg[1] + bg[2]) / 3;
  const mk = (tint) => {
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i += 4) {
      const L = (data[i] + data[i + 1] + data[i + 2]) / 3;
      let a = Math.max(0, Math.min(1, (bgL - L - 12) / 110));
      if (tint) { out[i] = tint[0]; out[i + 1] = tint[1]; out[i + 2] = tint[2]; }
      else {
        for (let c = 0; c < 3; c++) {
          const v = a > 0.02 ? (data[i + c] - bg[c] * (1 - a)) / a : 0;
          out[i + c] = Math.max(0, Math.min(255, v));
        }
      }
      out[i + 3] = Math.round(a * 255);
    }
    return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } });
  };
  const crops = {
    lockup: { left: 150, top: 35, width: 215, height: 205 },
    emblem: { left: 192, top: 38, width: 132, height: 116 },
  };
  for (const [cn, box] of Object.entries(crops)) {
    await (await mk(null)).extract(box).resize({ width: box.width * 4, kernel: "lanczos3" }).png().toFile(path.join(OUT, `logo_${cn}_navy.png`));
    await (await mk([250, 245, 232])).extract(box).resize({ width: box.width * 4, kernel: "lanczos3" }).png().toFile(path.join(OUT, `logo_${cn}_ivory.png`));
  }
  await (await mk([227, 169, 59])).extract(crops.emblem).resize({ width: crops.emblem.width * 4, kernel: "lanczos3" }).png().toFile(path.join(OUT, `logo_emblem_gold.png`));
  console.log(fs.readdirSync(OUT).join("\n"));
})();
