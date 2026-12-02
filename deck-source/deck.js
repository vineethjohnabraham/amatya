// AMATYA pitch deck generator (pptxgenjs)
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const PI = require("react-icons/pi");
const { applyTheme } = require(process.env.SKILL_DIR + "/scripts/apply_theme.js");

const OUTFILE = process.argv[2] || path.join(__dirname, "AMATYA_Pitch_Deck.pptx");
const A = (f) => path.join(__dirname, "assets", f);

const THEME = {
  name: "AMATYA",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "0B1530", lt1: "FFFFFF", dk2: "1E4D7B", lt2: "F6F1E7",
    accent1: "E3A93B", accent2: "3C8DC5", accent3: "C2502F", accent4: "3BA99C",
    accent5: "C0587E", accent6: "8C9AB8", hlink: "E3A93B", folHlink: "C0587E",
  },
};
const H = THEME.colors; // hex, for hex-only options (icons, shadows, charts)

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "AMATYA — Pitch Deck";
pres.author = "AMATYA";
const C = pres.SchemeColor;
const K = {
  mid: C.text1, navy: C.text2, white: C.background1, ivory: C.background2,
  gold: C.accent1, sky: C.accent2, verm: C.accent3, teal: C.accent4, slate: C.accent6,
};
const DEV = "Nirmala UI"; // Devanagari-capable Windows font

// ---------- icons ----------
const iconCache = {};
async function icon(name, hex, px = 256) {
  const key = name + hex;
  if (iconCache[key]) return iconCache[key];
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(PI[name], { color: "#" + hex, size: px }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return (iconCache[key] = "image/png;base64," + buf.toString("base64"));
}

// ---------- helpers ----------
const T = (slide, text, o) => slide.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 14 }, o));
const shadow = () => ({ type: "outer", color: H.dk1, opacity: 0.14, blur: 12, offset: 3, angle: 90 });
function glass(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: o.r ?? 0.12, objectName: o.name || "Glass card",
    fill: { color: o.fill || K.white, transparency: o.t ?? 91 },
    line: { color: o.line || K.gold, transparency: o.lt ?? 60, width: o.lw || 1 },
  });
}
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: o.r ?? 0.12, objectName: o.name || "Card",
    fill: { color: o.fill || K.white }, line: o.line ? { color: o.line, width: o.lw || 1 } : { type: "none" },
    shadow: shadow(),
  });
}
async function iconCircle(slide, name, x, y, d, fill, iconHex, nm) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: (nm || name) + " circle" });
  slide.addImage({ data: await icon(name, iconHex), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, altText: nm || name });
}
const bullets = (items, o = {}) =>
  items.map((t, i) => ({ text: t, options: Object.assign({ bullet: { indent: 16 }, paraSpaceAfter: o.gap ?? 6, breakLine: i < items.length - 1 }, o.run || {}) }));

// ---------- layouts ----------
const footer = (dark) => [
  { image: { x: 0.6, y: 6.94, w: 0.32, h: 0.32, path: A(dark ? "logo_emblem_gold.png" : "logo_emblem_navy.png") } },
  { text: { text: "AMATYA  |  अमात्य", options: { x: 1.0, y: 6.95, w: 3, h: 0.28, fontSize: 10, color: dark ? C.accent6 : C.text2, margin: 0, valign: "middle", fontFace: DEV } } },
];
const titlePH = (dark) => [
  { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.38, w: 12.13, h: 0.32, fontSize: 12, bold: true, color: dark ? C.accent1 : C.accent3, charSpacing: 4, margin: 0, valign: "middle", bullet: false }, text: "" } },
  { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.74, w: 12.13, h: 0.85, fontSize: 34, bold: true, color: dark ? C.background1 : C.text1, fontFace: "Cambria", margin: 0, valign: "top", align: "left" }, text: "" } },
];
pres.defineSlideMaster({ title: "HERO", background: { path: A("bg_hero.png") }, objects: [] });
pres.defineSlideMaster({
  title: "DARK", background: { path: A("bg_dark.png") }, objects: [...titlePH(true), ...footer(true)],
  slideNumber: { x: 12.23, y: 6.95, w: 0.5, h: 0.28, fontSize: 10, color: H.accent1, align: "right", margin: 0 },
});
pres.defineSlideMaster({
  title: "LIGHT", background: { path: A("bg_light.png") }, objects: [...titlePH(false), ...footer(false)],
  slideNumber: { x: 12.23, y: 6.95, w: 0.5, h: 0.28, fontSize: 10, color: H.dk2, align: "right", margin: 0 },
});
pres.defineSlideMaster({
  title: "STORY", background: { path: A("bg_story.png") }, objects: [...footer(true)],
  slideNumber: { x: 12.23, y: 6.95, w: 0.5, h: 0.28, fontSize: 10, color: H.accent1, align: "right", margin: 0 },
});

let section = "";
function newSlide(master, kicker, title) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  if (kicker) s.addText(kicker.toUpperCase(), { placeholder: "kicker" });
  if (title) s.addText(title, { placeholder: "title", align: "left" });
  return s;
}
function addSection(t) { section = t; pres.addSection({ title: t }); }

(async () => {
  // =====================================================================
  addSection("Opening");
  {
    const s = pres.addSlide({ masterName: "HERO", sectionTitle: section });
    T(s, "A FAMILY CARE COMPANY  ·  INDIA", { x: 0.8, y: 1.45, w: 6.6, h: 0.35, fontSize: 13, bold: true, color: K.gold, charSpacing: 5 });
    T(s, "AMATYA", { x: 0.8, y: 1.85, w: 6.8, h: 1.35, fontSize: 80, bold: true, color: K.white, fontFace: "Cambria", charSpacing: 6 });
    T(s, "अमात्य", { x: 0.8, y: 3.15, w: 6, h: 0.85, fontSize: 40, color: K.gold, fontFace: DEV });
    T(s, "Quiet Strength for Busy Lives.", { x: 0.8, y: 4.05, w: 6.8, h: 0.6, fontSize: 28, italic: true, color: K.ivory, fontFace: "Cambria" });
    T(s, "Your family’s trusted Amatya: a dedicated person who manages the details of everyday life, so you have time for what truly matters.", { x: 0.8, y: 4.75, w: 6.2, h: 0.85, fontSize: 16, color: K.ivory });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.8, y: 5.85, w: 4.9, h: 0.5, rectRadius: 0.25, fill: { color: K.gold, transparency: 85 }, line: { color: K.gold, width: 1.25 }, objectName: "Mission pill" });
    T(s, "MISSION  ·  Dignified Livelihood Across India", { x: 0.8, y: 5.85, w: 4.9, h: 0.5, fontSize: 13, bold: true, color: K.gold, align: "center", valign: "middle", charSpacing: 1 });
    s.addImage({ path: A("logo_emblem_ivory.png"), x: 8.57, y: 2.3, w: 3.0, h: 3.0, altText: "AMATYA emblem" });
    s.addNotes("Open with the name and its meaning. Amatya means minister or trusted administrator in Sanskrit. We are building a modern, human-led family care service for Indian families, and a dignified profession for the people who deliver it.");
  }

  // =====================================================================
  addSection("The Origin");
  {
    const s = pres.addSlide({ masterName: "STORY", sectionTitle: section });
    s.addImage({ path: A("manuscript.png"), x: 0.35, y: 1.95, w: 6.2, h: 3.99, altText: "Illustration of a bound palm-leaf manuscript" });
    T(s, "Palm-leaf manuscripts like this preserved the Arthaśāstra for centuries.", { x: 0.6, y: 6.15, w: 5.7, h: 0.35, fontSize: 11, italic: true, color: K.slate, align: "center" });
    T(s, "THE ORIGIN STORY", { x: 7.0, y: 0.38, w: 5.7, h: 0.32, fontSize: 12, bold: true, color: K.gold, charSpacing: 4, valign: "middle" });
    T(s, "Before there were apps, there was the Amatya", { x: 7.0, y: 0.74, w: 5.75, h: 1.3, fontSize: 32, bold: true, color: K.white, fontFace: "Cambria" });
    const beats = [
      ["c. 321 BCE  ·  PATALIPUTRA", "Chanakya, known as Kautilya, guides young Chandragupta Maurya to found the Mauryan Empire."],
      ["THE ARTHAŚĀSTRA", "His treatise on statecraft explains how a realm runs: through capable, trusted officers called Amatyas."],
      ["1905  ·  MYSORE", "Long lost to most readers, a palm-leaf manuscript is rediscovered by R. Shamasastry. English translation: 1915."],
      ["2026  ·  AMATYA", "The idea returns. Not to run a kingdom, but to help a modern family run beautifully."],
    ];
    s.addShape(pres.shapes.LINE, { x: 7.16, y: 2.45, w: 0, h: 3.3, line: { color: K.gold, width: 1.5, transparency: 40 }, objectName: "Timeline line" });
    beats.forEach(([lab, body], i) => {
      const y = 2.3 + i * 1.08;
      s.addShape(pres.shapes.OVAL, { x: 7.05, y: y + 0.04, w: 0.22, h: 0.22, fill: { color: i === 3 ? K.gold : K.mid }, line: { color: K.gold, width: 1.5 }, objectName: "Timeline dot " + (i + 1) });
      T(s, lab, { x: 7.5, y, w: 5.2, h: 0.3, fontSize: 13, bold: true, color: K.gold, charSpacing: 2, valign: "middle" });
      T(s, body, { x: 7.5, y: y + 0.33, w: 5.25, h: 0.68, fontSize: 14, color: K.ivory });
    });
    T(s, "Traditional attribution. Scholars date the surviving text across several centuries.", { x: 7.5, y: 6.55, w: 5.2, h: 0.3, fontSize: 10, italic: true, color: K.slate });
    s.addNotes("Tell this as a story. Over two thousand years ago, Kautilya helped build the Mauryan Empire and wrote the Arthaśāstra, a manual of statecraft. Its central idea: a kingdom works only when capable, trusted administrators turn intentions into action. The text was rediscovered in Mysore in 1905. We are bringing that idea home, to the modern family.");
  }
  {
    const s = newSlide("DARK", "Saptanga  ·  Arthaśāstra, Book VI", "The Amatya: one of the seven limbs of the state");
    const cx = 3.6, cy = 4.25, R = 1.85, d = 1.2;
    const limbs = [["Svami", "Ruler"], ["Amatya", "Minister"], ["Janapada", "People & land"], ["Durga", "Fortress"], ["Kosha", "Treasury"], ["Danda", "Army"], ["Mitra", "Ally"]];
    limbs.forEach((_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
      const nx = cx + Math.cos(a) * R, ny = cy + Math.sin(a) * R;
      s.addShape(pres.shapes.LINE, { x: Math.min(cx, nx), y: Math.min(cy, ny), w: Math.abs(nx - cx), h: Math.abs(ny - cy), flipH: (nx < cx) !== (ny < cy), line: { color: K.gold, width: 1, transparency: 55 }, objectName: "Spoke " + (i + 1) });
    });
    s.addShape(pres.shapes.OVAL, { x: cx - 0.8, y: cy - 0.8, w: 1.6, h: 1.6, fill: { color: K.mid }, line: { color: K.gold, width: 2 }, objectName: "Centre: the state" });
    T(s, [{ text: "Rajya", options: { fontSize: 18, bold: true, color: K.gold, fontFace: "Cambria", breakLine: true } }, { text: "The State", options: { fontSize: 12, color: K.ivory } }], { x: cx - 0.8, y: cy - 0.8, w: 1.6, h: 1.6, align: "center", valign: "middle" });
    limbs.forEach(([sk, en], i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
      const nx = cx + Math.cos(a) * R - d / 2, ny = cy + Math.sin(a) * R - d / 2;
      const hi = i === 1;
      s.addShape(pres.shapes.OVAL, { x: nx, y: ny, w: d, h: d, fill: hi ? { color: K.gold } : { color: K.mid }, line: { color: K.gold, width: hi ? 2.5 : 1.25 }, objectName: "Limb " + sk });
      T(s, [{ text: sk, options: { fontSize: 14, bold: true, color: hi ? K.mid : K.white, fontFace: "Cambria", breakLine: true } }, { text: en, options: { fontSize: 10, color: hi ? K.mid : K.ivory } }], { x: nx, y: ny, w: d, h: d, align: "center", valign: "middle" });
    });
    T(s, "“A single wheel can never move.”", { x: 7.0, y: 1.95, w: 5.75, h: 0.9, fontSize: 30, italic: true, color: K.gold, fontFace: "Cambria" });
    T(s, "Kautilya, Arthaśāstra, Book I  (tr. R. Shamasastry, 1915)", { x: 7.0, y: 2.85, w: 5.75, h: 0.3, fontSize: 12, color: K.slate });
    T(s, "Kautilya listed the Amatya right after the ruler. Sovereignty, he wrote, is possible only with assistance: a ruler needs capable ministers to turn decisions into action.", { x: 7.0, y: 3.35, w: 5.75, h: 1.35, fontSize: 16, color: K.ivory });
    glass(s, 7.0, 4.95, 5.73, 1.6);
    T(s, "OUR MODERN INTERPRETATION", { x: 7.25, y: 5.1, w: 5.3, h: 0.3, fontSize: 11, bold: true, color: K.gold, charSpacing: 3 });
    T(s, "As the Amatya helped a kingdom function, your Amatya helps a modern family function. Inspired by the philosophy; not a recreation of the ancient office.", { x: 7.25, y: 5.42, w: 5.3, h: 1.05, fontSize: 14, color: K.white });
    s.addNotes("In the Arthaśāstra the state has seven limbs, the Saptanga. The Amatya is the second, right after the ruler. Kautilya's line: a single wheel can never move. Every family has a 'ruler' making decisions; what's missing is the Amatya who makes those decisions happen.");
  }
  {
    const s = newSlide("LIGHT", "Kautilya’s standard", "Nine qualities. One modern Amatya.");
    const q = [
      ["Prajna", "Sound judgement", "PiBrain"], ["Smriti", "Remembering what matters", "PiScroll"], ["Dakshata", "Competence & execution", "PiCheckCircle"],
      ["Utsaha", "Initiative & enthusiasm", "PiLightning"], ["Vakpatutva", "Clear communication", "PiChatsCircle"], ["Dhairya", "Courage & patience", "PiLeaf"],
      ["Sahishnuta", "Endurance", "PiRepeat"], ["Shuddhacharitra", "Integrity", "PiSeal"], ["Nishtha", "Commitment & loyalty", "PiHandshake"],
    ];
    const cw = 3.84, ch = 1.3;
    for (let i = 0; i < 9; i++) {
      const x = 0.6 + (i % 3) * (cw + 0.305), y = 1.85 + Math.floor(i / 3) * (ch + 0.2);
      card(s, x, y, cw, ch, { name: "Quality " + q[i][0] });
      await iconCircle(s, q[i][2], x + 0.25, y + 0.3, 0.7, K.navy, "FFFFFF", q[i][0]);
      T(s, q[i][0], { x: x + 1.15, y: y + 0.22, w: cw - 1.3, h: 0.45, fontSize: 20, bold: true, color: K.verm, fontFace: "Cambria", valign: "middle" });
      T(s, q[i][1], { x: x + 1.15, y: y + 0.7, w: cw - 1.3, h: 0.4, fontSize: 15, color: K.mid });
    }
    T(s, "Be trusted, not merely appointed   ·   Anticipate rather than react   ·   Turn intentions into execution", { x: 0.6, y: 6.33, w: 12.13, h: 0.4, fontSize: 16, italic: true, color: K.navy, fontFace: "Cambria", align: "center" });
    s.addNotes("These nine qualities come from Kautilya's description of an ideal minister. We use them to recruit, train and evaluate every Amatya. Our philosophy: be trusted, not merely appointed; anticipate rather than react; strengthen the family without creating dependency.");
  }

  // =====================================================================
  addSection("Problem & Solution");
  {
    const s = newSlide("DARK", "The problem", "The invisible administration of life");
    T(s, "Who takes care of the details?", { x: 0.6, y: 1.85, w: 5.9, h: 0.4, fontSize: 18, bold: true, color: K.gold });
    const qs = ["Who remembers the electricity bill?", "Who coordinates the plumber?", "Who plans the week’s meals?", "Who follows up on a parent’s appointment?", "Who tracks the school assignments?", "Who checks you’re taking time for yourself?"];
    for (let i = 0; i < qs.length; i++) {
      const y = 2.4 + i * 0.6;
      glass(s, 0.6, y, 5.9, 0.48, { name: "Question " + (i + 1) });
      s.addImage({ data: await icon("PiSparkle", H.accent1), x: 0.78, y: y + 0.11, w: 0.26, h: 0.26 });
      T(s, qs[i], { x: 1.18, y, w: 5.2, h: 0.48, fontSize: 15, color: K.white, valign: "middle" });
    }
    T(s, "The burden isn’t the task. It’s everything around it.", { x: 7.0, y: 1.85, w: 5.73, h: 0.75, fontSize: 18, bold: true, color: K.white });
    const steps = ["Remembering", "Finding the right person", "Coordinating schedules", "Following up", "Checking completion", "Planning what’s next"];
    steps.forEach((st, i) => {
      const x = 7.0 + (i % 2) * 2.93, y = 2.75 + Math.floor(i / 2) * 1.0;
      glass(s, x, y, 2.8, 0.82, { name: "Step " + (i + 1), t: 94 });
      T(s, String(i + 1).padStart(2, "0"), { x: x + 0.18, y, w: 0.6, h: 0.82, fontSize: 24, bold: true, color: K.gold, fontFace: "Cambria", valign: "middle" });
      T(s, st, { x: x + 0.82, y, w: 1.88, h: 0.82, fontSize: 14, color: K.white, valign: "middle" });
    });
    T(s, "Families aren’t short of apps. They’re short of time, continuity, and someone who owns the follow-through.", { x: 0.6, y: 6.18, w: 12.13, h: 0.55, fontSize: 18, italic: true, color: K.gold, fontFace: "Cambria", align: "center", valign: "middle" });
    s.addNotes("The real burden is not doing tasks. It is the invisible administration around them: remembering, finding the right person, coordinating, following up, checking, planning. That load consumes time, energy and mental space, and no app owns it end to end.");
  }
  {
    const s = newSlide("DARK", "The solution", "One family. One trusted Amatya.");
    // family
    s.addShape(pres.shapes.OVAL, { x: 0.9, y: 2.75, w: 1.9, h: 1.9, fill: { color: K.white, transparency: 90 }, line: { color: K.ivory, width: 1.5 }, objectName: "Family circle" });
    s.addImage({ data: await icon("PiUsersThree", H.lt2), x: 1.33, y: 3.18, w: 1.04, h: 1.04, altText: "Family" });
    T(s, "Your family", { x: 0.6, y: 4.85, w: 2.5, h: 0.35, fontSize: 17, bold: true, color: K.white, align: "center" });
    T(s, "Parents · children · grandparents", { x: 0.45, y: 5.2, w: 2.8, h: 0.3, fontSize: 12, color: K.slate, align: "center" });
    // arrow 1
    s.addShape(pres.shapes.LINE, { x: 3.0, y: 3.7, w: 2.15, h: 0, line: { color: K.gold, width: 2, endArrowType: "triangle", dashType: "dash" }, objectName: "Arrow to Amatya" });
    T(s, "Preferences, routines, priorities", { x: 2.95, y: 3.2, w: 2.25, h: 0.4, fontSize: 11, italic: true, color: K.ivory, align: "center" });
    // Amatya
    s.addShape(pres.shapes.OVAL, { x: 5.35, y: 2.4, w: 2.6, h: 2.6, fill: { color: K.gold }, line: { color: K.ivory, width: 2 }, objectName: "Amatya circle", shadow: { type: "outer", color: H.accent1, opacity: 0.5, blur: 24, offset: 0, angle: 90 } });
    s.addImage({ path: A("logo_emblem_on_gold.png"), x: 5.8, y: 2.85, w: 1.7, h: 1.7, altText: "AMATYA emblem" });
    T(s, "Your Amatya", { x: 5.0, y: 5.15, w: 3.3, h: 0.38, fontSize: 18, bold: true, color: K.gold, align: "center" });
    T(s, "Judgement · memory · follow-through", { x: 5.0, y: 5.52, w: 3.3, h: 0.3, fontSize: 12, color: K.ivory, align: "center" });
    // arrow 2
    s.addShape(pres.shapes.LINE, { x: 8.15, y: 3.7, w: 0.8, h: 0, line: { color: K.gold, width: 2, endArrowType: "triangle", dashType: "dash" }, objectName: "Arrow to network" });
    // network
    T(s, "TRUSTED SERVICE NETWORK", { x: 9.1, y: 2.3, w: 3.63, h: 0.3, fontSize: 11, bold: true, color: K.gold, charSpacing: 2 });
    const net = [["Groceries", "PiCookingPot"], ["Technicians", "PiWrench"], ["Housekeeping", "PiHouseLine"], ["Diagnostics", "PiHeart"], ["Tutors", "PiGraduationCap"], ["Transport", "PiMapPin"]];
    for (let i = 0; i < net.length; i++) {
      const x = 9.1 + (i % 2) * 1.87, y = 2.75 + Math.floor(i / 2) * 0.7;
      glass(s, x, y, 1.76, 0.55, { name: "Provider " + net[i][0] });
      s.addImage({ data: await icon(net[i][1], H.accent1), x: x + 0.14, y: y + 0.14, w: 0.27, h: 0.27 });
      T(s, net[i][0], { x: x + 0.5, y, w: 1.22, h: 0.55, fontSize: 13, color: K.white, valign: "middle" });
    }
    T(s, "Specialists do the work. Your Amatya owns the outcome.", { x: 9.1, y: 4.9, w: 3.63, h: 0.6, fontSize: 12, italic: true, color: K.ivory });
    T(s, "We take care of life’s details. We care about every person living it.", { x: 0.6, y: 6.1, w: 12.13, h: 0.55, fontSize: 20, italic: true, color: K.white, fontFace: "Cambria", align: "center", valign: "middle" });
    s.addNotes("One continuing relationship. The Amatya learns the household, remembers preferences and coordinates the providers families already use. Specialists do the work; the Amatya owns the outcome. The family experiences one relationship, not a pile of disconnected apps.");
  }
  {
    const s = newSlide("LIGHT", "What we do", "Five pillars of AMATYA");
    const P = [
      ["Household Management", "Bills, groceries, meals, vendors, repairs and appointments, coordinated and followed through.", "PiHouseLine"],
      ["Senior Support & Connection", "Regular check-ins, companionship, appointment coordination and family-approved updates.", "PiHandHeart"],
      ["Children’s Development", "School calendars, homework rhythms, tuition and activities, with parents in charge.", "PiStudent"],
      ["Personal Wellbeing", "Opt-in check-ins, healthy routines, personal goals and time for yourself.", "PiFlowerLotus"],
      ["Dignified Livelihoods", "Flexible, respected professional careers for capable people across India.", "PiUsers"],
    ];
    const w = 2.226;
    for (let i = 0; i < 5; i++) {
      const x = 0.6 + i * (w + 0.25), y = 1.85, last = i === 4;
      card(s, x, y, w, 3.85, { fill: last ? K.navy : K.white, name: "Pillar " + (i + 1) });
      T(s, "0" + (i + 1), { x: x + 0.25, y: y + 0.25, w: 1, h: 0.5, fontSize: 26, bold: true, color: last ? K.gold : K.verm, fontFace: "Cambria" });
      await iconCircle(s, P[i][2], x + w - 1.1, y + 0.25, 0.85, last ? K.gold : K.navy, last ? H.dk1 : "FFFFFF", P[i][0]);
      T(s, P[i][0], { x: x + 0.25, y: y + 1.35, w: w - 0.45, h: 0.8, fontSize: 18, bold: true, color: last ? K.white : K.mid, fontFace: "Cambria" });
      T(s, P[i][1], { x: x + 0.25, y: y + 2.25, w: w - 0.45, h: 1.45, fontSize: 14, color: last ? K.ivory : K.mid });
    }
    T(s, "Four pillars serve families. The fifth serves the Amatyas who make it possible.", { x: 0.6, y: 5.95, w: 12.13, h: 0.5, fontSize: 20, italic: true, color: K.navy, fontFace: "Cambria", align: "center", valign: "middle" });
    s.addNotes("Four pillars serve the family: the home, the seniors, the children, and the individual. The fifth serves our second customer: the Amatyas, through dignified, flexible livelihoods.");
  }
  {
    const s = newSlide("DARK", "Imagine", "A day in the life of an AMATYA family");
    T(s, "Two working parents  ·  a school-going child  ·  grandparents in another city", { x: 0.6, y: 1.62, w: 12.13, h: 0.35, fontSize: 15, color: K.ivory });
    const D = [
      ["7:00 AM", "Start the day", "Morning check-in, today’s schedule and reminders", "PiSunHorizon"],
      ["8:00 AM", "Kitchen", "Meal plan shared with the cook; groceries coordinated", "PiCookingPot"],
      ["10:00 AM", "Grandparents", "A friendly call and an appointment arranged", "PiPhoneCall"],
      ["12:00 PM", "Home admin", "Electricity bill reminder; technician follow-up", "PiWrench"],
      ["4:00 PM", "Children", "Homework and tuition schedule on track", "PiStudent"],
      ["7:00 PM", "You", "A brief check-in: did you get time for yourself?", "PiFlowerLotus"],
      ["8:00 PM", "Family digest", "What got done, and what needs attention tomorrow", "PiMoonStars"],
    ];
    const x0 = 1.15, step = (12.18 - 1.15) / 6;
    s.addShape(pres.shapes.LINE, { x: x0, y: 3.15, w: 12.18 - x0, h: 0, line: { color: K.gold, width: 1.5, transparency: 35 }, objectName: "Day timeline" });
    for (let i = 0; i < D.length; i++) {
      const cx = x0 + i * step;
      T(s, D[i][0], { x: cx - 0.85, y: 2.15, w: 1.7, h: 0.4, fontSize: 16, bold: true, color: K.gold, align: "center" });
      await iconCircle(s, D[i][3], cx - 0.3, 2.85, 0.6, K.gold, H.dk1, D[i][1]);
      T(s, D[i][1], { x: cx - 0.85, y: 3.6, w: 1.7, h: 0.35, fontSize: 15, bold: true, color: K.white, align: "center" });
      T(s, D[i][2], { x: cx - 0.82, y: 4.0, w: 1.64, h: 1.3, fontSize: 12, color: K.ivory, align: "center" });
    }
    glass(s, 0.6, 5.65, 12.13, 0.85, { t: 88 });
    T(s, "One trusted relationship. Many small details taken care of.", { x: 0.6, y: 5.65, w: 12.13, h: 0.85, fontSize: 22, italic: true, color: K.gold, fontFace: "Cambria", align: "center", valign: "middle" });
    s.addNotes("Walk through the day. Each touchpoint is small. Together they free hours of mental load, and the family deals with one person they trust.");
  }

  // =====================================================================
  addSection("The Service");
  {
    const s = pres.addSlide({ masterName: "STORY", sectionTitle: section });
    s.addImage({ path: A("diya.png"), x: 0.45, y: 1.55, w: 3.6, h: 3.6, altText: "Illustration of a lit diya oil lamp" });
    T(s, "Your Home, Looked After.", { x: 0.35, y: 5.25, w: 3.8, h: 0.55, fontSize: 24, italic: true, color: K.gold, fontFace: "Cambria", align: "center" });
    T(s, "For NRI families, near or far", { x: 0.35, y: 5.8, w: 3.8, h: 0.3, fontSize: 13, color: K.ivory, align: "center" });
    T(s, "SENIOR SUPPORT & NRI FAMILIES", { x: 5.0, y: 0.38, w: 7.7, h: 0.32, fontSize: 12, bold: true, color: K.gold, charSpacing: 4, valign: "middle" });
    T(s, "Because our parents deserve more than occasional calls", { x: 5.0, y: 0.74, w: 7.73, h: 1.25, fontSize: 32, bold: true, color: K.white, fontFace: "Cambria" });
    const items = ["Scheduled friendly check-ins", "Companionship & conversation", "Routine & appointment reminders", "Medical appointment coordination", "Approved medicine-refill logistics", "Transport & local services", "Family-approved wellbeing updates", "Social activities & engagement"];
    for (let i = 0; i < items.length; i++) {
      const x = 5.0 + (i % 2) * 3.9, y = 2.25 + Math.floor(i / 2) * 0.62;
      s.addImage({ data: await icon("PiCheckCircle", H.accent1), x, y: y + 0.06, w: 0.3, h: 0.3 });
      T(s, items[i], { x: x + 0.42, y, w: 3.4, h: 0.42, fontSize: 15, color: K.white, valign: "middle" });
    }
    glass(s, 5.0, 4.95, 7.73, 1.6, { t: 90 });
    T(s, "We respect seniors’ independence, privacy and choices.", { x: 5.25, y: 5.08, w: 7.3, h: 0.38, fontSize: 16, bold: true, color: K.white });
    T(s, "AMATYA is not a nursing, clinical or emergency-response service. Medical decisions stay with the individual and qualified professionals. If a check-in raises concern, the Amatya follows a family-agreed escalation plan.", { x: 5.25, y: 5.5, w: 7.3, h: 0.95, fontSize: 12, color: K.ivory });
    s.addNotes("For families living away from their parents, especially NRIs, AMATYA is a consistent human connection and coordination layer. Be explicit about boundaries: not medical, not emergency response, with a pre-agreed escalation plan for each family.");
  }
  {
    const s = newSlide("LIGHT", "What your Amatya handles", "Everyday care, room by room");
    const cols = [
      ["The Home", "PiHouseLine", ["Bills: electricity, water, internet", "Subscriptions & recharges", "Repair & maintenance follow-ups", "Housekeeping & laundry schedules", "Documents, warranties & renewals", "Weekly household digest"]],
      ["The Kitchen", "PiCookingPot", ["Weekly breakfast, lunch & dinner plans", "Regional cuisine & family favourites", "Allergies, diets & budgets respected", "Menu coordinated with your cook", "Pantry checks & grocery lists", "Grocery orders coordinated"]],
      ["The Schoolbag", "PiStudent", ["School calendar & events", "Homework & assignment rhythms", "Exam countdowns & study timetable", "Tuition & extracurricular scheduling", "Parent–teacher meeting coordination", "Parents stay in charge of decisions"]],
    ];
    const cw = 3.84;
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * (cw + 0.305), y = 1.85;
      card(s, x, y, cw, 3.85, { name: cols[i][0] + " card" });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: 1.05, rectRadius: 0.12, fill: { color: [K.navy, K.verm, K.teal][i] }, line: { type: "none" }, objectName: cols[i][0] + " header" });
      s.addImage({ data: await icon(cols[i][1], "FFFFFF"), x: x + 0.3, y: y + 0.25, w: 0.55, h: 0.55 });
      T(s, cols[i][0], { x: x + 1.05, y, w: cw - 1.2, h: 1.05, fontSize: 22, bold: true, color: K.white, fontFace: "Cambria", valign: "middle" });
      T(s, bullets(cols[i][2], { gap: 8 }), { x: x + 0.3, y: y + 1.3, w: cw - 0.55, h: 2.45, fontSize: 14, color: K.mid });
    }
    T(s, "Your Amatya doesn’t just remind you. They coordinate the next step, and follow it through.", { x: 0.6, y: 5.95, w: 12.13, h: 0.5, fontSize: 20, italic: true, color: K.navy, fontFace: "Cambria", align: "center", valign: "middle" });
    s.addNotes("The Amatya doesn't just remind; they coordinate the next step and follow through. Meal planning alone removes the daily question 'what should we cook today?'. For children, we support routines, while parents and teachers keep educational decisions.");
  }
  {
    const s = newSlide("DARK", "Personal wellbeing", "Because you matter too");
    T(s, "The real product is not the reminder.", { x: 0.6, y: 1.95, w: 5.6, h: 1.3, fontSize: 34, bold: true, color: K.white, fontFace: "Cambria" });
    T(s, "It is being remembered.", { x: 0.6, y: 3.3, w: 5.6, h: 0.7, fontSize: 34, italic: true, color: K.gold, fontFace: "Cambria" });
    T(s, "In caring for everyone else, people forget themselves. AMATYA adds an opt-in wellbeing layer that sees the person behind the responsibilities.", { x: 0.6, y: 4.25, w: 5.6, h: 1.1, fontSize: 16, color: K.ivory });
    T(s, "Supportive companionship, not therapy, diagnosis or medical advice. Customers control frequency and privacy.", { x: 0.6, y: 5.75, w: 5.6, h: 0.6, fontSize: 11, italic: true, color: K.slate });
    const B = [
      ["MORNING", "Good morning! How are you feeling today? Anything important on your mind?", "PiSunHorizon"],
      ["DURING THE DAY", "Have you had a break today? A little time for yourself?", "PiClock"],
      ["EVENING", "How did your day go? Were you able to do what you planned?", "PiMoonStars"],
      ["WEEKLY REFLECTION", "What would you like to make more time for next week?", "PiFlowerLotus"],
    ];
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 7.7 : 6.8, y = 1.85 + i * 1.18;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 5.0, h: 1.0, rectRadius: 0.3, fill: { color: i % 2 ? K.gold : K.white, transparency: i % 2 ? 82 : 90 }, line: { color: K.gold, transparency: 50, width: 1 }, objectName: "Check-in bubble " + (i + 1) });
      s.addImage({ data: await icon(B[i][2], H.accent1), x: x + 0.25, y: y + 0.3, w: 0.4, h: 0.4 });
      T(s, B[i][0], { x: x + 0.85, y: y + 0.12, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: K.gold, charSpacing: 2 });
      T(s, "“" + B[i][1] + "”", { x: x + 0.85, y: y + 0.38, w: 4.0, h: 0.55, fontSize: 14, italic: true, color: K.white });
    }
    s.addNotes("This is the emotional heart of AMATYA. Gentle, opt-in check-ins at moments the customer chooses. The point is not the reminder; it's being remembered. We are careful: this is companionship, not therapy.");
  }
  {
    const s = newSlide("LIGHT", "Competitive landscape", "Real competitors, and a clear gap");

    // ---- Left: positioning map (price vs. how much of the family's needs are covered)
    card(s, 0.6, 1.85, 5.75, 4.75, { name: "Positioning map" });
    const px0 = 1.15, px1 = 6.1, py0 = 2.3, py1 = 5.7;
    const at = (fx, fy) => [px0 + fx * (px1 - px0), py1 - fy * (py1 - py0)];
    // sweet spot behind AMATYA
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.45, y: 4.0, w: 1.8, h: 1.62, rectRadius: 0.12, fill: { color: K.gold, transparency: 82 }, line: { color: K.gold, width: 1, dashType: "dash" }, objectName: "Sweet spot" });
    T(s, "THE GAP", { x: 4.5, y: 4.08, w: 1.7, h: 0.22, fontSize: 9, bold: true, color: K.verm, align: "center", charSpacing: 1 });
    // axes
    s.addShape(pres.shapes.LINE, { x: px0, y: py0 - 0.2, w: 0, h: py1 - py0 + 0.2, line: { color: K.slate, width: 1.25, beginArrowType: "triangle" }, objectName: "Price axis" });
    s.addShape(pres.shapes.LINE, { x: px0, y: py1, w: px1 - px0 + 0.15, h: 0, line: { color: K.slate, width: 1.25, endArrowType: "triangle" }, objectName: "Coverage axis" });
    T(s, "Higher monthly price", { x: px0 + 0.1, y: 1.98, w: 2.4, h: 0.25, fontSize: 11, bold: true, color: K.slate });
    T(s, "Covers more of the family’s needs", { x: 3.0, y: py1 + 0.1, w: 3.2, h: 0.25, fontSize: 11, bold: true, color: K.slate, align: "right" });
    const chip = (label, sub, fx, fy, o = {}) => {
      const [cx, cy] = at(fx, fy);
      const w = o.w || 1.62, h = 0.56;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx - w / 2, y: cy - h / 2, w, h, rectRadius: 0.1, fill: { color: o.fill || K.white }, line: { color: o.line || K.navy, width: o.lw || 1 }, shadow: shadow(), objectName: "Map: " + label });
      T(s, [
        { text: label, options: { bold: true, fontSize: o.fs || 11, color: o.color || K.mid, breakLine: true } },
        { text: sub, options: { fontSize: 9, color: o.subColor || K.slate } },
      ], { x: cx - w / 2, y: cy - h / 2, w, h, align: "center", valign: "middle" });
    };
    chip("Pinch", "₹15k–1.5L / month", 0.62, 0.92, { fill: K.navy, color: K.white, subColor: K.gold, line: K.navy });
    chip("Indulge Global", "~₹40k / month", 0.33, 0.7);
    chip("Samarth · Emoha · Anvayaa", "seniors only", 0.27, 0.42, { w: 1.95 });
    chip("Snabbit · Pronto · UC", "pay per task", 0.17, 0.16, { w: 1.7 });
    chip("Fambot · Ohai", "AI only · free–$10", 0.53, 0.13);
    chip("AMATYA", "₹3k–7.5k / month", 0.855, 0.27, { fill: K.gold, line: K.verm, lw: 2, fs: 14, color: K.mid, subColor: K.mid, w: 1.5 });
    T(s, "Approximate positions from reported prices, Dec 2026.", { x: 0.85, y: 6.2, w: 5.3, h: 0.25, fontSize: 9, italic: true, color: K.slate });

    // ---- Right: who they are and how AMATYA differs
    const G = [
      ["Household managers", "Pinch · Hulp ($2.6M seed, 2026) · PadosiPro", "A dedicated person for the whole family at ~1/10th the price", "PiHouseLine", K.navy],
      ["Elder care", "Samarth · Emoha (₹85 cr, 2026) · Anvayaa · Khyaal", "Cares for the whole family, not only the parents", "PiHandHeart", K.teal],
      ["On-demand home help", "Snabbit · Pronto · Urban Company InstaHelp", "Partners, not rivals: AMATYA coordinates them", "PiLightning", K.sky],
      ["AI family assistants", "Fambot · Ohai · Carly", "Human judgement, trust and accountability", "PiRobot", K.slate],
      ["Proof abroad", "Yohana (Panasonic; Japan, US) · Papa (US, $1.4B)", "Families pay for this. AMATYA builds it for India", "PiGlobeHemisphereEast", K.verm],
    ];
    for (let i = 0; i < G.length; i++) {
      const y = 1.85 + i * 0.96;
      await iconCircle(s, G[i][3], 6.75, y + 0.08, 0.55, G[i][4], "FFFFFF", G[i][0]);
      T(s, G[i][0], { x: 7.45, y, w: 5.3, h: 0.28, fontSize: 15, bold: true, color: K.mid, fontFace: "Cambria", valign: "middle" });
      T(s, G[i][1], { x: 7.45, y: y + 0.29, w: 5.3, h: 0.24, fontSize: 11, color: K.slate, valign: "middle" });
      T(s, [{ text: "AMATYA: ", options: { bold: true, color: K.verm } }, { text: G[i][2], options: { color: K.mid } }], { x: 7.45, y: y + 0.54, w: 5.3, h: 0.3, fontSize: 12, valign: "middle" });
    }
    s.addNotes("These are real, named competitors. Pinch is the closest model: a dedicated lifestyle manager per family, but priced at ₹15,000 to ₹1.5 lakh a month for the wealthy. Hulp raised a $2.6M seed in 2026 for AI-backed household assistants. Elder-care players like Emoha (₹85 crore raised in 2026) focus on seniors only. Quick-help apps such as Snabbit and Pronto do physical tasks; we coordinate them. AI apps are cheap but lack judgement and accountability. Yohana and Papa prove families pay for this abroad. AMATYA's gap: a dedicated human for the whole family at about a tenth of Pinch's price. Figures are as reported in December 2026; verify before quoting.");
  }
  {
    const s = newSlide("DARK", "Human-led, AI-augmented", "Why not just an AI assistant?");
    const L = [
      ["AI copilot handles", "PiRobot", ["Reminders & task tracking", "Calendar coordination", "Household profiles & preferences", "Drafting updates & weekly digests", "Quality monitoring & escalation logs"], false],
      ["The Amatya brings", "PiHandHeart", ["Judgement in ambiguous moments", "Empathy and a familiar voice", "Context built over months", "Accountability for follow-through", "Trust no app can earn alone"], true],
    ];
    for (let i = 0; i < 2; i++) {
      const x = i ? 7.53 : 0.6, w = 5.2, y = 1.85;
      glass(s, x, y, w, 3.8, { t: i ? 85 : 92, fill: i ? K.gold : K.white, lw: i ? 1.5 : 1 });
      await iconCircle(s, L[i][1], x + 0.3, y + 0.3, 0.8, i ? K.gold : K.sky, H.dk1, L[i][0]);
      T(s, L[i][0], { x: x + 1.3, y: y + 0.3, w: w - 1.5, h: 0.8, fontSize: 22, bold: true, color: i ? K.gold : K.white, fontFace: "Cambria", valign: "middle" });
      T(s, bullets(L[i][2], { gap: 8 }), { x: x + 0.35, y: y + 1.35, w: w - 0.6, h: 2.3, fontSize: 15, color: K.white });
    }
    s.addShape(pres.shapes.OVAL, { x: 6.215, y: 3.2, w: 0.9, h: 0.9, fill: { color: K.mid }, line: { color: K.gold, width: 2 }, objectName: "Plus sign" });
    T(s, "+", { x: 6.215, y: 3.2, w: 0.9, h: 0.9, fontSize: 34, bold: true, color: K.gold, align: "center", valign: "middle" });
    glass(s, 0.6, 5.9, 12.13, 0.7, { t: 88 });
    T(s, [
      { text: "Capacity hypothesis:  ", options: { bold: true, color: K.gold } },
      { text: "AI tooling could lift one Amatya from 8–10 to 15–20 households, to be validated in pilots.", options: { color: K.white } },
    ], { x: 0.85, y: 5.9, w: 11.7, h: 0.7, fontSize: 15, valign: "middle" });
    s.addNotes("Investors will ask: why not AI? Our answer: AI does the remembering and tracking; the human does judgement, empathy and accountability. AI also improves our economics by raising households per Amatya. That is a hypothesis to validate.");
  }
  {
    const s = newSlide("LIGHT", "Trust is our foundation", "A trusted person. A protected family.");
    const TR = [
      ["Borrowed trust", "Warm handoff", "PiIdentificationCard", ["Identity verification", "Background checks & references", "Three-way onboarding introduction", "Verified Amatya profile"]],
      ["Earned trust", "Warmth & predictability", "PiHeart", ["One dedicated Amatya", "Your preferred language", "Respectful, consistent communication", "Documented follow-through"]],
      ["Structural trust", "Safeguards by design", "PiShieldCheck", ["No medical or financial decisions", "Controlled access to household data", "Backup Amatya & written profile", "Family-agreed escalation protocol"]],
    ];
    const cw = 3.84;
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * (cw + 0.305), y = 1.85;
      card(s, x, y, cw, 3.2, { name: TR[i][0] + " card" });
      await iconCircle(s, TR[i][2], x + 0.3, y + 0.3, 0.8, [K.sky, K.verm, K.navy][i], "FFFFFF", TR[i][0]);
      T(s, (i + 1) + " · " + TR[i][0], { x: x + 1.25, y: y + 0.3, w: cw - 1.4, h: 0.45, fontSize: 19, bold: true, color: K.mid, fontFace: "Cambria", valign: "middle" });
      T(s, TR[i][1], { x: x + 1.25, y: y + 0.75, w: cw - 1.4, h: 0.35, fontSize: 13, italic: true, color: K.verm });
      T(s, bullets(TR[i][3], { gap: 6 }), { x: x + 0.3, y: y + 1.35, w: cw - 0.5, h: 2.0, fontSize: 14, color: K.mid });
    }
    card(s, 0.6, 5.3, 12.13, 1.3, { fill: K.navy, name: "Zero financial exposure band" });
    s.addImage({ data: await icon("PiLock", H.accent1), x: 0.95, y: 5.6, w: 0.7, h: 0.7, altText: "Lock" });
    T(s, "Zero financial exposure", { x: 1.95, y: 5.42, w: 6, h: 0.42, fontSize: 19, bold: true, color: K.gold, fontFace: "Cambria", valign: "middle" });
    T(s, "No banking OTPs or UPI PINs  ·  No access to banking credentials  ·  Purchases need customer approval  ·  Customers pay vendors directly  ·  Consent-based updates under India’s DPDP Act 2023", { x: 1.95, y: 5.86, w: 10.6, h: 0.65, fontSize: 14, color: K.white });
    s.addNotes("Trust can't be built by an app alone. Three layers: borrowed trust at onboarding, earned trust over time, and structural safeguards that make misuse impossible. Most importantly, zero financial exposure: the Amatya never handles OTPs, PINs or customer money.");
  }

  // =====================================================================
  addSection("The Business");
  {
    const s = newSlide("DARK", "Our customers", "Built for families short on time");
    const S = [
      ["Dual-income urban families", "Careers, children and a home to run", "PiBuildings"],
      ["NRIs with homes in India", "Dependable care and connection from afar", "PiAirplaneTilt"],
      ["Sandwich-gen caregivers", "Raising children while supporting parents", "PiHandHeart"],
      ["Founders, CXOs & professionals", "Valuable time, neglected personal admin", "PiBriefcase"],
      ["Multi-generational households", "Children, parents and grandparents under one roof", "PiUsersThree"],
    ];
    const w = 2.226;
    for (let i = 0; i < 5; i++) {
      const x = 0.6 + i * (w + 0.25), y = 1.85;
      glass(s, x, y, w, 3.25, { name: S[i][0] });
      await iconCircle(s, S[i][2], x + 0.25, y + 0.3, 0.85, K.gold, H.dk1, S[i][0]);
      T(s, S[i][0], { x: x + 0.25, y: y + 1.3, w: w - 0.4, h: 0.85, fontSize: 16, bold: true, color: K.white, fontFace: "Cambria" });
      T(s, S[i][1], { x: x + 0.25, y: y + 2.25, w: w - 0.45, h: 0.9, fontSize: 14, color: K.ivory });
    }
    const loc = [["INDIA PILOT CITIES", "Bengaluru · Mumbai · NCR · Hyderabad · Pune", "PiMapPin"], ["NRI HOUSEHOLDS IN", "UAE · UK · US · Singapore", "PiGlobeHemisphereEast"]];
    for (let i = 0; i < 2; i++) {
      const x = 0.6 + i * 6.165;
      glass(s, x, 5.35, 5.965, 1.2, { t: 86, fill: i ? K.white : K.gold });
      s.addImage({ data: await icon(loc[i][2], H.accent1), x: x + 0.3, y: 5.65, w: 0.6, h: 0.6 });
      T(s, loc[i][0], { x: x + 1.1, y: 5.5, w: 4.7, h: 0.3, fontSize: 11, bold: true, color: K.gold, charSpacing: 3 });
      T(s, loc[i][1], { x: x + 1.1, y: 5.82, w: 4.75, h: 0.55, fontSize: 16, color: K.white, fontFace: "Cambria", valign: "middle" });
    }
    s.addNotes("Five overlapping segments, all short on time and long on responsibility. We start in five Indian metros, plus NRI households in four diaspora markets.");
  }
  {
    const s = newSlide("LIGHT", "Market opportunity", "A large and under-served need");
    s.addChart(pres.charts.BAR, [{ name: "₹ crore / year", labels: ["Dual-income urban (2.5M)", "NRI households (1.8M)", "Sandwich generation (1.2M)", "Founders & CXOs (0.6M)"], values: [12600, 16200, 7920, 4320] }], {
      x: 0.6, y: 1.85, w: 7.5, h: 4.7, barDir: "bar", chartColors: [H.dk2], barGapWidthPct: 55,
      showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "₹#,##0", dataLabelColor: H.dk1, dataLabelFontSize: 13, dataLabelFontFace: "+mn-lt", dataLabelFontBold: true,
      catAxisLabelColor: H.dk1, catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisOrientation: "maxMin", catAxisLineShow: false,
      valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, valAxisMaxVal: 20000,
      showLegend: false, showTitle: true, title: "Annual revenue potential by segment (₹ crore, gross)", titleFontSize: 14, titleColor: H.dk1, titleFontFace: "+mn-lt",
      objectName: "Segment revenue chart",
    });
    T(s, "₹41,040 Cr", { x: 8.5, y: 1.85, w: 4.23, h: 0.9, fontSize: 46, bold: true, color: K.verm, fontFace: "Cambria" });
    T(s, "gross annual segment arithmetic, before overlap", { x: 8.5, y: 2.75, w: 4.23, h: 0.35, fontSize: 14, color: K.mid });
    T(s, "PRICE ASSUMPTIONS / MONTH", { x: 8.5, y: 3.35, w: 4.23, h: 0.3, fontSize: 11, bold: true, color: K.navy, charSpacing: 2 });
    T(s, [
      { text: "Urban families  ₹4,200", options: { breakLine: true } }, { text: "NRI households  ₹7,500", options: { breakLine: true } },
      { text: "Sandwich generation  ₹5,500", options: { breakLine: true } }, { text: "Professionals  ₹6,000" },
    ], { x: 8.5, y: 3.68, w: 4.23, h: 1.15, fontSize: 14, color: K.mid, paraSpaceAfter: 2 });
    card(s, 8.5, 5.05, 4.23, 1.5, { fill: K.ivory, name: "Caveat card" });
    T(s, "An early hypothesis, not a validated SAM. Segments overlap. Next: validate unique households and willingness to pay through paid pilots.", { x: 8.7, y: 5.15, w: 3.85, h: 1.3, fontSize: 13, italic: true, color: K.mid, valign: "middle" });
    s.addNotes("Gross arithmetic across four segments is about ₹41,000 crore a year, but segments overlap, so this is not a validated SAM. Be upfront: the pilot exists to validate unique households and willingness to pay.");
  }
  {
    const s = newSlide("DARK", "Subscription model", "Your Amatya, as a service");
    const PL = [
      ["AMATYA LITE", "₹2,999", "/ month", "The essentials, handled", ["Dedicated Amatya", "Daily rhythm reminders", "Bills & subscription tracking", "Grocery & refill coordination", "Weekly household digest", "One daily wellbeing check-in"]],
      ["AMATYA FULL", "₹5,999", "/ month", "The whole household, looked after", ["Everything in Lite", "Vendor discovery & coordination", "Home maintenance follow-ups", "Appointment coordination", "Documents & warranties", "Personal goals & weekly reflection"]],
      ["AMATYA NRI", "From ₹7,500", "/ month", "Your home, looked after", ["Scheduled parent check-ins", "Family-approved updates", "Local service coordination", "Time-zone-aware communication", "Home & family administration"]],
    ];
    const cw = 3.7, gap = (12.13 - 3 * cw) / 2;
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * (cw + gap), y = 1.85, hi = i === 1;
      glass(s, x, y, cw, 4.45, { t: hi ? 84 : 92, fill: hi ? K.gold : K.white, lw: hi ? 2.25 : 1, lt: hi ? 0 : 60, name: PL[i][0] + " card" });
      if (hi) {
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + cw - 1.65, y: y + 0.25, w: 1.4, h: 0.32, rectRadius: 0.16, fill: { color: K.gold }, line: { type: "none" }, objectName: "Recommended tag" });
        T(s, "RECOMMENDED", { x: x + cw - 1.65, y: y + 0.25, w: 1.4, h: 0.32, fontSize: 9, bold: true, color: K.mid, align: "center", valign: "middle", charSpacing: 1 });
      }
      T(s, PL[i][0], { x: x + 0.3, y: y + 0.25, w: 2.2, h: 0.32, fontSize: 13, bold: true, color: K.gold, charSpacing: 3, valign: "middle" });
      T(s, [{ text: PL[i][1], options: { fontSize: i === 2 ? 30 : 38, bold: true, color: K.white, fontFace: "Cambria" } }, { text: "  " + PL[i][2], options: { fontSize: 14, color: K.ivory } }], { x: x + 0.3, y: y + 0.7, w: cw - 0.5, h: 0.75, valign: "bottom" });
      T(s, PL[i][3], { x: x + 0.3, y: y + 1.5, w: cw - 0.5, h: 0.35, fontSize: 14, italic: true, color: K.gold });
      T(s, bullets(PL[i][4], { gap: 5 }), { x: x + 0.3, y: y + 2.0, w: cw - 0.5, h: 2.3, fontSize: 14, color: K.white });
    }
    T(s, "Indicative pilot pricing. Final packages will define household size, task limits, service hours, response windows and exclusions. No 24/7 availability implied.", { x: 0.6, y: 6.42, w: 12.13, h: 0.35, fontSize: 11, italic: true, color: K.slate, align: "center" });
    s.addNotes("Three tiers. Lite for essentials, Full for the whole household, NRI for families abroad. Pricing is indicative and will be refined in the pilot.");
  }
  {
    const s = newSlide("LIGHT", "Unit economics", "One Amatya pod, illustrated");
    const st = [["8", "households per Amatya"], ["₹5,000", "avg. revenue / household / month"], ["₹40,000", "pod revenue / month"], ["₹18–20K", "Amatya compensation / month"]];
    st.forEach(([v, l], i) => {
      const x = 0.6 + (i % 2) * 3.1, y = 1.85 + Math.floor(i / 2) * 1.5;
      card(s, x, y, 2.95, 1.35, { name: "Stat " + l });
      T(s, v, { x: x + 0.25, y: y + 0.15, w: 2.5, h: 0.7, fontSize: 32, bold: true, color: i === 2 ? K.verm : K.navy, fontFace: "Cambria", valign: "middle" });
      T(s, l, { x: x + 0.25, y: y + 0.85, w: 2.55, h: 0.4, fontSize: 13, color: K.mid });
    });
    card(s, 0.6, 4.95, 6.05, 1.65, { fill: K.navy, name: "Not profit card" });
    T(s, "The ₹20–22K balance is not profit. It also covers:", { x: 0.85, y: 5.05, w: 5.6, h: 0.38, fontSize: 15, bold: true, color: K.gold });
    T(s, "Recruitment & verification · training & supervision · pod lead · technology · customer acquisition · payment processing · quality assurance & replacement · taxes & administration", { x: 0.85, y: 5.45, w: 5.6, h: 1.05, fontSize: 14, color: K.white });
    s.addChart(pres.charts.DOUGHNUT, [{ name: "Pod revenue", labels: ["Amatya compensation", "Balance for other costs"], values: [19000, 21000] }], {
      x: 7.0, y: 1.75, w: 5.73, h: 3.75, holeSize: 58, chartColors: [H.dk2, H.accent1],
      showPercent: true, showValue: false, dataLabelColor: "FFFFFF", dataLabelFontSize: 14, dataLabelFontFace: "+mn-lt", dataLabelFontBold: true,
      showLegend: true, legendPos: "r", legendFontSize: 13, legendFontFace: "+mn-lt", legendColor: H.dk1,
      showTitle: true, title: "Monthly pod revenue split (midpoint)", titleFontSize: 14, titleColor: H.dk1, titleFontFace: "+mn-lt",
      objectName: "Pod revenue split chart",
    });
    card(s, 7.0, 5.65, 5.73, 0.95, { fill: K.ivory, name: "Capacity note" });
    T(s, "Capacity: 8–10 households per Amatya at first, to be validated in the pilot. Lite may need a higher ratio or a shared Amatya.", { x: 7.2, y: 5.65, w: 5.35, h: 0.95, fontSize: 13, italic: true, color: K.mid, valign: "middle" });
    s.addNotes("Illustrative economics: eight households at ₹5,000 average gives ₹40,000 a month per Amatya. After Amatya pay, ₹20–22K remains to cover everything else, so this is contribution, not profit. AI tooling and pod design are our levers to improve it.");
  }
  {
    const s = newSlide("DARK", "Go-to-market", "How families will find us");
    const G = [
      ["Employer benefits", "Offered as a perk to employees caring for children and ageing parents. One deal, many families.", "PiBriefcase", true],
      ["NRI communities", "Associations, alumni groups and diaspora networks in the UAE, UK, US and Singapore.", "PiGlobeHemisphereEast"],
      ["Housing societies", "Gated communities in pilot cities: talks, trials and resident groups.", "PiBuildings"],
      ["Healthcare partners", "Hospitals and diagnostic chains that see families coordinating care for parents.", "PiHeart"],
      ["Referrals", "Trust travels person to person. Happy families bring in friends, siblings and colleagues.", "PiUsers"],
      ["Stories that travel", "The Kautilya origin story, Amatya profiles and real family moments, shared on social.", "PiMegaphone"],
    ];
    const cw = 3.84, ch = 2.15;
    for (let i = 0; i < 6; i++) {
      const x = 0.6 + (i % 3) * (cw + 0.305), y = 1.85 + Math.floor(i / 3) * (ch + 0.3), hi = G[i][3];
      glass(s, x, y, cw, ch, { t: hi ? 84 : 92, fill: hi ? K.gold : K.white, lw: hi ? 2 : 1, name: G[i][0] });
      await iconCircle(s, G[i][2], x + 0.25, y + 0.25, 0.7, hi ? K.gold : K.sky, H.dk1, G[i][0]);
      T(s, G[i][0], { x: x + 1.1, y: y + 0.25, w: cw - 1.25, h: 0.7, fontSize: 18, bold: true, color: hi ? K.gold : K.white, fontFace: "Cambria", valign: "middle" });
      T(s, G[i][1], { x: x + 0.25, y: y + 1.1, w: cw - 0.5, h: 0.95, fontSize: 14, color: K.ivory });
    }
    T(s, "LEAD CHANNEL", { x: 0.6 + cw - 1.55, y: 1.95, w: 1.35, h: 0.25, fontSize: 9, bold: true, color: K.gold, align: "right", charSpacing: 2 });
    s.addNotes("Employer benefits are our lead channel: one contract reaches many families, and caregiving is a growing HR priority. NRI communities, housing societies, healthcare partners and referrals follow. The origin story is a marketing asset in its own right.");
  }
  {
    const s = newSlide("LIGHT", "Our second customer", "Dignified livelihoods across India");
    T(s, "AMATYA has two customers: the families we serve, and the Amatyas who make it possible.", { x: 0.6, y: 1.85, w: 5.6, h: 0.85, fontSize: 17, color: K.mid });
    T(s, "WHO BECOMES AN AMATYA", { x: 0.6, y: 2.85, w: 5.6, h: 0.3, fontSize: 12, bold: true, color: K.verm, charSpacing: 3 });
    T(s, bullets(["Homemakers seeking meaningful professional work", "Retired teachers & administrators", "Graduates in smaller cities & towns", "Professionals returning after a career break", "Remote professionals seeking flexibility"], { gap: 6 }), { x: 0.6, y: 3.2, w: 5.6, h: 2.0, fontSize: 15, color: K.mid });
    T(s, "“We are not creating low-cost labour. We are creating a respected profession.”", { x: 0.6, y: 5.45, w: 5.6, h: 0.9, fontSize: 18, italic: true, color: K.navy, fontFace: "Cambria" });
    const steps = [["Amatya", K.slate], ["Senior Amatya", K.sky], ["Pod Lead", K.navy], ["Regional Ops Lead", K.verm]];
    steps.forEach(([n, col], i) => {
      const h = 1.3 + i * 0.85, x = 6.75 + i * 1.5, y = 5.85 - h;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.4, h, rectRadius: 0.1, fill: { color: col }, line: { type: "none" }, shadow: shadow(), objectName: "Career step " + n });
      T(s, n, { x: x + 0.1, y: y + 0.15, w: 1.2, h: 0.7, fontSize: 14, bold: true, color: K.white, align: "center" });
      T(s, String(i + 1), { x: x + 0.1, y: 5.85 - 0.65, w: 1.2, h: 0.5, fontSize: 24, bold: true, color: K.white, fontFace: "Cambria", align: "center", transparency: 30 });
    });
    T(s, "Training: communication, empathy, digital literacy, privacy, household admin, financial safety and wellbeing boundaries.", { x: 6.75, y: 6.0, w: 5.95, h: 0.55, fontSize: 12, italic: true, color: K.mid });
    s.addNotes("Our second customer is the Amatya. India has a huge pool of capable people whose skills go unused. We offer a real career path from Amatya to regional operations lead, with structured training. That is the 'Dignified Livelihood Across India' mission.");
  }
  {
    const s = newSlide("DARK", "Launch plan", "The first 30 days: start small, learn deeply");
    const W = [
      ["WEEK 1", "Build the foundation", ["Recruit 2 pilot Amatyas", "Verify identity & references", "Train on process & boundaries"]],
      ["WEEK 2", "Onboard families", ["Onboard 5–10 households", "Mix families, seniors & NRIs", "Capture preferences & consent"]],
      ["WEEK 3", "Deliver the service", ["Run on WhatsApp Business", "Track tasks, time & follow-ups", "Collect weekly feedback"]],
      ["WEEK 4", "Validate the business", ["Measure quality & repeat use", "Measure workload per home", "Test willingness to pay"]],
    ];
    const cw = (12.13 - 3 * 0.23) / 4;
    W.forEach(([wk, t, b], i) => {
      const x = 0.6 + i * (cw + 0.23), y = 1.85;
      glass(s, x, y, cw, 2.85, { name: wk });
      T(s, wk, { x: x + 0.25, y: y + 0.2, w: cw - 0.4, h: 0.3, fontSize: 12, bold: true, color: K.gold, charSpacing: 3 });
      T(s, t, { x: x + 0.25, y: y + 0.52, w: cw - 0.4, h: 0.45, fontSize: 18, bold: true, color: K.white, fontFace: "Cambria" });
      T(s, bullets(b, { gap: 6 }), { x: x + 0.25, y: y + 1.1, w: cw - 0.4, h: 1.6, fontSize: 14, color: K.ivory });
    });
    T(s, "PILOT TARGETS", { x: 0.6, y: 4.95, w: 4, h: 0.3, fontSize: 12, bold: true, color: K.gold, charSpacing: 3 });
    T(s, "Proposed targets, not established results", { x: 7.73, y: 4.95, w: 5.0, h: 0.3, fontSize: 11, italic: true, color: K.slate, align: "right" });
    const tg = [["5–10", "pilot households"], ["90%+", "task completion"], ["4.5/5", "customer satisfaction"], ["70%+", "repeat usage"], ["₹3–6K", "willingness to pay / month"]];
    const tw = (12.13 - 4 * 0.2) / 5;
    tg.forEach(([v, l], i) => {
      const x = 0.6 + i * (tw + 0.2);
      glass(s, x, 5.32, tw, 1.25, { t: 86, fill: K.gold, name: "Target " + l });
      T(s, v, { x, y: 5.38, w: tw, h: 0.65, fontSize: 30, bold: true, color: K.gold, fontFace: "Cambria", align: "center", valign: "middle" });
      T(s, l, { x, y: 6.03, w: tw, h: 0.4, fontSize: 12, color: K.ivory, align: "center" });
    });
    s.addNotes("Thirty days, two Amatyas, five to ten households. The goal is learning: workload per household, what to standardise, and whether families will pay ₹3,000–6,000 a month.");
  }
  {
    const s = newSlide("LIGHT", "Growth roadmap", "From one city to a national network");
    const R = [
      ["PHASE 1 · VALIDATE", "5–10", ["Bengaluru pilot", "Two trained Amatyas", "Validate workflows & pricing"], K.slate],
      ["PHASE 2 · ESTABLISH", "50–100", ["Amatya training & QA systems", "Prove retention & contribution", "Launch the NRI offering"], K.sky],
      ["PHASE 3 · EXPAND", "500–1,000", ["Selected Indian metros", "Regional Amatya pods", "Verified local service network"], K.navy],
      ["PHASE 4 · SCALE", "5,000–10,000", ["Multi-city & international", "Regional languages", "Amatya leadership programmes"], K.verm],
    ];
    const cw = 3.2, step = (12.13 - cw) / 3;
    R.forEach(([ph, n, b, col], i) => {
      const x = 0.6 + i * step;
      s.addShape(pres.shapes.CHEVRON, { x, y: 1.9, w: cw, h: 0.7, fill: { color: col }, line: { type: "none" }, objectName: ph + " chevron" });
      T(s, ph, { x: x + 0.45, y: 1.9, w: cw - 0.9, h: 0.7, fontSize: 13, bold: true, color: K.white, align: "center", valign: "middle", charSpacing: 1 });
      card(s, x + 0.1, 2.85, cw - 0.4, 3.3, { name: ph + " card" });
      T(s, n, { x: x + 0.3, y: 3.0, w: cw - 0.6, h: 0.7, fontSize: 26, bold: true, color: col, fontFace: "Cambria", valign: "middle" });
      T(s, "households", { x: x + 0.3, y: 3.7, w: cw - 0.8, h: 0.3, fontSize: 13, color: K.mid });
      T(s, bullets(b, { gap: 6 }), { x: x + 0.3, y: 4.2, w: cw - 0.8, h: 1.85, fontSize: 14, color: K.mid });
    });
    T(s, "Growth driven by trust, retention and consistency, not just tasks completed.", { x: 0.6, y: 6.3, w: 12.13, h: 0.4, fontSize: 16, italic: true, color: K.navy, fontFace: "Cambria", align: "center" });
    s.addNotes("Four phases, each gated on proof: validate, establish, expand, scale. We grow only as fast as service quality and Amatya wellbeing allow.");
  }

  // =====================================================================
  addSection("Team & Ask");
  {
    const s = newSlide("DARK", "The team", "The people behind AMATYA");
    const TM = [["[Founder name]", "Founder & CEO"], ["[Co-founder name]", "Operations & Amatya Network"], ["[Co-founder name]", "Technology & Product"]];
    const cw = 3.84;
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * (cw + 0.305), y = 1.85;
      glass(s, x, y, cw, 3.35, { name: "Team member " + (i + 1) });
      s.addShape(pres.shapes.OVAL, { x: x + (cw - 1.3) / 2, y: y + 0.3, w: 1.3, h: 1.3, fill: { color: K.white, transparency: 88 }, line: { color: K.gold, width: 2 }, objectName: "Photo placeholder " + (i + 1) });
      s.addImage({ data: await icon("PiUserCircle", H.accent1), x: x + (cw - 0.8) / 2, y: y + 0.55, w: 0.8, h: 0.8, altText: "Add photo" });
      T(s, TM[i][0], { x: x + 0.2, y: y + 1.75, w: cw - 0.4, h: 0.4, fontSize: 20, bold: true, color: K.white, fontFace: "Cambria", align: "center" });
      T(s, TM[i][1], { x: x + 0.2, y: y + 2.15, w: cw - 0.4, h: 0.3, fontSize: 14, bold: true, color: K.gold, align: "center" });
      T(s, "[One line: the experience that makes you right for this]", { x: x + 0.3, y: y + 2.55, w: cw - 0.6, h: 0.6, fontSize: 13, italic: true, color: K.ivory, align: "center" });
    }
    glass(s, 0.6, 5.45, 12.13, 1.1, { t: 88, fill: K.gold });
    T(s, "ADVISORS", { x: 0.9, y: 5.58, w: 4, h: 0.3, fontSize: 12, bold: true, color: K.gold, charSpacing: 3 });
    T(s, "[Senior-care specialist]   ·   [HR & workforce expert]   ·   [Consumer-brand operator]   ·   [Legal & data-privacy counsel]", { x: 0.9, y: 5.9, w: 11.6, h: 0.5, fontSize: 15, color: K.white });
    s.addNotes("Fill in founders, photos and one line each on why you are the right team: operations, elder care, hospitality, workforce or consumer-brand experience. Name advisors where confirmed.");
  }
  {
    const s = newSlide("LIGHT", "The ask", "Raising ₹[X] to reach 100 paying households");
    s.addChart(pres.charts.DOUGHNUT, [{ name: "Use of funds", labels: ["Amatya recruitment & training", "Customer acquisition", "Technology & AI tooling", "Operations, compliance & insurance"], values: [35, 25, 20, 20] }], {
      x: 0.6, y: 1.8, w: 5.6, h: 4.3, holeSize: 55, chartColors: [H.dk2, H.accent1, H.accent2, H.accent3],
      showPercent: true, showValue: false, dataLabelColor: "FFFFFF", dataLabelFontSize: 13, dataLabelFontFace: "+mn-lt", dataLabelFontBold: true,
      showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: H.dk1,
      showTitle: true, title: "Use of funds (illustrative)", titleFontSize: 14, titleColor: H.dk1, titleFontFace: "+mn-lt",
      objectName: "Use of funds chart",
    });
    T(s, "MILESTONES THIS ROUND UNLOCKS", { x: 6.7, y: 1.85, w: 6.0, h: 0.3, fontSize: 12, bold: true, color: K.verm, charSpacing: 3 });
    const M = ["Paid pilot with 5–10 households in Bengaluru", "50–100 paying households with 70%+ retention", "Amatya academy, QA and escalation playbooks", "NRI offering live in two diaspora markets"];
    M.forEach((m, i) => {
      const y = 2.3 + i * 0.78;
      s.addShape(pres.shapes.OVAL, { x: 6.7, y: y + 0.07, w: 0.5, h: 0.5, fill: { color: K.navy }, line: { type: "none" }, objectName: "Milestone " + (i + 1) });
      T(s, String(i + 1), { x: 6.7, y: y + 0.07, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: K.white, align: "center", valign: "middle" });
      T(s, m, { x: 7.4, y, w: 5.3, h: 0.64, fontSize: 16, color: K.mid, valign: "middle" });
    });
    card(s, 6.7, 5.55, 6.03, 1.0, { fill: K.navy, name: "Round terms" });
    T(s, [
      { text: "Runway  ", options: { color: K.gold, bold: true } }, { text: "[X] months     ", options: { color: K.white } },
      { text: "Instrument  ", options: { color: K.gold, bold: true } }, { text: "[SAFE / equity]", options: { color: K.white } },
    ], { x: 6.95, y: 5.55, w: 5.6, h: 1.0, fontSize: 16, valign: "middle" });
    s.addNotes("State the amount, the runway and the instrument. The use-of-funds split is illustrative: adjust it to your plan. Tie the ask to milestones, not to time.");
  }

  // =====================================================================
  addSection("Closing");
  {
    const s = pres.addSlide({ masterName: "HERO", sectionTitle: section });
    T(s, "THE LONG-TERM VISION", { x: 0.8, y: 0.75, w: 6.5, h: 0.35, fontSize: 13, bold: true, color: K.gold, charSpacing: 5 });
    const V = ["Where ageing parents feel connected.", "Where children grow in confidence and independence.", "Where working families regain time and mental space.", "Where individuals make room for their own wellbeing.", "Where capable people across India find dignified work."];
    T(s, V.map((v, i) => ({ text: v, options: { breakLine: i < V.length - 1 } })), { x: 0.8, y: 1.25, w: 7.0, h: 2.6, fontSize: 19, color: K.ivory, fontFace: "Cambria", paraSpaceAfter: 8 });
    T(s, [{ text: "AMATYA  ", options: { fontFace: "Cambria", bold: true, color: K.white } }, { text: "|  अमात्य", options: { fontFace: DEV, color: K.gold } }], { x: 0.8, y: 4.2, w: 7.0, h: 0.95, fontSize: 48, valign: "middle" });
    T(s, "Quiet Strength for Busy Lives.", { x: 0.8, y: 5.15, w: 7.0, h: 0.55, fontSize: 26, italic: true, color: K.gold, fontFace: "Cambria" });
    T(s, "We take care of life’s details. We care about every person living it.", { x: 0.8, y: 5.8, w: 7.0, h: 0.4, fontSize: 16, color: K.ivory });
    T(s, "Dignified Livelihood Across India", { x: 0.8, y: 6.3, w: 7.0, h: 0.35, fontSize: 13, bold: true, color: K.gold, charSpacing: 3 });
    s.addImage({ path: A("logo_emblem_ivory.png"), x: 8.57, y: 2.3, w: 3.0, h: 3.0, altText: "AMATYA emblem" });
    s.addNotes("Close on the vision. A trusted human layer around everyday life, rooted in Indian administrative wisdom, built for modern families, and creating dignified work across India. Thank you.");
  }
  {
    const s = newSlide("LIGHT", "Appendix", "Historical references & assumptions");
    T(s, "HISTORICAL FOUNDATION", { x: 0.6, y: 1.85, w: 5.8, h: 0.3, fontSize: 12, bold: true, color: K.verm, charSpacing: 3 });
    T(s, [
      "Kautilya, Arthaśāstra, translated by R. Shamasastry (1915).",
      "Arthaśāstra, Book I: the ruler’s need for counsel, and the appointment and qualities of ministers (Chapters 7–9).",
      "Arthaśāstra, Book VI, Chapter 1: the elements of sovereignty (Saptanga).",
      "Indike: Arthaśāstra 1.8, Sanskrit text.",
      "IGNOU eGyanKosh: Kautilya’s State and Duties of Kingship.",
    ].map((t, i, a) => ({ text: t, options: { bullet: { type: "number" }, paraSpaceAfter: 8, breakLine: i < a.length - 1 } })), { x: 0.6, y: 2.25, w: 5.8, h: 4.2, fontSize: 14, color: K.mid });
    card(s, 6.9, 1.85, 5.83, 2.25, { name: "Assumptions card" });
    T(s, "BUSINESS ASSUMPTIONS", { x: 7.15, y: 2.0, w: 5.4, h: 0.3, fontSize: 12, bold: true, color: K.verm, charSpacing: 3 });
    T(s, "Market size, customer counts, pricing, Amatya capacity, operating economics and pilot targets are preliminary planning hypotheses. They need validation through customer interviews, paid pilots and operating data.", { x: 7.15, y: 2.35, w: 5.4, h: 1.65, fontSize: 14, color: K.mid });
    card(s, 6.9, 4.3, 5.83, 2.25, { fill: K.navy, name: "Positioning card" });
    T(s, "POSITIONING", { x: 7.15, y: 4.45, w: 5.4, h: 0.3, fontSize: 12, bold: true, color: K.gold, charSpacing: 3 });
    T(s, "AMATYA is a contemporary family care business inspired by the principles of capable administration in Kautilya’s Arthaśāstra: human-led, supported by simple and secure technology, with trust, continuity and dignity at its core.", { x: 7.15, y: 4.8, w: 5.4, h: 1.65, fontSize: 14, color: K.white });
    s.addNotes("Reference slide for Q&A.");
  }

  await pres.writeFile({ fileName: OUTFILE });
  await applyTheme(OUTFILE, THEME);
  console.log("Wrote", OUTFILE);
})().catch((e) => { console.error(e); process.exit(1); });
